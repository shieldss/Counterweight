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

test('single 4:5 layout fits every exchange up to the 30-step limit, in readable route order',async()=>{
 const {layoutRecap,RECAP_WIDTH,RECAP_HEIGHT}=await import('../docs/recap.mjs');
 assert.equal(RECAP_WIDTH,1080);assert.equal(RECAP_HEIGHT,1350);
 assert.equal(layoutRecap(null),null);
 for(let n=1;n<=30;n++){
  const exchanges=Array.from({length:n},(_,index)=>({move:'Move '+index,terminal:index===n-1}));
  const {cells,columns}=layoutRecap({exchanges});
  assert.deepEqual(cells.map(c=>c.move),exchanges.map(c=>c.move));
  assert.equal(cells.at(-1).terminal,true);
  for(const [i,c] of cells.entries()){
   assert.ok(c.h>=62&&c.y+c.h<=1162.01&&c.x+c.w<=RECAP_WIDTH);
   for(const a of cells.slice(0,i))assert.ok(a.y+a.h<=c.y||a.x+a.w<=c.x||c.x+c.w<=a.x);
   if(i&&columns>1&&i%columns===0)assert.equal(c.x,cells[i-1].x);
  }
 }
});
