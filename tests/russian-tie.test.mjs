import test from 'node:test';
import assert from 'node:assert/strict';
import {responseChoices,sanitizeFavorites,sanitizeExchanges,moveOptions,isSavedAGameMove,currentPosition} from '../docs/planner.mjs';

test('standing Russian tie aliases lead to offensive two-on-one control',()=>{
 for(const label of ['Russian tie (two-on-one)','Russian tie','Russian 2-on-1','Two‑on‑one Russian tie']){
  const offense=responseChoices('standing',{label,intent:'offense'});
  assert.deepEqual(offense.successes.map(x=>x.to),['russian-tie']);
  assert.deepEqual(offense.counters.map(x=>x.to),['standing','standing']);
  assert.ok(offense.counters.every(x=>x.id.startsWith('counter:russianEntry:')));
  assert.deepEqual(offense.outcomes,[]);
  const custom=sanitizeFavorites({standing:{defense:label}});
  assert.deepEqual(custom.standing,{offense:label,defense:''});
 }
 const two=sanitizeFavorites({standing:{offense:'Single-leg takedown',defense:'Russian tie'}});
 assert.ok(moveOptions('standing',two).some(x=>x.label==='Russian tie'&&x.intent==='offense'));
 assert.ok(moveOptions('standing',two).some(x=>x.label==='Single-leg takedown'&&x.intent==='offense'));
 assert.ok(isSavedAGameMove('standing',{label:'Russian tie (two-on-one)',intent:'offense'},two));
});
test('follow-ups start from controlling, grip breaks reset, and legacy paths are not truncated',()=>{
 const step={from:'standing',label:'Russian tie',intent:'offense',responseId:'success:russian-tie'};
 assert.equal(currentPosition('standing',[step]),'russian-tie');
 const follow={from:'russian-tie',label:'Single-leg takedown from Russian tie',intent:'offense',responseId:'success:top'};
 assert.deepEqual(sanitizeExchanges('standing',[step,follow]),[step,follow]);
 assert.equal(currentPosition('standing',[step,follow]),'top');
 assert.deepEqual(responseChoices(follow.from,follow).counters.map(x=>x.to),['russian-tie','standing']);
 const legacy={from:'standing',label:'Russian tie (two-on-one)',intent:'defense',responseId:'success:standing'};
 const neutral={from:'standing',label:'Single-leg takedown',intent:'offense',responseId:'success:top'};
 assert.deepEqual(sanitizeExchanges('standing',[legacy,neutral]),[{...legacy,intent:'offense'},neutral]);
});
