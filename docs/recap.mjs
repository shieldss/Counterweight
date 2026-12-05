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

// Draw directly to a local canvas so the complete recap renders offline and
// cannot accidentally capture settings or unrelated content from the page.
export function recapImage(recap,tokens,canvas){
 const ctx=canvas.getContext('2d');
 if(!ctx||!recap?.exchanges.length)return Promise.reject(new Error('Recap is unavailable'));
 const width=960,p=54,body=width-p*2,col=(body-34)/2;
 const family='system-ui, sans-serif';
 const font=(weight,size)=>{ctx.font=`${weight} ${size}px ${family}`;};
 const wrap=(s,max,weight,size)=>{font(weight,size);return linesFor(ctx,s,max);};
 const headline=wrap(recap.finish,body-38,850,68);
 const finishPos=wrap(recap.finishPosition,body-38,650,26);
 const start=wrap(recap.start,body-128,700,26);
 const rows=recap.exchanges.map(x=>{
  const move=wrap(x.move,col-21,780,29), reply=wrap(x.response,col-23,650,27);
  const next=x.next?wrap((x.same?'Stays in  ':'Next  →  ')+x.next,body-150,640,23):[];
  return {...x,move,reply,next,h:128+Math.max(move.length*36+(x.aGame?29:0),reply.length*34)+(next.length?33+26*next.length:5)};
 });
 const heroH=300+headline.length*74+finishPos.length*32+start.length*29;
 const pathY=heroH+80;
 const height=pathY+rows.reduce((n,x)=>n+x.h+20,0)+84, scale=Math.min(1,7800/height);
 canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);ctx.scale(scale,scale);
 ctx.textBaseline='alphabetic';
 function rect(x,y,w,h,r,color,stroke){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
  if(stroke){ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke();}
 }
 function text(s,x,y,size,weight,color){font(weight,size);ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function print(lines,x,y,step,size,weight,color){lines.forEach((s,i)=>text(s,x,y+i*step,size,weight,color));}
 ctx.fillStyle=tokens.base;ctx.fillRect(0,0,width,height);
 const top=ctx.createLinearGradient(p,0,width-p,heroH);
 top.addColorStop(0,tokens['accent-surface']);top.addColorStop(1,tokens['secondary-surface']);
 rect(p,36,body,heroH-36,34,top,tokens['accent-line']);
 ctx.save();ctx.beginPath();ctx.roundRect(p,36,body,heroH-36,34);ctx.clip();
 ctx.globalAlpha=.12;ctx.lineWidth=2;ctx.strokeStyle=tokens.lime;
 for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(width-78,52,75+i*33,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 text('COUNTERWEIGHT  /  NO-GI PLAYBOOK',p+34,91,23,850,tokens.lime);
 text('REHEARSAL RECAP',p+34,152,21,850,tokens.blue);
 print(headline,p+34,230,74,68,850,tokens.ink);
 let headerY=233+(headline.length-1)*74+47;
 print(finishPos,p+34,headerY,32,26,650,tokens.muted);
 headerY+=32*(finishPos.length-1)+60;
 ctx.fillStyle=tokens['accent-line'];ctx.fillRect(p+34,headerY-25,body-68,2);
 text('START',p+34,headerY+15,19,800,tokens.lime);
 print(start,p+34,headerY+50,29,26,700,tokens.ink);
 text(`${rows.length} ${rows.length===1?'EXCHANGE':'EXCHANGES'}`,p,heroH+54,20,850,tokens.muted);
 let y=pathY;
 rows.forEach((row,i)=>{
  const color=row.terminal?tokens['success-surface']:tokens.panel;
  const rule=row.terminal?tokens['success-line']:tokens.line;
  rect(p,y,body,row.h,25,color,rule);
  rect(p+21,y+21,44,39,11,tokens['accent-surface']);
  text(String(i+1).padStart(2,'0'),p+28,y+49,21,850,tokens.lime);
  text(row.position,p+81,y+49,24,750,tokens.ink);
  const laneY=y+97,x1=p+25,x2=p+col+31;
  text('YOUR MOVE',x1,laneY-10,17,850,tokens.lime);
  text(row.outcome.toUpperCase(),x2,laneY-10,17,850,row.terminal?tokens['success-ink']:tokens.blue);
  print(row.move,x1,laneY+29,36,29,780,tokens.ink);
  print(row.reply,x2,laneY+29,34,27,650,tokens.ink);
  if(row.aGame)text('★  A-GAME',x1,laneY+25+row.move.length*36,17,850,tokens.lime);
  if(row.next.length){
   const nextY=y+row.h-26*row.next.length-7;
   ctx.fillStyle=rule;ctx.fillRect(p+25,nextY-22,body-50,1);
   print(row.next,x1,nextY,26,23,640,tokens.muted);
  }
  y+=row.h+20;
 });
 text('COUNTERWEIGHT',p,y+30,20,850,tokens.lime);
 text('Practice plan · Not a match result',p,y+61,20,600,tokens.muted);
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image could not be exported')),'image/png'));
}
