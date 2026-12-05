import {test} from 'node:test';
import assert from 'node:assert/strict';
import {successChoices} from '../docs/success-transitions.mjs';
import {positions,positionFor} from '../docs/positions.mjs';
import {positionCatalog} from '../docs/position-catalog.mjs';
import {positionMoves} from '../docs/planner.mjs';

const targets=(position,move)=>successChoices(position,move).map(branch=>branch.to);

test('a completed standing takedown leads to the landing, not an assumed pin',()=>{
 const choices=successChoices('standing',' Single‑leg   takedown ');
 assert.deepEqual(choices.map(b=>b.to),['open-top','top','side','turtle-top']);
 assert.equal(choices[1].id,'success:top');
 assert.match(choices[1].label,/trap one leg/);
 assert.equal(choices[0].id,'success:open-top');
 assert.deepEqual(targets('standing','Single leg'),targets('standing','Single-leg takedown'));
 assert.deepEqual(targets('standing','Single-leg entry'),['standing']);
 assert.match(successChoices('standing','Single-leg entry')[0].label,/still standing/);
 assert.deepEqual(targets('standing','Snap-down to front control'),['front-top']);
});

test('paths reflect position and selected move, including recovery and retention',()=>{
 assert.deepEqual(targets('top','Weave pass'),['side']);
 assert.deepEqual(targets('top','Knee-cut pass'),['side']);
 assert.deepEqual(targets('open-top','Knee-cut pass'),['side']);
 assert.deepEqual(targets('bottom','Plan B sweep'),['open-top','top','side']);
 assert.deepEqual(targets('top','Plan B sweep'),[]);
 assert.deepEqual(targets('side','Switch to scarf hold'),['scarf-top']);
 assert.deepEqual(targets('side','Circle to North–south'),['north-top']);
 assert.deepEqual(targets('mount-bottom','Bridge and roll (upa)'),['closed-top']);
 assert.deepEqual(targets('mount-bottom','Elbow-knee escape'),['bottom']);
 assert.deepEqual(targets('mount-top','Retain mount against a bridge'),['mount-top']);
 assert.match(successChoices('top','Free knee to three-quarter mount')[0].label,/foot is still trapped/);
 assert.deepEqual(targets('standing','Move from my coach'),[]);
 assert.deepEqual(targets('not-a-position','Single-leg takedown'),[]);
});

test('every catalog choice and starter has a stable result and each position has a route onward',()=>{
 for(const {id} of positions){
  const moves=[...Object.values(positionMoves(id)),...['offense','defense'].flatMap(intent=>
   positionCatalog[id][intent].flatMap(([,labels])=>labels))];
  let advances=false;
  for(const label of moves){
   const branches=successChoices(id,label);
   assert.ok(branches.length,id+': '+label);
   assert.equal(new Set(branches.map(b=>b.id)).size,branches.length,id+': '+label);
   for(const branch of branches){
    assert.ok(positionFor(branch.to),branch.to);
    assert.equal(branch.id,'success:'+branch.to);
    assert.ok(branch.label.length>5);
    advances ||= branch.to!==id;
   }
  }
  assert.ok(advances,id);
 }
});
