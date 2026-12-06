import test from 'node:test';
import assert from 'node:assert/strict';
import {positions,positionLabel} from '../docs/positions.mjs';
import {builds,weights} from '../docs/data.mjs';
import {strategyPlan,strategyPrompt} from '../docs/strategies.mjs';

test('Strategies covers every position and perspective for all saved matchups and unknowns',()=>{
 for(const p of positions)for(const [my] of [...builds,['']])for(const [them] of [...builds,['']])for(const weight of Object.keys(weights)){
  const plan=strategyPlan({my,them,weight,position:p.id});
  assert.equal(plan.label,positionLabel(p.id));
  for(const text of [plan.offense.goal,plan.offense.cue,plan.defense.goal,plan.defense.cue,plan.frameCue,plan.adjustment,plan.drill])assert.ok(text.length>20,p.id);
  assert.equal(plan.principles.length,3);
 }
 assert.equal(strategyPlan({position:'constructor'}),null);
 const general=strategyPlan({position:'side'});
 assert.equal(general.opponent,'Not specified');
 assert.equal(general.weight,'Not sure');
});
test('Strategies changes with position, opponent reach, opponent frame, and relative weight independently',()=>{
 const setup={my:'balanced-light',them:'long-heavy',weight:'lighter',position:'side'};
 const plan=strategyPlan(setup);
 assert.match(plan.offense.goal,/scarf hold or north–south/);
 assert.match(plan.defense.goal,/top half/);
 assert.match(plan.offense.cue,/long frame/);
 assert.notEqual(plan.offense.cue,strategyPlan({...setup,them:'compact-heavy'}).offense.cue);
 assert.notEqual(plan.defense.cue,strategyPlan({...setup,position:'side-bottom'}).defense.cue);
 assert.notEqual(plan.frameCue,strategyPlan({...setup,them:'long-light'}).frameCue);
 assert.notEqual(plan.adjustment,strategyPlan({...setup,weight:'heavier'}).adjustment);
 assert.notEqual(plan.offense.cue,strategyPlan({...setup,my:'long-light'}).offense.cue);
});
test('copy prompt is scoped to selected position and matchup, and asks for verified coach examples',()=>{
 const prompt=strategyPrompt({my:'compact-heavy',them:'long-light',weight:'heavier',position:'half-butterfly-bottom',opponentStyle:'Long frames\n at the hip',myWeight:174,theirWeight:162,entries:['private log']});
 for(const term of ['Half butterfly · Bottom','Compact / heavy','Long / light','I’m heavier','Long frames at the hip','John Danaher','Gordon Ryan','Craig Jones','Mikey Musumeci','Bernardo Faria','official match footage','timestamps'])assert.ok(prompt.includes(term),term);
 for(const hidden of ['174','162','private log'])assert.ok(!prompt.includes(hidden),hidden);
 assert.doesNotMatch(strategyPrompt({position:'standing'}),/My observations/);
 assert.equal(strategyPrompt({position:'invalid'}),'');
});
