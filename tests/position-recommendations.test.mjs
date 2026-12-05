import test from 'node:test';
import assert from 'node:assert/strict';
import {positionFor,positions} from '../docs/positions.mjs';
import {suggestedRoutes} from '../docs/position-recommendations.mjs';
import {submissionOptions} from '../docs/submissions.mjs';
import {successChoices} from '../docs/success-transitions.mjs';

test('position suggestions describe move-specific landings and a reachable finish',()=>{
 const [pass]=suggestedRoutes('top',{},submissionOptions);
 assert.deepEqual(pass,{
  label:'Weave pass',intent:'offense',to:'side',responseId:'success:side',distance:1,finishPosition:'side'
 });
 assert.equal(suggestedRoutes('side',{},submissionOptions)[0].to,'mount-top');
 const [towardCustomFinish]=suggestedRoutes('top',{},id=>id==='north-top'?[{label:'Saved finish'}]:[]);
 assert.equal(towardCustomFinish.to,'side');
 assert.equal(towardCustomFinish.finishPosition,'north-top');
 assert.equal(towardCustomFinish.distance,2);
});

test('saved A-game choices win ties without turning custom names into made-up routes',()=>{
 const saved={top:{offense:'Leg-weave pass',defense:'Unlinked custom move'}};
 const candidates=suggestedRoutes('top',saved,submissionOptions);
 assert.equal(candidates[0].label,'Leg-weave pass');
 assert.equal(candidates[0].favorite,true);
 assert.ok(!candidates.some(candidate=>candidate.label==='Unlinked custom move'));
});

test('recommendations do not manufacture or loop into the starting position',()=>{
 assert.deepEqual(suggestedRoutes('missing',{},submissionOptions),[]);
 for(const start of positions){
  const choices=suggestedRoutes(start.id,{},submissionOptions);
  assert.ok(choices.length<=2,start.id);
  assert.equal(new Set(choices.map(x=>x.to)).size,choices.length,start.id);
  for(const choice of choices){
   assert.notEqual(choice.to,start.id,start.id);
   assert.ok(positionFor(choice.to),start.id);
   assert.ok(successChoices(start.id,choice.label).some(r=>r.to===choice.to&&r.id===choice.responseId),choice.label);
   if(choice.distance!==undefined){
    assert.ok(choice.distance>=1&&choice.distance<=6,start.id);
    assert.notEqual(choice.finishPosition,start.id,start.id);
    assert.ok(submissionOptions(choice.finishPosition).length,start.id);
   }
  }
 }
 const noFinish=suggestedRoutes('top',{},id=>id==='top'?[{label:'At current position'}]:[]);
 assert.ok(noFinish.length);
 assert.ok(noFinish.every(choice=>choice.finishPosition===undefined));
 assert.ok(noFinish.every(choice=>!choice.label.includes('after a reversal')));
});
