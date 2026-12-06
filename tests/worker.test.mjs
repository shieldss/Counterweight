import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('service worker precaches and reopens under the GitHub project subpath offline',async()=>{
 const origin='https://shieldss.github.io/Counterweight/';
 const events={}, map=new Map(), deleted=[];
 let offline=false, claimed=false, skipped=false;
 const api={URL,Request,Response,
  self:{registration:{scope:origin},skipWaiting:async()=>{skipped=true;},clients:{claim(){claimed=true;}},addEventListener:(k,v)=>events[k]=v},
  caches:{keys:async()=>['unrelated','counterweight-shell-old'],delete:async k=>deleted.push(k),
   open:async()=>({addAll:async a=>a.forEach(r=>map.set(r.url,new Response(r.url))),match:async k=>map.get(k)})},
  fetch:async request=>{if(offline)throw Error('offline');return new Response(request.url);}
 };
 vm.runInNewContext(readFileSync('docs/sw.js','utf8'),api);
 let p;await events.install({waitUntil:x=>p=x});await p;
 assert.equal(skipped,false);
 events.message({data:{type:'OTHER'},waitUntil:x=>p=x});
 assert.equal(skipped,false);
 events.message({data:{type:'COUNTERWEIGHT_ACTIVATE_UPDATE'},waitUntil:x=>p=x});
 await p;
 assert.equal(skipped,true);
 await events.activate({waitUntil:x=>p=x});await p;
 offline=true;
 assert.equal(claimed,true);assert.deepEqual(deleted,['counterweight-shell-old']);
 assert.equal(map.size,29);
 const get=async(path,mode)=>{p=undefined;events.fetch({request:{url:new URL(path,origin).href,method:'GET',mode},respondWith:x=>p=x});return p;};
 const nav=await get('./?tracking=1','navigate');assert.equal(await nav.text(),origin);
 const js=await get('./app.mjs','cors');assert.equal(await js.text(),origin+'app.mjs');
 assert.equal(await (await get('./positions.mjs','cors')).text(),origin+'positions.mjs');
 assert.equal(await (await get('./updates.mjs','cors')).text(),origin+'updates.mjs');
 assert.equal(await (await get('./storage.mjs','cors')).text(),origin+'storage.mjs');
 assert.equal(await (await get('./planner.mjs','cors')).text(),origin+'planner.mjs');
 assert.equal(await (await get('./move-library.mjs','cors')).text(),origin+'move-library.mjs');
 assert.equal(await (await get('./position-catalog.mjs','cors')).text(),origin+'position-catalog.mjs');
 assert.equal(await (await get('./height.mjs','cors')).text(),origin+'height.mjs');
 assert.equal(await (await get('./counters.mjs','cors')).text(),origin+'counters.mjs');
 assert.equal(await (await get('./success-transitions.mjs','cors')).text(),origin+'success-transitions.mjs');
 assert.equal(await (await get('./submissions.mjs','cors')).text(),origin+'submissions.mjs');
 assert.equal(await (await get('./submission-videos.mjs','cors')).text(),origin+'submission-videos.mjs');
 assert.equal(await (await get('./build-counters.mjs','cors')).text(),origin+'build-counters.mjs');
 assert.equal(await (await get('./appearance.mjs','cors')).text(),origin+'appearance.mjs');
 assert.equal(await (await get('./russian-tie.mjs','cors')).text(),origin+'russian-tie.mjs');
 assert.equal(await (await get('./recap.mjs','cors')).text(),origin+'recap.mjs');
 assert.equal(await (await get('./leg-flows.mjs','cors')).text(),origin+'leg-flows.mjs');
 assert.equal(await (await get('./recap-art.webp','no-cors')).text(),origin+'recap-art.webp');
 assert.equal(await (await get('./position-recommendations.mjs','cors')).text(),origin+'position-recommendations.mjs');
 assert.equal(await (await get('./strategies.mjs','cors')).text(),origin+'strategies.mjs');
 assert.equal(await get('https://other.example/','cors'),undefined);
 assert.equal(await get('/Other/app.mjs','cors'),undefined);
});
