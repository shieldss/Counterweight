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

function linesFor(ctx,input,max){
 const lines=[];
 let line='';
 for(const word of String(input).split(/\s+/)){
  if(!word)continue;
  const next=line?line+' '+word:word;
  if(ctx.measureText(next).width<=max){line=next;continue;}
  if(line){lines.push(line);line='';}
  if(ctx.measureText(word).width<=max){line=word;continue;}
  for(const letter of Array.from(word)){
   if(line&&ctx.measureText(line+letter).width>max){lines.push(line);line='';}
   line+=letter;
  }
 }
 if(line)lines.push(line);
 return lines;
}

export const RECAP_WIDTH=1080, RECAP_HEIGHT=1350;
const MARGIN=58, TRACK=91, CARD=133, CARD_WIDTH=889, GAP=28;
const CONTENT_TOP=360, CONTENT_BOTTOM=1188;
const family='system-ui, sans-serif';
const selectFont=(ctx,weight,size)=>{ctx.font=`${weight} ${size}px ${family}`;};
const wrapped=(ctx,s,max,weight,size)=>{selectFont(ctx,weight,size);return linesFor(ctx,s,max);};

export function paginateRows(rows,available=CONTENT_BOTTOM-CONTENT_TOP){
 const pages=[];
 let page=[], used=0;
 for(const row of rows){
  if(page.length&&used+GAP+row.h>available){pages.push(page);page=[];used=0;}
  used+=(page.length?GAP:0)+row.h;
  page.push(row);
 }
 if(page.length)pages.push(page);
 return pages;
}
export function layoutRecap(recap,measureCanvas){
 const ctx=measureCanvas.getContext('2d');
 if(!ctx||!recap?.exchanges.length)return [];
 const rows=recap.exchanges.map((row,index)=>{
  const move=wrapped(ctx,row.move,392,800,32),reply=wrapped(ctx,row.response,382,650,28);
  const next=row.next?wrapped(ctx,(row.same?'STAYS IN  ·  ':'NEXT  →  ')+row.next,803,700,24):[];
  const laneHeight=Math.max(34*move.length+(row.aGame?26:0),32*reply.length);
  return {...row,index,move,reply,next,laneHeight,h:128+laneHeight+(next.length?44+26*next.length:0)};
 });
 return paginateRows(rows);
}

// Feed-sized artwork. All slides share a fixed canvas and no content is cropped.
export function paintRecapSlide(recap,pages,index,t,canvas){
 const rows=pages[index],ctx=canvas.getContext('2d');
 if(!rows||!ctx)return false;
 canvas.width=RECAP_WIDTH;canvas.height=RECAP_HEIGHT;
 ctx.textBaseline='alphabetic';
 function rect(x,y,w,h,r,color,stroke){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
  if(stroke){ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke();}
 }
 function text(s,x,y,size,weight,color){selectFont(ctx,weight,size);ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function print(lines,x,y,step,size,weight,color){lines.forEach((s,i)=>text(s,x,y+i*step,size,weight,color));}
 function line(x1,y1,x2,y2,color,width=2){
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function circle(x,y,r,fill,stroke){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke();
 }
 ctx.fillStyle=t.base;ctx.fillRect(0,0,RECAP_WIDTH,RECAP_HEIGHT);
 const grad=ctx.createLinearGradient(MARGIN,0,RECAP_WIDTH-MARGIN,318);
 grad.addColorStop(0,t['accent-surface']);grad.addColorStop(1,t['secondary-surface']);
 rect(MARGIN,46,964,264,30,grad,t['accent-line']);
 ctx.save();ctx.beginPath();ctx.roundRect(MARGIN,46,964,264,30);ctx.clip();
 ctx.globalAlpha=.16;ctx.lineWidth=2;ctx.strokeStyle=t.lime;
 for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(1000,53,88+i*38,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 rect(84,74,37,36,9,t['primary-fill']);
 text('C',94,100,22,900,t['on-primary']);
 text('COUNTERWEIGHT  /  REHEARSAL RECAP',137,100,21,850,t.lime);
 text('PLANNED FINISH',84,147,19,850,t.blue);
 let size=62,titleLines=wrapped(ctx,recap.finish,908,850,size);
 if(titleLines.length>1)for(const candidate of [49,42,35,29,24,20]){
  size=candidate;titleLines=wrapped(ctx,recap.finish,908,850,size);
  if(titleLines.length<=2)break;
 }
 const titleY=titleLines.length>1?197:211;
 print(titleLines,84,titleY,size+4,size,850,t.ink);
 const finishY=titleY+(titleLines.length-1)*(size+4)+37;
 text(recap.finishPosition,86,finishY,25,700,t.muted);
 const startTag=index===0?'START  ·  '+recap.start:'CONTINUED  ·  STEP '+String(rows[0].index+1).padStart(2,'0');
 text(startTag,MARGIN,343,20,850,t.muted);
 let y=CONTENT_TOP+12;
 const total=rows.reduce((a,b)=>a+b.h,0)+GAP*(rows.length-1);
 // A single exchange should still read like a complete story rather than a
 // tiny card near the top, while busy slides retain more breathing room.
 const extra=rows.length===1?Math.min(76,CONTENT_BOTTOM-y-total-26):0;
 const addedGap=rows.length>1?Math.min(36,Math.max(0,Math.floor((CONTENT_BOTTOM-y-total-34)/(rows.length-1)))):0;
 line(TRACK,y+38,TRACK,y+total+addedGap*(rows.length-1)+Math.max(0,extra)+28,t['accent-line'],4);
 rows.forEach((row,i)=>{
  const final=row.terminal, h=row.h+Math.max(0,extra);
  const edge=final?t['success-line']:t.line;
  const panel=final?t['success-surface']:t.panel;
  circle(TRACK,y+43,23,final?t['success-surface']:t['accent-surface'],final?t['success-line']:t['accent-line']);
  text(String(row.index+1).padStart(2,'0'),TRACK-14,y+51,22,850,final?t['success-ink']:t.lime);
  line(TRACK+24,y+43,CARD,y+43,t['accent-line']);
  rect(CARD,y,CARD_WIDTH,h,23,panel,edge);
  text(row.position,CARD+26,y+52,27,850,t.ink);
  const laneY=y+99,x1=CARD+26,x2=CARD+454;
  line(CARD+427,laneY-16,CARD+427,laneY+row.laneHeight+14,edge);
  text('YOUR MOVE',x1,laneY-9,17,850,t.lime);
  text(row.outcome.toUpperCase(),x2,laneY-9,17,850,final?t['success-ink']:t.blue);
  print(row.move,x1,laneY+30,34,32,800,t.ink);
  print(row.reply,x2,laneY+30,32,28,650,t.ink);
  if(row.aGame)text('★  A-GAME',x1,laneY+26+row.move.length*34,17,850,t.lime);
  if(row.next.length){
   const stripH=29+row.next.length*26,stripY=y+h-stripH-15;
   rect(CARD+20,stripY,CARD_WIDTH-40,stripH,10,t['secondary-surface']);
   print(row.next,CARD+37,stripY+32,26,24,700,t.blue);
  }else if(extra>0){
   rect(CARD+20,y+h-68,CARD_WIDTH-40,48,10,t['success-surface'],t['success-line']);
   text('✓  SUBMISSION FINISH',CARD+37,y+h-36,22,850,t['success-ink']);
  }
  y+=h;
  if(i<rows.length-1){
   line(TRACK-7,y+9,TRACK,y+17,t.lime);line(TRACK,y+17,TRACK+7,y+9,t.lime);
   y+=GAP+addedGap;
  }
 });
 const last=rows.at(-1), tailColor=last.terminal?t['success-ink']:t.blue;
 circle(TRACK,y+28,7,tailColor,tailColor);
 text(last.terminal?'PLANNED FINISH REACHED':'CONTINUES ON THE NEXT SLIDE',CARD,y+37,19,850,tailColor);
 if(rows.length===1&&last.terminal&&y+318<1250){
  const stampY=y+92, sealX=CARD+93, sealY=stampY+85;
  rect(CARD,stampY,CARD_WIDTH,172,32,t['accent-surface'],t['accent-line']);
  circle(sealX,sealY,51,t['success-surface'],t['success-line']);
  line(sealX-18,sealY+1,sealX-6,sealY+14,t['success-ink'],5);
  line(sealX-6,sealY+14,sealX+19,sealY-14,t['success-ink'],5);
  text('END OF REHEARSAL',CARD+174,stampY+78,26,850,t.lime);
  text('The sequence stops at the planned tap.',CARD+174,stampY+114,25,650,t.muted);
 }
 line(MARGIN,1256,RECAP_WIDTH-MARGIN,1256,t.line);
 text('NO-GI PLAYBOOK  ·  NOT A MATCH RESULT',MARGIN,1300,18,800,t.muted);
 text(`SLIDE ${String(index+1).padStart(2,'0')} / ${String(pages.length).padStart(2,'0')}`,868,1300,18,850,t.lime);
 return true;
}
export function slideBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image could not be exported')),'image/png'));
}
