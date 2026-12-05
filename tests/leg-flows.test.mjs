import test from 'node:test';
import assert from 'node:assert/strict';
import {legPositions,legPlaybooks,legMoveByKey,legSources,legFollowUp} from '../docs/leg-flows.mjs';
import {responseChoices,sanitizeExchanges,sanitizeFavorites,savedResponse} from '../docs/planner.mjs';
import {positionFor} from '../docs/positions.mjs';
import {submissionOptions} from '../docs/submissions.mjs';

test('every new leg role has a decision map, two reactions per move and valid saved transitions',()=>{
 assert.equal(legPositions.length,20);
 for(const [from,{refs,moves,dilemma}] of Object.entries(legPlaybooks)){
  assert.ok(positionFor(from));
  assert.ok(refs.every(r=>legSources[r]));
  for(const [cue,key] of dilemma)assert.ok(cue&&legMoveByKey(from,key));
  for(const m of moves){
   const response=responseChoices(from,m);
   assert.equal(response.successes.length,1);
   assert.equal(response.counters.length,2);
   assert.deepEqual(response.outcomes,[]);
   for(const r of [...response.successes,...response.counters]){
    const step={from,label:m.label,intent:m.intent,responseId:r.id};
    assert.ok(positionFor(r.to));
    assert.deepEqual(sanitizeExchanges(from,[step]),[step]);
    assert.equal(savedResponse(step).to,r.to);
   }
  }
 }
});
test('K-guard entry, separated knee line and saddle switch stay distinct and old data still loads',()=>{
 const back=responseChoices('kguard-attack',legMoveByKey('kguard-attack','main'));
 assert.equal(back.successes[0].to,'backside-attack');
 assert.deepEqual(back.counters.map(r=>r.to),['x-bottom','open-bottom']);
 assert.equal(responseChoices('saddle-attack',legMoveByKey('saddle-attack','alternate')).successes[0].to,'fifty-attack');
 assert.ok(submissionOptions('fifty-attack').some(x=>x.label==='Inside heel hook'));
 assert.ok(!submissionOptions('kguard-attack').length);
 assert.ok(!submissionOptions('saddle-defend').length);
 const favorite=legMoveByKey('saddle-attack','main').label;
 assert.equal(sanitizeFavorites({'saddle-attack':{offense:favorite}})['saddle-attack'].offense,favorite);
 const legacy={from:'ashi-bottom',label:'Sweep or recover guard',intent:'offense',responseId:'position:0'};
 assert.deepEqual(sanitizeExchanges('ashi-bottom',[legacy]),[legacy]);
 const counter=back.counters[0].id;
 assert.equal(savedResponse({from:'outside-attack',label:'Other',intent:'offense',responseId:counter}),null);
});

test('a defended move that stays in position points to a complementary move',()=>{
 const r=responseChoices('outside-attack',legMoveByKey('outside-attack','main')).counters;
 assert.equal(legFollowUp('outside-attack',r[0].id).key,'alternate');
 assert.equal(legFollowUp('outside-attack',r[1].id),null);
 assert.equal(legFollowUp('standing',r[0].id),null);
});
