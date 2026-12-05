import test from 'node:test';
import assert from 'node:assert/strict';
import {positionFor, positions, positionGroups, positionLabel, positionOutcomes} from '../docs/positions.mjs';
import {starts, summarize} from '../docs/data.mjs';

test('the starting library has unique, complete records for the core sport position families',()=>{
 assert.equal(new Set(positions.map(p=>p.id)).size,positions.length);
 const groups=new Set(positionGroups.map(([id])=>id));
 for(const id of Object.keys(starts))assert.ok(positionFor(id),`Legacy start is still selectable: ${id}`);
 for(const title of ['Standing','Seated start','Closed guard','Open guard','Butterfly guard','Half guard','Knee-shield half guard','Half butterfly','Single-leg X / X-guard','Side control','Scarf hold','North–south','Knee-on-belly','Mount','Back control','Turtle','Front headlock position','Leg entanglement / ashi']){
  const sides=positions.filter(p=>p.title===title);
  assert.equal(sides.length,['Standing','Seated start'].includes(title)?1:2,title);
  assert.equal(new Set(sides.map(p=>p.perspective)).size,sides.length,title);
 }
 for(const p of positions){
  assert.ok(groups.has(p.group),p.id);
  assert.ok(p.objective&&p.risk&&p.drill,p.id);
  assert.ok(positionLabel(p.id).includes(p.perspective));
 }
});

test('each library flow has at least two distinct routes and no broken links',()=>{
 for(const p of positions){
  const targets=p.routes.map(([,id])=>id);
  assert.ok(new Set(targets).size>=2,p.id);
  assert.equal(new Set(p.routes.map(([cue])=>cue)).size,targets.length,p.id);
  for(const [reaction,id] of p.routes)assert.ok(reaction&&id!==p.id&&positionFor(id),`${p.id} → ${id}`);
 }
});

test('position-only round results do not count as old cue rounds',()=>{
 assert.ok(positionOutcomes.goal);
 assert.deepEqual(summarize([{position:'mount-bottom',positionResult:'goal'}],'frames'),
  summarize([],'frames'));
});
