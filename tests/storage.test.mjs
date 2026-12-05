import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_KEY,SETUP_KEY,ROUND_PREFIX,readRounds,appendRounds,archiveLegacyRounds,writeSetup,backupSnapshot} from '../docs/storage.mjs';

function mockStorage(){
 const data=new Map();
 return {
  getItem:key=>data.get(key)??null,
  setItem:(key,value)=>data.set(key,value),
  key:i=>[...data.keys()][i]??null,
  get length(){return data.size;},
 };
}
const round=(id,at='2026-12-01')=>({id,at,cue:'frames',status:'notSeen'});
const ids=storage=>readRounds(storage).entries.map(r=>r.id);

test('two clients append independently and editing setup cannot overwrite either round',()=>{
 const storage=mockStorage();
 const snapshotA=ids(storage),snapshotB=ids(storage);
 appendRounds(storage,[round('A')],()=> 'batch-a');
 writeSetup(storage,{moves:'weave pass'});
 appendRounds(storage,[round('B')],()=> 'batch-b');
 assert.deepEqual(snapshotA,[]);
 assert.deepEqual(snapshotB,[]);
 assert.deepEqual(ids(storage),['A','B']);
 assert.deepEqual(JSON.parse(storage.getItem(SETUP_KEY)),{moves:'weave pass'});
 assert.equal(storage.getItem(LEGACY_KEY),null);
});
test('archived legacy rounds survive a stale old page clearing the legacy snapshot',()=>{
 const storage=mockStorage();
 const legacy={moves:'weave pass',entries:[round('old')]};
 storage.setItem(LEGACY_KEY,JSON.stringify(legacy));
 archiveLegacyRounds(storage,legacy,()=> 'legacy');
 archiveLegacyRounds(storage,legacy,()=> assert.fail('already archived'));
 storage.setItem(LEGACY_KEY,JSON.stringify({...legacy,entries:[]}));
 assert.deepEqual(ids(storage),['old']);
});
test('concurrent imports deduplicate records and damaged batches never erase good rounds',()=>{
 const storage=mockStorage();
 appendRounds(storage,[round('shared'),round('A')],()=> 'batch-a');
 appendRounds(storage,[round('shared'),round('B')],()=> 'batch-b');
 storage.setItem(ROUND_PREFIX+'bad','not json');
 assert.deepEqual(ids(storage),['A','B','shared']);
 assert.equal(readRounds(storage).unreadable,true);
});

test('backup reads the latest saved setup and rounds, not a stale tab',()=>{
 const storage=mockStorage();
 const defaults={height:'',aGame:{},timelines:{},moves:'',entries:[],view:'matchup'};
 storage.setItem(LEGACY_KEY,JSON.stringify({moves:'Old move list',height:'5 ft 5 in'}));
 writeSetup(storage,{height:'5 ft 6 in',aGame:{},unrelated:'not exported'});
 const first=backupSnapshot(storage,defaults,'1.5.1','settings');
 writeSetup(storage,{height:'5 ft 7 in',aGame:{top:{offense:'Backstep pass'}},timelines:{top:[{responseId:'counter:backstep:0'}]}});
 appendRounds(storage,[round('current')],()=> 'current');
 const second=backupSnapshot(storage,defaults,'1.5.1','settings');
 assert.equal(first.backup.height,'5 ft 6 in');
 assert.deepEqual(second.backup,{format:'counterweight',version:'1.5.1',height:'5 ft 7 in',aGame:{top:{offense:'Backstep pass'}},timelines:{top:[{responseId:'counter:backstep:0'}]},moves:'Old move list',view:'settings',entries:[round('current')]});
 assert.equal(second.unreadable,false);
});

test('full backup keeps custom data, position assignments and catalog in separate sections',()=>{
 const storage=mockStorage(), defaults={position:'seated',aGame:{},moveLibrary:null,customSubmissions:[],submissionAGame:{},timelines:{},appearance:null};
 const customId='d10886c5-20a7-431d-97ba-c07b34eede3e';
 const latest={
  position:'top',aGame:{top:{stars:[{label:'Practice move',intent:'offense'}]}},
  moveLibrary:{custom:[{id:customId,label:'Practice move',position:'top',intent:'offense',followUps:[{kind:'position',position:'side'}]}],overrides:[{position:'top',key:'offense:weave pass',label:'My weave',hidden:true}]},
  customSubmissions:[{id:customId,label:'Practice finish',position:'side'}],
  submissionAGame:{side:['custom-submission:'+customId]},timelines:{top:[{from:'top',label:'Practice move',responseId:'success-followup:side'}]},
  appearance:{style:'glass',mode:'dark'},
 };
 const catalog={positions:[{id:'top',title:'Half guard',moves:[{key:'offense:weave pass'}]}]};
 writeSetup(storage,{...latest,catalog:{positions:[{id:'not-a-built-in'}]}});
 const drill={id:'drill',at:'2026-12-03',position:'side',positionResult:'goal',start:'top'};
 appendRounds(storage,[drill],()=> 'drill');
 const {backup}=backupSnapshot(storage,defaults,'1.23.2','settings',catalog);
 assert.deepEqual(JSON.parse(JSON.stringify(backup)),{format:'counterweight',version:'1.23.2',...latest,view:'settings',entries:[drill],catalog});
});
