from pathlib import Path
import json,sys
r=Path(__file__).resolve().parents[1]
# Purely synthetic pages; identifiers are generated, groups are the application's public categories.
group='435bdfd4ad2a817681c7f4de910aa5d2'; finance_group='435bdfd4ad2a8183b43fffa47758ec90'; macro_group='409bdfd4ad2a80adb820d24db37f66c4'
rows=[('root',None,'Roadmap'),('macro',None,'Macro Desk'),('finance','root','Finance de marché'),('schools','root','Concours & écoles'),('it','root','Compétences informatiques'),('contacts','root','Contacts'),('desks','finance','Desks'),('fx','desks','FX Sales'),('rates','desks','Rates Sales'),('archives','macro','Archives hebdomadaires')]+[(f'archive{i}','archives',f'Archive hebdomadaire {i}') for i in range(1,7)]+[(f'note{i}','it',f'Exercice {i}') for i in range(1,6)]
ids={k:f'{i+100:032x}' for i,(k,_,_) in enumerate(rows)}
school_group='435bdfd4ad2a815781d4c2adbcc6f746'; skill_group='435bdfd4ad2a8108872bc062214bce53'; contact_group='435bdfd4ad2a810b8706e4bc1cc972eb'
def group_for(k):
    if k.startswith('archive') or k=='macro':return macro_group
    if k in ['finance','desks','fx','rates']:return finance_group
    if k=='schools':return school_group
    if k=='it' or k.startswith('note'):return skill_group
    if k=='contacts':return contact_group
    return group
pages=[dict(id=ids[k],parent=ids.get(p),title=t,body='Contenu synthétique de test. Aucune page privée.',group=group_for(k),links=[],notionUrl='https://www.notion.so/'+ids[k],updatedAt='2026-12-01T10:00:00Z') for k,p,t in rows]
data={'version':2,'mode':'notion-snapshot','pages':pages,'favorites':[],'retrievedAt':'2026-12-01T10:00:00Z','coverage':'Données synthétiques de test'}
(r/'tests/fixture.json').write_text(json.dumps(data));(r/'tests/ids.json').write_text(json.dumps(ids))
build=r/'build';html=(build/'shell.html').read_text().replace('/*__CSS__*/',(build/'style.css').read_text()).replace('/*__JS__*/',(build/'app.js').read_text()).replace('/*__DATA__*/',json.dumps(data)).replace('/*__LIVE__*/','false')
(build/'index.html').write_text(html)
# An encrypted synthetic graph tests the real browser unlock path without credentials.
import subprocess
live=(build/'shell.html').read_text().replace('/*__CSS__*/',(build/'style.css').read_text()).replace('/*__JS__*/',(build/'app.js').read_text()).replace('/*__DATA__*/','{"version":2,"mode":"notion-snapshot","pages":[],"favorites":[]}').replace('/*__LIVE__*/','true')
(build/'live.html').write_text(live)
script="""const fs=require('node:fs'),c=require('node:crypto');const salt=c.randomBytes(32),iv=c.randomBytes(12),key=c.pbkdf2Sync('SYNTHETIC-only-browser-test-2026',salt,600000,32,'sha256'),cipher=c.createCipheriv('aes-256-gcm',key,iv),data=Buffer.concat([cipher.update(fs.readFileSync(process.argv[1])),cipher.final(),cipher.getAuthTag()]);console.log(JSON.stringify({salt:salt.toString('base64'),iv:iv.toString('base64'),data:data.toString('base64')}));"""
(build/'graph.enc.json').write_text(subprocess.check_output(['node','-e',script,str(r/'tests/fixture.json')],text=True))
