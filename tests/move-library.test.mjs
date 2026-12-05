import test from 'node:test';
import assert from 'node:assert/strict';
import {builtInMoves,sanitizeMoveLibrary,movesForPosition,presentMove} from '../docs/move-library.mjs';
import {responseChoices,sanitizeTimelines} from '../docs/planner.mjs';
import {suggestedRoutes} from '../docs/position-recommendations.mjs';

const weave=builtInMoves('top').find(x=>x.label==='Weave pass');
const id='00000000-0000-4000-a000-000000000007';
test('renaming a starter preserves its behaviors and archived success after deletion or restore',()=>{
 const library=sanitizeMoveLibrary({overrides:[{position:'top',key:weave.key,label:'My weave'}]});
 const move=presentMove('top',{intent:'offense',label:'Weave pass'},library);
 assert.equal(move.label,'My weave');
 assert.deepEqual(responseChoices('top',move),responseChoices('top',weave));
 const step={from:'top',label:move.label,intent:move.intent,sourceLabel:move.sourceLabel,responseId:'success:side'};
 assert.deepEqual(sanitizeTimelines({top:[step]}).top,[step]);
 const hidden=sanitizeMoveLibrary({overrides:[{...library.overrides[0],hidden:true}]});
 for(const label of ['My weave','Weave pass'])assert.equal(presentMove('top',{intent:'offense',label},hidden),null);
 assert.ok(movesForPosition('top',hidden,true).find(x=>x.key===weave.key).hidden);
 assert.ok(!movesForPosition('top',hidden).find(x=>x.key===weave.key));
 assert.ok(!suggestedRoutes('top',{},()=>[],(pos,m)=>presentMove(pos,m,hidden)).some(x=>x.label==='Weave pass'));
 assert.equal(sanitizeTimelines({top:[step]}).top[0].label,'My weave');
});
test('custom moves stay local to their position and only borrow counters',()=>{
 const lib=sanitizeMoveLibrary({custom:[{id,position:'top',label:'  My  trick  ',intent:'offense',reference:'Weave pass'}]});
 assert.equal(movesForPosition('side',lib).some(x=>x.custom),false);
 const custom=movesForPosition('top',lib).find(x=>x.custom);
 assert.equal(custom.label,'My trick');
 assert.equal(custom.reference,'Weave pass');
 assert.deepEqual(responseChoices('top',custom).counters,responseChoices('top',weave).counters);
 assert.deepEqual(responseChoices('top',custom).successes,[]);
 assert.deepEqual(sanitizeMoveLibrary(JSON.parse(JSON.stringify(lib))),lib);
});
test('unsafe or duplicate import entries cannot overwrite original moves',()=>{
 const lib=sanitizeMoveLibrary({overrides:[{position:'top',key:weave.key,label:'Chest-to-chest half guard'},{position:'side',key:'fake'}],custom:[
  {id,position:'top',label:'weave PASS',intent:'offense'},
  {id:{toString:'bad'},position:'top',label:'Other',intent:'offense'},
  {id,position:'no-such-position',label:'My trick',intent:'offense'},
 ]});
 assert.deepEqual(lib.custom,[]);
 assert.deepEqual(lib.overrides,[]);
 assert.deepEqual(sanitizeMoveLibrary(null),{custom:[],overrides:[]});
});
