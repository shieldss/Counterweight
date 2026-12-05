import test from 'node:test';
import assert from 'node:assert/strict';
import {positions} from '../docs/positions.mjs';
import {moveOptions,reactionOptions,sanitizeFavorites,sanitizeExchanges,sanitizeTimelines,currentPosition,MAX_EXCHANGES} from '../docs/planner.mjs';

test('all major starting roles offer offense, defense and meaningful counter branches',()=>{
 for(const p of positions){
  const options=moveOptions(p.id,{});
  assert.deepEqual(options.map(x=>x.intent),['offense','defense']);
  assert.notEqual(options[0].label,options[1].label);
  for(const intent of ['offense','defense']){
   const reactions=reactionOptions(p.id,intent);
   assert.equal(reactions.length,p.routes.length);
   for(const r of reactions){
    assert.ok(r.label?.startsWith('They'),p.id);
    assert.equal(r.to,p.routes[r.index][1],p.id);
   }
  }
 }
 assert.equal(reactionOptions('side','defense',['frames'])[0].to,'north-top');
});

test('favorites are separate by position and intent; default options remain usable',()=>{
 const favorites=sanitizeFavorites({top:{offense:' My weave ',defense:' Stay balanced '},bottom:{defense:'Knee shield'},missing:{offense:'Not a position'}});
 assert.deepEqual(favorites,{bottom:{offense:'',defense:'Knee shield'},top:{offense:'My weave',defense:'Stay balanced'}});
 assert.deepEqual(moveOptions('top',favorites).filter(x=>x.favorite).map(x=>x.label),['My weave','Stay balanced']);
 assert.equal(moveOptions('bottom',favorites).filter(x=>x.favorite).length,1);
 assert.equal(moveOptions('top',{top:{offense:'WEAVE PASS'}}).filter(x=>x.intent==='offense').length,1);
});

test('saved exchanges follow the picked reaction; invalid imports keep only valid contiguous exchanges',()=>{
 const sequence=[
  {from:'top',label:'Weave pass',intent:'offense',reaction:0},
  {from:'side',label:'Retain the pin',intent:'defense',reaction:2},
 ];
 const raw={top:[...sequence,{from:'mount-top',label:'Not reached',intent:'offense',reaction:0}],bad:sequence};
 assert.deepEqual(sanitizeTimelines(raw),{top:sequence});
 assert.equal(currentPosition('top',sequence),'top');
 assert.equal(currentPosition('top',sequence.slice(0,-1)),'side');
 assert.equal(sanitizeExchanges('top',Array.from({length:20},()=>sequence).flat()).length,MAX_EXCHANGES);
 assert.deepEqual(sanitizeExchanges('side',sequence),[]);
});
