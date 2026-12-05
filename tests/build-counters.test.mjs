import test from 'node:test';
import assert from 'node:assert/strict';
import {prioritizeCounters,counterMechanic} from '../docs/build-counters.mjs';
import {builds} from '../docs/data.mjs';
import {positionCatalog} from '../docs/position-catalog.mjs';
import {moveOptions,responseChoices,positionMoves,savedResponse} from '../docs/planner.mjs';

test('all supported counter families have mechanics; ranking preserves IDs and results',()=>{
 const coverage={};
 for(const [position,cat] of Object.entries(positionCatalog)){
  for(const intent of ['offense','defense']){
   for(const label of [positionMoves(position)[intent],...cat[intent].flatMap(([,items])=>items)]){
    const counters=responseChoices(position,{intent,label}).counters;
    assert.ok(counters.every(c=>counterMechanic(c.id)||c.id.startsWith('counter:leg:')),position+': '+label);
    for(const [build] of builds){
     const ranked=prioritizeCounters(counters,{build});
     const original=new Map(counters.map(x=>[x.id,x.to]));
     assert.equal(ranked.length,original.size);
     assert.ok(ranked.every(x=>original.get(x.id)===x.to));
     coverage[build]=(coverage[build]??0)+Number(!!ranked[0].rehearseFirst);
    }
   }
  }
 }
 for(const [build] of builds)assert.ok(coverage[build]>0,build);
});
test('the same pass prioritizes different valid counters for different builds',()=>{
 const from='top', move={label:'Knee-cut pass',intent:'offense'};
 const long=responseChoices(from,move,[],{build:'long-light',relativeWeight:'same'});
 const compact=responseChoices(from,move,[],{build:'compact-heavy'});
 assert.equal(long.counters[0].id,'counter:slice:0');
 assert.equal(compact.counters[0].id,'counter:slice:1');
 assert.equal(long.counters[0].rehearseFirst,true);
 assert.equal(compact.counters[0].rehearseFirst,true);
 assert.deepEqual(long.successes,compact.successes);
 assert.deepEqual(responseChoices(from,move,[],{build:'',relativeWeight:'lighter'}),responseChoices(from,move));
 assert.deepEqual(responseChoices(from,{label:'Bridge and roll (upa)',intent:'offense'},[],{build:'long-light'}).counters,[]);
 assert.equal(savedResponse({from,...move,responseId:long.counters[0].id}).to,'shield-top');
});
test('relative weight can change the preference without changing the build',()=>{
 const move={label:'Single-leg takedown',intent:'offense'};
 const balanced=responseChoices('standing',move,[],{build:'compact-light',relativeWeight:'same'});
 const heavierOpponent=responseChoices('standing',move,[],{build:'compact-light',relativeWeight:'lighter'});
 assert.equal(balanced.counters[0].rehearseFirst,true);
 assert.equal(heavierOpponent.counters[0].rehearseFirst,undefined);
 const generic=responseChoices('top',{label:'My pass',intent:'offense'},[],{build:'long-light'});
 assert.deepEqual(generic.counters,[]);
 const custom=moveOptions('top',{top:{offense:'My pass',offenseReference:'Knee-cut pass'}}).find(x=>x.favorite);
 const linked=responseChoices('top',custom,[],{build:'compact-heavy'});
 assert.equal(linked.reference,'Knee-cut pass');
 assert.equal(linked.counters[0].id,'counter:slice:1');
 assert.deepEqual(linked.successes,[]);
});
