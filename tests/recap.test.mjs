import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRecap,recapFlowLanes,recapFlowPalette} from '../docs/recap.mjs';
import {contrast} from '../docs/appearance.mjs';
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
   const {left,right,arrowY}=recapFlowLanes(c,columns);
   assert.ok(left.y>c.y&&left.x+left.w<right.x);
   assert.ok(Math.abs(right.x+right.w-c.x-c.w)<.01);
   assert.equal(right.y,left.y);
   assert.ok(arrowY>left.y&&arrowY<left.y+left.h);
   for(const a of cells.slice(0,i))assert.ok(a.y+a.h<=c.y||a.x+a.w<=c.x||c.x+c.w<=a.x);
   if(i&&columns>1&&i%columns===0)assert.equal(c.x,cells[i-1].x);
  }
 }
});

test('poster heading fits the selected submission, including a long custom name',async()=>{
 const {recapHeading}=await import('../docs/recap.mjs');
 const ctx={font:'',measureText(s){return {width:Array.from(s).length*Number(this.font.match(/ (\d+)px/)[1])*.68};}};
 for(const name of ['Kimura','North–south choke','A Very Long Custom Submission Name That Still Deserves To Fit On The Poster','X'.repeat(80),'🦋'.repeat(80)]){
  for(const hero of [258,320,555]){
   const {lines,size,y,gap}=recapHeading(ctx,name,515,hero);
   assert.equal(lines.join('').replace(/\s/g,''),name.replace(/\s/g,''));
   assert.ok(lines.length<=3&&y+gap*(lines.length-1)<=hero-54);
   assert.ok(lines.every(x=>ctx.measureText(x).width<=515));
   assert.ok(size>=10);
  }
 }
});

test('share palette matches the matchup flowchart and keeps text readable',()=>{
 const css=readFileSync(new URL('../docs/style.css',import.meta.url),'utf8');
 const keys={position:'position',move:'you',reaction:'theirs',finish:'win'};
 for(const [name,{fill,ink,soft}] of Object.entries(recapFlowPalette)){
  const key=keys[name];
  assert.ok(css.includes('--chart-'+key+':'+fill));
  assert.ok(css.includes('--chart-'+key+'-ink:'+ink));
  assert.ok(contrast(fill,ink)>=4.5&&contrast(fill,soft)>=4.5);
 }
});

test('header decorations clear the subtitle on short and dense posters',async()=>{
 const {layoutRecap,paintRecapPoster}=await import('../docs/recap.mjs');
 for(const count of [1,8,9,30]){
  for(const finish of ['Kimura','A Very Long Custom Submission Name That Still Deserves To Fit On The Poster']){
   const recap={start:'Half guard · Top',finish,finishPosition:'Side control · Top',
    exchanges:Array.from({length:count},(_,i)=>({position:'Half guard · Top',move:'Move',
     response:'Response',next:'Side control · Top',outcome:'Outcome',terminal:i===count-1}))};
   const plan=layoutRecap(recap), strokes=[], labels=[];
   let path=[];
   const ctx=new Proxy({
    measureText(s){return {width:Array.from(s).length*Number(this.font.match(/ (\d+)px/)[1])*.68};},
    fillText(s,x,y){labels.push({s,x,y});},
    createLinearGradient(){return {addColorStop(){}};},
    beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},
    stroke(){strokes.push(path.slice());},
   },{get(target,key){return key in target?target[key]:()=>{};}});
   const canvas={getContext:()=>ctx};
   assert.equal(paintRecapPoster(recap,plan,canvas,null),true);
   const subtitle=labels.find(({s})=>s==='from Half guard · Top');
   assert.ok(subtitle);
   const accents=strokes.filter(p=>p.length===2&&p[0][0]>=58&&p[0][0]<=126&&p[0][1]===plan.hero-23&&p[1][1]===plan.hero-38);
   if(count===1&&finish==='Kimura')assert.equal(accents.length,5);
   if(count>=9&&finish==='Kimura')assert.equal(accents.length,0);
   assert.ok(accents.every(p=>Math.min(...p.map(pt=>pt[1]))-subtitle.y>=8));
  }
 }
});
