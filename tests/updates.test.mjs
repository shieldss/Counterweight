import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkForAppUpdate} from '../docs/updates.mjs';
import {version} from '../docs/data.mjs';

test('shell and app report the same release version',()=>{
 assert.ok(readFileSync('docs/sw.js','utf8').includes(`counterweight-shell-v${version}'`));
});

test('an unchanged release does not reload the app',async()=>{
 const status=[];
 const active={};
 await checkForAppUpdate({active,update:async()=>{}},{controller:active},text=>status.push(text),()=>assert.fail('unexpected reload'));
 assert.deepEqual(status,['You’re up to date.']);
});

test('an already downloaded update activates before reloading',async()=>{
 const worker=new EventTarget(), controller=new EventTarget(), status=[];
 let reloaded=0;
 worker.postMessage=message=>{
  assert.deepEqual(message,{type:'COUNTERWEIGHT_ACTIVATE_UPDATE'});
  assert.equal(reloaded,0);
  controller.controller=worker;
  controller.dispatchEvent(new Event('controllerchange'));
 };
 await checkForAppUpdate({waiting:worker,update:()=>assert.fail('unnecessary network check')},controller,text=>status.push(text),()=>reloaded++);
 assert.deepEqual(status,['Installing the update…']);
 assert.equal(reloaded,1);
});

test('a network failure or stalled update is not reported as up to date',async()=>{
 for(const update of [async()=>{throw Error('offline');},()=>new Promise(()=>{})]){
  const status=[];
  await checkForAppUpdate({update},{},text=>status.push(text),()=>assert.fail('unexpected reload'),10);
  assert.match(status.at(-1),/Couldn’t complete/);
 }
});

test('offline is not reported as up to date',async()=>{
 const status=[];
 await checkForAppUpdate({update:()=>assert.fail('network check while offline')},{},text=>status.push(text),()=>assert.fail('unexpected reload'),10,false);
 assert.match(status.at(-1),/offline/);
});
