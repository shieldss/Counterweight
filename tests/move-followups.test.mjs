import test from 'node:test';
import assert from 'node:assert/strict';
import {builtInMoves,followUpOptions,presentMove,setBuiltInVisibility,sanitizeFollowUps,sanitizeMoveLibrary} from '../docs/move-library.mjs';
import {currentPosition,sanitizeExchanges,savedResponse} from '../docs/planner.mjs';
import {makeRecap} from '../docs/recap.mjs';
const weave=builtInMoves('top').find(x=>x.label==='Weave pass');
const mount=builtInMoves('side').find(x=>x.label==='Advance toward mount');
const links=[
 {kind:'position',position:'north-top'},
 {kind:'move',position:'side',key:mount.key},
 {kind:'custom',position:'scarf-top',label:'My hold',intent:'offense'},
];
test('up to three distinct valid options survive a backup round trip',()=>{
 const library=sanitizeMoveLibrary({overrides:[{position:'top',key:weave.key,label:weave.label,followUps:[...links,{kind:'position',position:'standing'}]}]});
 assert.equal(library.overrides.length,1);
 assert.deepEqual(library.overrides[0].followUps,links);
 assert.deepEqual(sanitizeMoveLibrary(JSON.parse(JSON.stringify(library))),library);
 assert.deepEqual(sanitizeFollowUps([links[0],links[0],{kind:'move',position:'side',key:'invalid'}]),[links[0]]);
 assert.deepEqual(sanitizeFollowUps([{kind:'custom',position:'side',label:'',intent:'offense'},{kind:'position',position:'bad'}]),[]);
});
test('resolving follow-up moves uses current names and respects hidden targets',()=>{
 const source={position:'top',key:weave.key,label:weave.label,followUps:links};
 const target={position:'side',key:mount.key,label:'My mount entry'};
 const library=sanitizeMoveLibrary({overrides:[source,target]});
 const selected=presentMove('top',weave,library);
 assert.deepEqual(followUpOptions(selected,library).map(x=>[x.position,x.move?.label]),[
  ['north-top',undefined],['side','My mount entry'],['scarf-top','My hold'],
 ]);
 const hidden=sanitizeMoveLibrary({overrides:[source,{...target,hidden:true}]});
 assert.deepEqual(followUpOptions(selected,hidden).map(x=>x.index),[0,2]);
});
test('archived follow-ups preserve the landing independently of the move library',()=>{
 const step={from:'top',label:'Weave pass',intent:'offense',responseId:'success-followup:side'};
 const path=[step,{from:'side',label:'Kimura',intent:'offense',responseId:'submission:kimura'}];
 assert.deepEqual(sanitizeExchanges('top',path),path);
 assert.equal(currentPosition('top',[step]),'side');
 assert.equal(savedResponse({...step,responseId:'success-followup:bad'}),null);
 assert.equal(makeRecap('top',path,{}).exchanges[0].outcome,'Move successful');
});
test('hiding and restoring preserves the name and all three follow-ups',()=>{
 const library=sanitizeMoveLibrary({overrides:[{position:'top',key:weave.key,label:'My weave',followUps:links}]});
 const hidden=setBuiltInVisibility(library,'top',weave.key,true);
 assert.equal(presentMove('top',weave,hidden),null);
 const backup=sanitizeMoveLibrary(JSON.parse(JSON.stringify(hidden)));
 const restored=setBuiltInVisibility(backup,'top',weave.key,false);
 assert.deepEqual(restored,library);
 assert.equal(presentMove('top',weave,restored).label,'My weave');
 assert.equal(followUpOptions(presentMove('top',weave,restored),restored).length,3);
 const empty=sanitizeMoveLibrary(null);
 assert.deepEqual(setBuiltInVisibility(setBuiltInVisibility(empty,'top',weave.key,true),'top',weave.key,false),empty);
});
