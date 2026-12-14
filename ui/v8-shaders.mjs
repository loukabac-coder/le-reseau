/* V8: colored volumetric constellations. Reuses the V7 GPU buffer; no extra draw call. */
export const vertex = `precision highp float;
attribute vec4 seed;
uniform float tm,sz,scale,shape,lens,dpr,glow;
uniform vec2 center,res,rot;
uniform vec3 colorA,colorB,hubs[6],clusterColors[6];
uniform float clusterWeights[6];
varying float alpha;varying vec3 color;varying float spark;
void main(){
 float a=seed.x+tm*(.022+.048/(seed.y+.3)),z=seed.z,q=sqrt(max(0.,1.-z*z));
 float r=.22+pow(fract(seed.y-tm*.0015+100.),.60)*1.8;
 vec3 p;float bright=fract(seed.w*19.173);float kind=fract(seed.w*6.);float g=floor(seed.w*6.);vec3 tint=colorA;float weight=1.;
 if(shape==4.){p=vec3(cos(a)*r*q,sin(a)*r*q,z*r);tint=mix(colorA,colorB,step(.7,kind));weight=.38;}
 else if(shape==3.){float ring=floor(seed.w*4.);r=.70+ring*.18;p=vec3(cos(a)*r,sin(a)*r*cos(ring*.72),sin(a)*r*sin(ring*.72));tint=mix(colorA,colorB,step(.7,kind));}
 else if(kind<.16){r=.65+seed.y*2.7;p=vec3(cos(a)*r*q,sin(a)*r*q,z*r);tint=mix(colorA,colorB,step(.75,bright));weight=.26;}
 else {
  vec3 hub=vec3(0.); for(int i=0;i<6;i++){if(abs(g-float(i))<.1){hub=hubs[i];tint=clusterColors[i];weight=clusterWeights[i];}}
  float rr=.035+pow(seed.y,1.52)*.49;float theta=a+rr*7.0+floor(kind*3.)*2.0944;
  float thick=shape==2.? .91:.73;
  p=hub+vec3(cos(theta)*rr*q,sin(theta)*rr*q*thick,z*rr*.96);
  weight*=.68+.46*(1.-seed.y); tint=mix(tint,vec3(1.,.98,.94),pow(1.-seed.y,3.)*.52);
 }
 float x=p.x*cos(rot.x)-p.z*sin(rot.x),zz=p.x*sin(rot.x)+p.z*cos(rot.x);
 float y=p.y*cos(rot.y)-zz*sin(rot.y);zz=p.y*sin(rot.y)+zz*cos(rot.y);
 float per=4.8/max(1.6,4.8-zz);vec2 off=vec2(x,y)*scale*per;
 float dist=length(off),h=scale*.205;
 if(lens>.5 && dist>h*.7 && dist<h*3.4)off*=1.+.22*exp(-pow((dist-h*1.35)/h,2.));
 vec2 pos=center+off;gl_Position=vec4(pos.x/res.x*2.-1.,1.-pos.y/res.y*2.,0.,1.);
 float tw=.76+.24*sin(tm*.62+seed.x*11.+seed.y*27.);
 alpha=(.27+.54*bright)*glow*weight*tw;
 if(lens>.5&&length(off)<h*1.03)alpha=0.;
 color=tint;spark=bright;
 float diameter=bright>.986?18.:bright>.92?8.0:1.75+bright*2.0;
 gl_PointSize=clamp(diameter*per*dpr*sz,1.,32.);
}`;
export const fragment = `precision mediump float;
varying float alpha;varying vec3 color;varying float spark;
void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);if(r>1.)discard;
 float halo=exp(-r*r*5.)*.32;float core=exp(-r*r*28.)*.86;
 float flare=(spark>.986?1.:0.)*.15*(exp(-abs(p.x)*35.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*35.)*exp(-abs(p.x)*4.));
 gl_FragColor=vec4(mix(color,vec3(1.,.98,.96),exp(-r*r*28.)*.65),alpha*(halo+core+flare));}`;
