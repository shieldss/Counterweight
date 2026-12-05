import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRecap} from '../docs/recap.mjs';
const pass={from:'top',label:'Weave pass',intent:'offense',responseId:'success:side',aGame:true,opponentNotes:'private notes',weight:174};
const finish={from:'side',label:'Kimura',intent:'offense',responseId:'submission:kimura'};
test('only finished plans generate recaps, and the recap contains only the exchange story',()=>{
 assert.equal(makeRecap('top',[pass],{}),null);
 const recap=makeRecap('top',[pass,finish],{});
 assert.equal(recap.start,'Half guard · Top');
 assert.equal(recap.finishPosition,'Side control · Top');
 assert.equal(recap.finish,'Kimura');
 assert.equal(recap.exchanges[0].aGame,true);
 assert.equal(recap.exchanges[0].next,'Side control · Top');
 assert.deepEqual(recap.exchanges.at(-1),{position:'Side control · Top',move:'Kimura',aGame:false,response:'Opponent taps',outcome:'Submission',next:'',same:true,terminal:true});
 assert.doesNotMatch(JSON.stringify(recap),/private notes|174|weight/);
});

test('feed slides have a fixed 4:5 ratio and paginate without dropping or reordering rows',async()=>{
 const {paginateRows,RECAP_WIDTH,RECAP_HEIGHT}=await import('../docs/recap.mjs');
 assert.equal(RECAP_WIDTH,1080);assert.equal(RECAP_HEIGHT,1350);
 const rows=Array.from({length:30},(_,index)=>({index,h:index%3===0?380:220}));
 const pages=paginateRows(rows);
 assert.ok(pages.length>1);
 assert.deepEqual(pages.flat().map(x=>x.index),rows.map(x=>x.index));
 for(const page of pages)assert.ok(page.reduce((a,b)=>a+b.h,0)+28*(page.length-1)<=828);
});
