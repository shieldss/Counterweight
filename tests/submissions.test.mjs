import test from 'node:test';
import assert from 'node:assert/strict';
import {submissionOptions} from '../docs/submissions.mjs';
import {sanitizeTimelines,sanitizeExchanges,timelineFinish} from '../docs/planner.mjs';
const takedown={from:'standing',label:'Single-leg takedown',intent:'offense',responseId:'success:side'};
const kimura={from:'side',label:'Kimura',intent:'offense',responseId:'submission:kimura'};
test('finish choices are specific to the sport position and role',()=>{
 assert.deepEqual(submissionOptions('standing'),[]);
 assert.deepEqual(submissionOptions('mount-bottom'),[]);
 assert.deepEqual(submissionOptions('back-bottom'),[]);
 assert.deepEqual(submissionOptions('__proto__'),[]);
 assert.ok(submissionOptions('back-top').some(x=>x.label==='Rear-naked choke'));
 assert.ok(submissionOptions('closed-bottom').some(x=>x.label==='Triangle choke'));
 assert.ok(submissionOptions('scarf-top').some(x=>x.label==='Leg Americana'));
 assert.ok(!submissionOptions('side').some(x=>x.id==='submission:rearNaked'));
});
test('a terminal submission round-trips, rejects later exchanges, and can be rewound',()=>{
 const next={from:'side',label:'Advance toward mount',intent:'offense',reaction:1};
 assert.deepEqual(sanitizeTimelines({standing:[takedown,kimura,next]}),{standing:[takedown,kimura]});
 assert.equal(timelineFinish([takedown,kimura]),kimura);
 assert.equal(timelineFinish([takedown]),null);
 assert.equal(timelineFinish([]),null);
 assert.deepEqual(sanitizeExchanges('standing',[takedown,next]),[takedown,next]);
 for(const forged of [{...kimura,label:'Not Kimura'},{...kimura,intent:'defense'},{...kimura,responseId:'submission:rearNaked'}]){
  assert.deepEqual(sanitizeExchanges('standing',[takedown,forged]),[takedown]);
 }
});

test('10th Planet entries lead to distinct playbooks, with old lockdown landings still readable',async()=>{
 const {successChoices}=await import('../docs/success-transitions.mjs');
 const {positionFor}=await import('../docs/positions.mjs');
 for(const [from,move,to,finish] of [
  ['bottom','Lockdown','lockdown-bottom','Electric Chair'],
  ['seated','Enter Lockdown','lockdown-bottom','Electric Chair'],
  ['closed-bottom','Enter Rubber Guard','rubber-bottom','Gogoplata'],
  ['side','Enter the Truck from side control','truck-top','Twister'],
  ['turtle-top','Enter the Truck','truck-top','Twister']
 ]){
  assert.equal(positionFor(to).group,'planet');
  assert.deepEqual(successChoices(from,move).map(x=>x.to),[to]);
  const option=submissionOptions(to).find(x=>x.label===finish);
  const plan=[{from,label:move,intent:'offense',responseId:'success:'+to},
   {from:to,label:finish,intent:'offense',responseId:option.id}];
  assert.deepEqual(sanitizeExchanges(from,plan),plan);
  assert.equal(timelineFinish(plan).label,finish);
 }
 const old={from:'bottom',label:'Lockdown',intent:'offense',responseId:'success:bottom'};
 assert.deepEqual(sanitizeExchanges('bottom',[old]),[old]);
 for(const move of ['Mission Control','New York','Chill Dog','Invisible Collar control']){
  assert.match(successChoices('rubber-bottom',move)[0].label,new RegExp(move,'i'));
 }
});
