import {isSavedAGameMove,savedResponse,sanitizeExchanges,timelineFinish} from './planner.mjs';
import {positionLabel} from './positions.mjs';

// Whitelist only the exchange story. No builds, weights, account data, or notes.
export function makeRecap(start,steps,favorites){
 const path=sanitizeExchanges(start,steps), finish=timelineFinish(path);
 if(!finish)return null;
 const exchanges=path.map(step=>{
  const response=savedResponse(step), terminal=!!response.terminal;
  return {
   position:positionLabel(step.from), move:step.label,
   aGame:step.aGame??isSavedAGameMove(step.from,step,favorites),
   response:response.label,
   outcome:terminal?'Submission':step.responseId?.startsWith('counter:')?'Opponent counter':
    step.responseId?.startsWith('success')?'Move successful':'Outcome',
   next:terminal?'':positionLabel(response.to), same:response.to===step.from, terminal,
  };
 });
 return {start:positionLabel(start),finish:finish.label,finishPosition:positionLabel(finish.from),exchanges};
}

export const RECAP_WIDTH=1080, RECAP_HEIGHT=1350;
const W=RECAP_WIDTH,H=RECAP_HEIGHT;
const pad=n=>String(n).padStart(2,'0');
const family='system-ui, sans-serif';
const font=(ctx,weight,size)=>{ctx.font=`${weight} ${size}px ${family}`;};
// Opaque lane colors match the in-app Matchup flowchart.
export const recapFlowPalette={
 position:{fill:'#263549',ink:'#f7faff',soft:'#d5e2f3'},
 move:{fill:'#17385b',ink:'#f4f9ff',soft:'#bfd8f1'},
 reaction:{fill:'#4b3158',ink:'#fff8ff',soft:'#ebcfef'},
 finish:{fill:'#174c3d',ink:'#effff6',soft:'#baead3'},
};
export function recapFlowLanes({x,y,w,h},columns){
 const density=columns===3?'compact':columns===2?'medium':'wide';
 const gap=columns===3?20:columns===2?26:44;
 const deck=columns===3?23:columns===2?30:Math.min(49,Math.floor(h*.28));
 const laneW=(w-gap)/2, laneH=h-deck;
 const left={x,y:y+deck,w:laneW,h:laneH};
 const right={...left,x:x+laneW+gap};
 return {left,right,deck,gap,density,arrowY:left.y+laneH/2};
}

// A serpentine route keeps all 30 supported exchanges on ONE 4:5 poster.
// The column count and detail density depend on length, never on device size.
export function layoutRecap(recap){
 const count=recap?.exchanges.length??0;
 if(!count)return null;
 const columns=count<=4?1:count<=14?2:3;
 const bands=Math.ceil(count/columns);
 const hero=count===1?555:count<=4?365:count<=8?320:258;
 const top=hero+86,bottom=1162;
 const gap=columns===3?17:columns===2?28:36;
 const cellH=Math.min(count===1?477:columns===1?320:columns===2?232:153,(bottom-top-(bands-1)*gap)/bands);
 const cellW=columns===1?(count===1?876:824):columns===2?456:304;
 return {count,columns,hero,cells:recap.exchanges.map((row,i)=>{
  const band=Math.floor(i/columns), reversed=band%2===1;
  const col=reversed?columns-1-i%columns:i%columns;
  const x=columns===1?(W-cellW)/2:columns===2?62+col*500:54+col*334;
  return {...row,x,y:top+band*(cellH+gap),w:cellW,h:cellH,index:i};
 })};
}

// Keep the complete submission name even for long custom names.
export function recapHeading(ctx,finish,width,hero){
 const glyphs=Array.from(String(finish));
 for(let size=hero>=365?79:68;size>=10;size--){
  font(ctx,950,size);
  const lines=[];let line='';
  for(const char of glyphs){
   if(line&&ctx.measureText(line+char).width>width){
    const space=line.lastIndexOf(' ');
    if(space>0&&space>=line.length*.56){lines.push(line.slice(0,space));line=line.slice(space+1);}
    else{lines.push(line.trimEnd());line='';}
   }
   if(line||char!==' ')line+=char;
  }
  if(line)lines.push(line.trimEnd());
  const gap=Math.ceil(size*1.03),y=130+size;
  if(lines.length<=3&&y+gap*(lines.length-1)<=hero-54)return {lines,size,gap,y};
 }
 return {lines:[String(finish)],size:10,gap:12,y:121};
}

export function paintRecapPoster(recap,plan,canvas,art,belt=null){
 const ctx=canvas.getContext('2d');
 if(!ctx||!plan)return false;
 canvas.width=W;canvas.height=H;
 const base=belt?.base??'#091321', mint=belt?.accent??'#a5f5cd',white=belt?.ink??'#f4f5e9';
 const dim=belt?.muted??'#adbed0',route=belt?.arrow??'#bfd8f1',line=belt?.line??'#365666';
 const colors=belt?.lanes??recapFlowPalette;
 const {cells,hero,columns,count}=plan;
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 function text(s,x,y,size,weight,color,max){
  font(ctx,weight,size);ctx.fillStyle=color;
  ctx.fillText(String(s),x,y,max??W);
 }
 function fit(s,x,y,width,size,min,weight,color){
  s=String(s);font(ctx,weight,size);
  const actual=Math.max(min,Math.floor(size*Math.min(1,width/Math.max(1,ctx.measureText(s).width))));
  font(ctx,weight,actual);
  if(ctx.measureText(s).width>width){
   const chars=Array.from(s);
   while(chars.length&&ctx.measureText(chars.join('')+'…').width>width)chars.pop();
   s=chars.join('').trimEnd()+'…';
  }
  text(s,x,y,actual,weight,color);
 }
 function pline(points,color,width){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function arrow(points,color,small=false){
  const line=small?2:3, tip=small?6:9;
  pline(points,base,line+4);pline(points,color,line);
  const [x,y]=points.at(-1),[a,b]=points.at(-2),theta=Math.atan2(y-b,x-a);
  pline([[x-tip*Math.cos(theta-.55),y-tip*Math.sin(theta-.55)],[x,y],[x-tip*Math.cos(theta+.55),y-tip*Math.sin(theta+.55)]],color,line);
 }
 function rounded(box,fill,radius=10){
  ctx.beginPath();
  if(typeof ctx.roundRect==='function')ctx.roundRect(box.x,box.y,box.w,box.h,Math.min(radius,box.h/2,box.w/2));
  else ctx.rect(box.x,box.y,box.w,box.h);
  ctx.fillStyle=fill;ctx.fill();
 }
 function wrap(s,width,maxLines,maxSize,minSize,weight){
  s=String(s).trim();
  for(let size=maxSize;size>=minSize;size--){
   font(ctx,weight,size);
   const words=s.split(/\s+/);
   const lines=[];let line='',overflow=false;
   for(const word of words){
    if(ctx.measureText(word).width>width){overflow=true;break;}
    if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=word;}
    else line=line?line+' '+word:word;
   }
   if(line)lines.push(line);
   if(!overflow&&lines.length<=maxLines)return {lines,size};
  }
  return {lines:[s],size:minSize};
 }
 function lane(box,style,label,value,flag,density){
  const compact=density==='compact',tiny=box.h<56;
  const inset=compact?8:density==='medium'?11:20;
  const padY=tiny?12:compact?15:density==='medium'?17:26;
  const labelSize=tiny?10:compact?12:density==='medium'?13:18;
  const size=tiny?15:compact?19:density==='medium'?24:36;
  const min=tiny?12:compact?13:density==='medium'?15:20;
  const maxLines=box.h>145?3:box.h>69?2:1;
  const bodyWidth=box.w-inset*2, body=wrap(value,bodyWidth,maxLines,size,min,850);
  const gap=Math.ceil(body.size*1.1), offset=tiny?2:5;
  const stack=labelSize+body.size+offset+(body.lines.length-1)*gap;
  const lead=box.h>145?Math.max(padY,Math.round((box.h-stack)/2+labelSize)):padY;
  rounded(box,style.fill,compact?7:14);
  if(belt?.outlineLanes){ctx.strokeStyle=line;ctx.lineWidth=1.5;ctx.stroke();}
  fit(label,box.x+inset,box.y+lead,bodyWidth,labelSize,labelSize,850,style.soft);
  if(flag)text('★',box.x+box.w-inset-labelSize,box.y+lead,labelSize,950,style.soft);
  const y=box.y+Math.min(box.h-5-(body.lines.length-1)*gap,lead+body.size+offset);
  body.lines.forEach((line,i)=>fit(line,box.x+inset,y+i*gap,bodyWidth,body.size,body.size,850,style.ink));
 }
 rect(0,0,W,H,base);
 const artW=hero>=365?865:786, artX=W-artW;
 if(art?.naturalWidth){
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,hero);ctx.clip();
  const scaledH=art.naturalHeight*artW/art.naturalWidth;
  if(belt)ctx.filter='grayscale(100%)';
  ctx.drawImage(art,artX,Math.max(-18,Math.min(0,(hero-scaledH)*.24)),artW,scaledH);
  ctx.restore();
  if(belt)rect(artX,0,artW,hero,belt.accent+'20');
 }
 const fade=ctx.createLinearGradient(0,0,790,0);
 fade.addColorStop(0,base);fade.addColorStop(.24,base);fade.addColorStop(.6,base+'c4');fade.addColorStop(1,base+'00');
 rect(0,0,W,hero,fade);
 const shade=ctx.createLinearGradient(0,hero*.62,0,hero);
 shade.addColorStop(0,base+'00');shade.addColorStop(1,base);
 rect(0,hero*.62,W,hero*.38,shade);
 const heading=recapHeading(ctx,recap.finish,515,hero);
 const subtitleY=heading.y+heading.gap*(heading.lines.length-1)+34;
 if(belt){
  // A woven rank-bar motif, not a claim about the athlete's rank.
  const x=846,y=34,w=178,h=36;
  rounded({x:x-2,y:y-2,w:w+4,h:h+4},line,7);
  rounded({x,y,w,h},belt.strip,5);
  rounded({x:x+35,y,w:w-35,h},belt.tab,5);
  fit(belt.label.toUpperCase(),x+49,y+24,116,17,12,850,belt.stripeInk);
 }else if(subtitleY<=hero-46){
  // Keep header decoration below the subtitle, even in dense layouts.
  for(let i=0;i<5;i++)pline([[58+i*17,hero-23],[68+i*17,hero-38]],i<3?mint:line,2);
 }
 rect(57,39,6,26,mint);
 text('COUNTERWEIGHT   /   NO-GI PLAYBOOK',78,59,20,800,mint);
 ctx.save();ctx.translate(58,0);ctx.transform(1,0,-.085,1,0,0);
 text('Path to',21,119,hero>=365?57:49,950,mint);
 heading.lines.forEach((line,i)=>{
  const y=heading.y+heading.gap*i;
  text(line,y*.085,y,heading.size,950,white,515);
 });
 ctx.restore();
 fit('from '+recap.start,58,subtitleY,belt?595:760,hero>=365?30:25,17,800,mint);
 pline([[56,hero+9],[252,hero+9],[269,hero-8],[1024,hero-8]],line,2);
 text('PLANNED PATH',56,hero+49,18,900,mint);
 text(pad(count)+' '+(count===1?'EXCHANGE':'EXCHANGES'),846,hero+49,17,850,dim,178);
 const last=cells.at(-1);
 const small=columns===3;
 cells.slice(1).forEach((b,i)=>{
  const a=cells[i], from=recapFlowLanes(a,columns), to=recapFlowLanes(b,columns);
  if(a.y===b.y){
   const right=b.x>a.x;
   arrow([[right?a.x+a.w+2:a.x-2,from.arrowY],[right?b.x-3:b.x+b.w+3,to.arrowY]],route,small);
  }else{
   const ax=a.x+a.w/2,bx=b.x+b.w/2,sy=a.y+a.h,mid=(sy+b.y)/2;
   const points=[[ax,sy],[ax,mid],[bx,mid],[bx,b.y-3]];
   arrow(points.filter((p,i)=>!i||p[0]!==points[i-1][0]||p[1]!==points[i-1][1]),route,small);
  }
 });
 const endX=last.x+last.w/2;
 arrow([[endX,last.y+last.h],[endX,1180]],mint);
 cells.forEach(row=>{
  const {x,y,w,index}=row, {left,right,deck,density,arrowY}=recapFlowLanes(row,columns);
  const dense=density==='compact', wide=density==='wide';
  const tagH=deck-(wide?10:5), numW=wide?46:dense?27:34;
  rounded({x,y,w:numW,h:tagH},colors.position.fill,8);
  text(pad(index+1),x+(wide?11:dense?5:7),y+tagH*(wide?.69:.75),wide?20:dense?13:16,900,colors.position.ink);
  rounded({x:x+numW+5,y,w:w-numW-5,h:tagH},colors.position.fill,8);
  fit(row.position,x+numW+(wide?17:12),y+tagH*(wide?.69:.75),w-numW-(wide?27:19),wide?23:dense?14:17,dense?12:15,780,colors.position.ink);
  const won=row.terminal||row.outcome==='Move successful';
  const reply=row.outcome==='Outcome'&&row.same?'Position unchanged':row.outcome==='Move successful'&&row.next?row.next:row.response;
  const label=row.terminal?'SUBMISSION':won?'SUCCESS':row.outcome==='Opponent counter'?'COUNTER':'OUTCOME';
  arrow([[left.x+left.w+2,arrowY],[right.x-3,arrowY]],route,dense);
  lane(left,colors.move,'YOUR MOVE',row.move,row.aGame,density);
  lane(right,won?colors.finish:colors.reaction,label,reply,false,density);
 });
 rounded({x:56,y:1182,w:968,h:103},colors.finish.fill,14);
 const finishMark=last.aGame?'★ A-GAME FINISH':'✓ PLANNED FINISH';
 text(finishMark,76,1213,18,900,belt?colors.finish.soft:mint);
 fit(recap.finish,76,1260,624,46,19,950,belt?colors.finish.ink:white);
 fit(recap.finishPosition,721,1259,282,20,14,800,belt?colors.finish.soft:mint);
 text('TRAINING PLAN  /  NOT A MATCH RESULT',56,1322,17,850,dim);
 text('COUNTERWEIGHT',858,1322,17,850,mint,166);
 return true;
}

export function loadRecapArtwork(){
 return new Promise(resolve=>{
  const art=new Image();
  art.onload=()=>resolve(art);
  art.onerror=()=>resolve(null);
  art.src=new URL('./recap-art.webp',import.meta.url).href;
 });
}

export function slideBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image could not be exported')),'image/png'));
}
