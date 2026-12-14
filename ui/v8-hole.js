/* V8 black hole: cached turbulent accretion texture and view-dependent foreground lens.
   Stylized visualization, not an astrophysical solver. */
const V8HOLE=new Map();
function v8HoleTexture(palette){
 if(V8HOLE.has(palette))return V8HOLE.get(palette);
 const tint=palette==='ocean'?[127,202,255]:[255,177,76];
 const S=512,disc=document.createElement('canvas');disc.width=disc.height=S;const c=disc.getContext('2d'),img=c.createImageData(S,S),noise=v8Noise(176611);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const xx=(x+.5-S/2)/(S/8),yy=(y+.5-S/2)/(S/8),r=Math.hypot(xx,yy);if(r<1.09||r>3.97)continue;
  const a=Math.atan2(yy,xx),n=noise((a+Math.PI)/TAU,r*.28),n2=noise(x/S,y/S);
  const band=clamp((r-1.09)*5,0,1)*Math.pow(clamp((4-r)/2.9,0,1),2.1);
  const strands=.34+.66*Math.pow(.5+.5*Math.sin(r*56+n*13+a*3),3);
  const shear=.50+.5*Math.pow(.5+.5*Math.cos(a*4-r*7+n2*4),1.6);
  const beaming=.38+.62*Math.pow(.5+.5*Math.cos(a+2.6),2);
  const lum=band*(.26+.60*strands+.14*n2)*shear*beaming,i=(y*S+x)*4;
  const hot=clamp((1.9-r)*1.1,0,1)*.84;img.data[i]=lerp(tint[0],255,hot);img.data[i+1]=lerp(tint[1],250,hot);img.data[i+2]=lerp(tint[2],220,hot);img.data[i+3]=255*clamp(lum*1.7,0,1);
 }
 c.putImageData(img,0,0);
 const ring=document.createElement('canvas');ring.width=ring.height=320;const ctx=ring.getContext('2d'),im=ctx.createImageData(320,320);
 const gaussian=(v,s)=>Math.exp(-v*v*s);
 for(let y=0;y<320;y++)for(let x=0;x<320;x++){
  const xx=(x+.5-160)/78,yy=(y+.5-160)/78,r=Math.hypot(xx,yy);if(r<.98||r>2.04)continue;
  const a=Math.atan2(yy,xx),beam=.45+.55*Math.pow(.5+.5*Math.cos(a+2.65),1.5);
  const fine=.81+.19*Math.cos(a*19+r*31);
  const l=beam*fine*(gaussian(r-1.021,4800)*1.10+gaussian(r-1.075,1700)*.62+gaussian(r-1.15,1050)*.28+gaussian(r-1.28,400)*.12+gaussian(r-1.02,37)*.16);
  const i=(y*320+x)*4;im.data[i]=lerp(tint[0],255,.78);im.data[i+1]=lerp(tint[1],251,.74);im.data[i+2]=lerp(tint[2],230,.65);im.data[i+3]=clamp(l*255,0,255);
 }ctx.putImageData(im,0,0);const out={disc,ring};V8HOLE.set(palette,out);return out;
}
Universe.prototype.drawBlackHole=function(){
 const r=this.scale*.205,t=this.time,tilt=-.12+Math.sin(this.drawYaw)*.35+this.smoothPointer.x*.06,aspect=clamp(.19+Math.abs(Math.sin(this.drawPitch))*.32,.16,.50);
 this.horizonRadius=r;this.diskTilt=tilt;if(this.bhMix<.01)return;
 const c=this.ctx,tex=v8HoleTexture(settings.palette),color=settings.palette==='ocean'?'#a1dbff':'#ffce87',d=r*4;
 c.save();c.translate(this.cx,this.cy);c.rotate(tilt);c.globalAlpha=this.bhMix;
 c.globalCompositeOperation='lighter';
 const halo=r*7.6;c.globalAlpha=.27*this.bhMix*settings.glow;c.drawImage(v8Sprite(color),-halo/2,-halo/2,halo,halo);
 // The far accretion disk is seen behind the dark horizon.
 c.save();c.scale(1,aspect);c.rotate(t*.032);c.globalAlpha=.92*this.bhMix*settings.glow;c.drawImage(tex.disc,-d,-d,d*2,d*2);c.restore();
 c.save();c.scale(1,.95);c.globalAlpha=.68*this.bhMix*settings.glow;c.strokeStyle=color;
 for(let j=0;j<4;j++){c.lineWidth=(1.1+j*.35);c.globalAlpha=(.40-j*.07)*this.bhMix*settings.glow;c.beginPath();c.ellipse(0,0,r*(1.30+j*.045),r*(1.23+j*.045),0,Math.PI,TAU);c.stroke();}
 c.restore();
 c.globalCompositeOperation='source-over';c.globalAlpha=this.bhMix;c.fillStyle='#010204';c.beginPath();c.arc(0,0,r*.991,0,TAU);c.fill();
 c.globalCompositeOperation='lighter';
 // Foreground disk crosses the silhouette, creating a readable lensed shape.
 c.save();c.beginPath();c.rect(-d,0,d*2,d);c.clip();c.scale(1,aspect);c.rotate(t*.032);c.globalAlpha=.86*this.bhMix*settings.glow;c.drawImage(tex.disc,-d,-d,d*2,d*2);c.restore();
 const rr=r*(160/78);c.save();c.rotate(Math.sin(this.drawYaw)*.35+t*.006);c.globalAlpha=this.bhMix*settings.glow;c.drawImage(tex.ring,-rr,-rr,rr*2,rr*2);c.restore();
 // Fine moving infall trails. Two batched strokes rather than hundreds of shadowed arcs.
 for(let layer=0;layer<2;layer++){c.globalAlpha=(layer?.43:.19)*this.bhMix*settings.glow;c.lineWidth=layer?.9:.55;c.strokeStyle=layer?'#fff3d4':color;c.beginPath();
  for(let i=layer;i<156;i+=2){const p=this.dust[i],rad=r*(1.14+Math.pow((p.r-t*.011*p.v+1000)%1,.74)*2.7),a=p.a+t*(.21+1.5/Math.pow(rad/r,1.4)),x=Math.cos(a)*rad,y=Math.sin(a)*rad*aspect;if(y<0&&Math.hypot(x,y)<r)continue;
   c.moveTo(x,y);const a2=a-(layer?.024:.036);c.lineTo(Math.cos(a2)*(rad+r*.014),Math.sin(a2)*(rad+r*.014)*aspect);
  }c.stroke();}
 const beam=r*.96;const size=r*(1.00+.16*Math.sin(t*.72));c.globalAlpha=.77*this.bhMix*settings.glow;c.drawImage(v8Sprite(color),-beam-size/2,-size/2,size,size);
 c.restore();
};