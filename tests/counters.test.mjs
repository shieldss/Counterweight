import test from 'node:test';
import assert from 'node:assert/strict';
import {positionCatalog,catalogChoiceCount} from '../docs/position-catalog.mjs';
import {positionFor} from '../docs/positions.mjs';
import {positionMoves,responseChoices,sanitizeExchanges,currentPosition,savedResponse} from '../docs/planner.mjs';
import {researchedCounters} from '../docs/counters.mjs';

test('every catalog and starter choice has two attributed and usable responses',()=>{
 const responsePairs=new Set();
 let covered=0;
 for(const [pos,row] of Object.entries(positionCatalog)){
  for(const intent of ['offense','defense']){
   for(const label of [positionMoves(pos)[intent],...row[intent].flatMap(([,items])=>items)]){
    const choices=researchedCounters(pos,label);
    assert.equal(choices.length,2,`${pos} / ${label}`);
    assert.notEqual(choices[0].label,choices[1].label);
    assert.ok(choices.every(x=>x.label.startsWith('They ')&&positionFor(x.to)&&x.source[1].startsWith('https://')),label);
    responsePairs.add(choices[0].id.split(':')[1]);covered++;
   }
  }
 }
 assert.equal(covered,catalogChoiceCount+2*Object.keys(positionCatalog).length);
 assert.ok(responsePairs.size>=100);
});

test('same-start passes show different defenses with different branch outcomes',()=>{
 const options=label=>responseChoices('top',{intent:'offense',label}).counters;
 assert.match(options('Weave pass')[0].label,/withdraw the top knee/);
 assert.match(options('Knee-cut pass')[0].label,/catch your cutting leg/);
 assert.equal(options('Knee-cut pass')[0].to,'shield-top');
 assert.match(options('Backstep pass')[0].label,/secure back control/);
 assert.equal(options('Backstep pass')[0].to,'back-bottom');
 assert.equal(options('Weave pass')[0].to,'top');
 assert.equal(options('knee-cut pass')[0].id,options('Knee-cut pass')[0].id);
});

test('unknown custom moves show only manual outcomes, and legacy saved branches are preserved',()=>{
 const custom=responseChoices('top',{intent:'offense',label:'My mystery version of a knee cut'});
 assert.deepEqual(custom.counters,[]);
 assert.ok(custom.outcomes.length);
 const legacy={from:'top',label:'Original move',intent:'offense',reaction:0};
 const move={from:'side',label:'Step over to mount',intent:'offense',responseId:'counter:mountEntry:1'};
 assert.deepEqual(sanitizeExchanges('top',[legacy,move]),[legacy,move]);
 assert.equal(savedResponse(legacy).to,'side');
 assert.equal(currentPosition('top',[legacy,move]),'top');
 assert.deepEqual(sanitizeExchanges('top',[{...legacy,responseId:'unrecognized'}]),[]);
});

test('custom favorites can adopt researched defenses without guessing successful landings',async()=>{
 const {defenseReference,moveOptions,sanitizeFavorites}=await import('../docs/planner.mjs');
 const aGame=sanitizeFavorites({top:{offense:'My pressure pass',offenseReference:' weave PASS ',defense:'My custom reset',defenseReference:'Hook sweep'},side:{offense:'My pin',offenseReference:'Weave pass'}});
 assert.equal(defenseReference('top',' weave PASS '),'Weave pass');
 assert.equal(aGame.top.offenseReference,'Weave pass');
 assert.equal(aGame.top.defenseReference,undefined);
 assert.equal(aGame.side.offenseReference,undefined);
 const move=moveOptions('top',aGame).find(x=>x.key==='offense-favorite');
 assert.equal(move.label,'My pressure pass');
 const r=responseChoices('top',move);
 assert.equal(r.reference,'Weave pass');
 assert.deepEqual(r.counters,researchedCounters('top','Weave pass'));
 assert.deepEqual(r.successes,[]);
 const old={from:'top',label:move.label,intent:'offense',responseId:r.counters[0].id};
 assert.deepEqual(sanitizeExchanges('top',[old]),[old]);
 const catalog=responseChoices('top',{label:'Backstep pass',intent:'offense',reference:'Weave pass'});
 assert.equal(catalog.reference,'');
 assert.deepEqual(catalog.counters,researchedCounters('top','Backstep pass'));
 assert.equal(sanitizeFavorites({top:{offense:'Backstep pass',offenseReference:'Weave pass'}}).top.offenseReference,undefined);
});
