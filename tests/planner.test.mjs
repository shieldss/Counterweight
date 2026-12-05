import test from 'node:test';
import assert from 'node:assert/strict';
import {positions} from '../docs/positions.mjs';
import {moveOptions,isSavedAGameMove,toggleMoveFavorite,reactionOptions,sanitizeFavorites,sanitizeExchanges,sanitizeTimelines,currentPosition,MAX_EXCHANGES} from '../docs/planner.mjs';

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

test('a successful takedown and pass survive reload, advance the plan, and reject foreign destinations',async()=>{
 const {responseChoices,savedResponse}=await import('../docs/planner.mjs');
 const shot={from:'standing',label:'Single-leg takedown',intent:'offense',responseId:'success:top'};
 const shotChoices=responseChoices(shot.from,shot);
 assert.ok(shotChoices.successes.some(x=>x.to==='open-top'));
 assert.equal(shotChoices.counters.length,2);
 assert.equal(savedResponse(shot).to,'top');
 const pass={from:'top',label:'Weave pass',intent:'offense',responseId:'success:side'};
 assert.deepEqual(sanitizeTimelines({standing:[shot,pass]}),{standing:[shot,pass]});
 assert.equal(currentPosition('standing',[shot,pass]),'side');
 assert.deepEqual(sanitizeExchanges('standing',[{...shot,responseId:'success:mount-bottom'}]),[]);
 const manual={...pass,label:'My private custom pass',responseId:'success-manual:north-top'};
 assert.equal(responseChoices(manual.from,manual).successes.length,0);
 assert.deepEqual(sanitizeExchanges('standing',[shot,manual]),[shot,manual]);
 assert.equal(currentPosition('standing',[shot,manual]),'north-top');
 assert.deepEqual(sanitizeExchanges('standing',[shot,{...manual,responseId:'success-manual:__proto__'}]),[shot]);
});

test('A-game identity is specific to position and intent, and an archived marker survives reload',async()=>{
 const {isSavedAGameMove}=await import('../docs/planner.mjs');
 const favorites={top:{offense:'Knee-cut pass'}};
 const favorite={from:'top',label:'Knee‑cut Pass',intent:'offense',responseId:'success:side',aGame:true};
 assert.ok(isSavedAGameMove('top',favorite,favorites));
 assert.equal(isSavedAGameMove('open-top',favorite,favorites),false);
 assert.equal(isSavedAGameMove('top',{...favorite,intent:'defense'},favorites),false);
 const plain={from:'top',label:'Weave pass',intent:'offense',responseId:'success:side',aGame:false};
 assert.deepEqual(sanitizeExchanges('top',[favorite]),[favorite]);
 assert.deepEqual(sanitizeExchanges('top',[plain]),[plain]);
 const invalid={...favorite,aGame:'yes'};
 assert.equal(Object.hasOwn(sanitizeExchanges('top',[invalid])[0],'aGame'),false);
});

test('quick stars keep other A-game moves, stay position-specific, and toggle independently',()=>{
 const primary={top:{offense:'Weave pass',defense:'Recover posture'},side:{offense:'Scarf hold'}};
 const move={label:'Knee Cut Pass',intent:'offense'};
 const another={label:'Toreando',intent:'offense'};
 let saved=toggleMoveFavorite(primary,'top',move);
 saved=toggleMoveFavorite(saved,'top',another);
 assert.deepEqual(moveOptions('top',saved).filter(x=>x.favorite).map(x=>x.label),['Weave pass','Knee Cut Pass','Toreando','Recover posture']);
 assert.equal(isSavedAGameMove('side',move,saved),false);
 assert.equal(isSavedAGameMove('top',{...move,intent:'defense'},saved),false);
 assert.deepEqual(sanitizeFavorites(JSON.parse(JSON.stringify(saved))),saved);
 saved=toggleMoveFavorite(saved,'top',{...move,label:' knee cut pass '});
 assert.equal(isSavedAGameMove('top',move,saved),false);
 assert.equal(isSavedAGameMove('top',another,saved),true);
 assert.equal(saved.top.offense,'Weave pass');
 assert.equal(saved.side.offense,'Scarf hold');
 saved=toggleMoveFavorite(saved,'top',{label:'Weave pass',intent:'offense'});
 assert.equal(saved.top.offense,'');
 assert.equal(isSavedAGameMove('top',another,saved),true);
});

test('Russian tie quick stars normalize to offense and imported duplicates are not offered twice',()=>{
 const move={label:'Russian tie',intent:'defense'};
 let saved=toggleMoveFavorite({},'standing',move);
 const resolved={label:'Russian tie (two-on-one)',intent:'offense'};
 assert.equal(isSavedAGameMove('standing',resolved,saved),true);
 assert.deepEqual(toggleMoveFavorite(saved,'standing',resolved),{});
 saved=sanitizeFavorites({standing:{offense:resolved.label,stars:[move,{...move,label:''},null]}});
 assert.equal(moveOptions('standing',saved).filter(x=>x.favorite).length,1);
});
