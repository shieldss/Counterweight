import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {match,builds,cues,game,weights,reverseWeight,summarize,version} from '../docs/data.mjs';
test('all 36 ordered pairs have an offense and defensive priority',()=>{
 const distinct=new Set();
 for(const [a] of builds)for(const [b] of builds){
  const m=match(a,b);
  assert.ok(m.offense.length>15&&m.defense.length>15);
  distinct.add(JSON.stringify(m));
 }
 assert.equal(distinct.size,36);
 assert.equal(match('','long-light'),null);
 assert.notDeepEqual(match('long-light','compact-heavy'),match('compact-heavy','long-light'));
});
test('relative weight is separate and swapping is reversible',()=>{
 for(const k of Object.keys(weights))assert.equal(reverseWeight[reverseWeight[k]],k);
 assert.equal(reverseWeight.lighter,'heavier');
});
test('every route leads to a real position and both paths reach side control',()=>{
 const ids=new Set(game.map(x=>x.id));assert.equal(ids.size,game.length);
 for(const n of game)for(const [_,id] of n.routes)assert.ok(ids.has(id),id);
 assert.ok(game.find(n=>n.id==='top').routes.some(x=>x[1]==='side'));
 assert.ok(game.find(n=>n.id==='lockdown').routes.some(x=>x[1]==='side'));
});
test('denied attempts do not inflate response rates',()=>{
 const result=summarize([
  {cue:'frames',status:'notSeen'},{cue:'frames',status:'skipped'},
  {cue:'frames',status:'tried',outcome:cues.frames.success},
  {cue:'frames',status:'tried',outcome:'Lost top control'},
  {cue:'post',status:'tried',outcome:cues.post.success}
 ],'frames');
 assert.deepEqual(result,{logged:4,seen:3,attempts:2,success:1});
});
test('install manifest is scoped and offline shell contains all required files',()=>{
 const man=JSON.parse(readFileSync('docs/manifest.webmanifest','utf8'));
 const sw=readFileSync('docs/sw.js','utf8');
 assert.equal(man.start_url,'./');assert.equal(man.scope,'./');assert.equal(man.display,'standalone');
 assert.ok(sw.includes('counterweight-shell-v'+version));
 for(const k of [...man.icons.map(x=>x.src),'./index.html','./app.mjs','./data.mjs','./style.css','./manifest.webmanifest']){
  assert.ok(existsSync('docs/'+k));assert.ok(sw.includes(k));
 }
 const page=readFileSync('docs/index.html','utf8');
 assert.ok(page.includes('<meta name="viewport"'));
 assert.ok(page.includes('src="./app.mjs"'));
});
