import test from 'node:test';
import assert from 'node:assert/strict';
import {positions} from '../docs/positions.mjs';
import {positionCatalog,catalogChoiceCount,catalogSources} from '../docs/position-catalog.mjs';
import {moveOptions,positionMoves,sanitizeFavorites} from '../docs/planner.mjs';

test('all position roles have distinct, attributed offense and defense choices',()=>{
 assert.deepEqual(Object.keys(positionCatalog).sort(),positions.map(p=>p.id).sort());
 let total=0;
 for(const {id,group} of positions){
  const row=positionCatalog[id];
  assert.ok(row.refs.length>=2,id);
  for(const ref of row.refs)assert.match(catalogSources[ref][1],/^https:/);
  for(const intent of ['offense','defense']){
   const groups=row[intent], choices=groups.flatMap(([,moves])=>moves);
   assert.equal(groups.length,2,id);
   assert.ok(choices.length>=(group==='legs'?2:group==='planet'||id==='russian-tie'?4:8),id);
   assert.equal(new Set(choices.map(s=>s.toLowerCase())).size,choices.length,`${id} ${intent}`);
   assert.ok(choices.every(s=>s.trim()===s&&s.length<=80&&s!==''),id);
   assert.ok(!choices.includes(positionMoves(id)[intent]),id);
   total+=choices.length;
  }
 }
 assert.equal(catalogChoiceCount,total);
 assert.ok(total>=600);
});

test('catalog choices and older custom favorites both work as plan labels',()=>{
 const offense=positionCatalog['open-bottom'].offense[0][1][2];
 const defense='My existing custom frame';
 const saved=sanitizeFavorites({'open-bottom':{offense,defense}});
 assert.deepEqual(moveOptions('open-bottom',saved).filter(m=>m.favorite).map(m=>m.label),[offense,defense]);
});
