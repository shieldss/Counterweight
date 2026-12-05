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
const isCounter=row=>row.outcome==='Opponent counter';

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
  const x=columns===1?(count===1?102:reversed?204:52):columns===2?62+col*500:54+col*334;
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
  if(lines.length<=3&&y+gap*(lines.length-1)<=hero-29)return {lines,size,gap,y};
 }
 return {lines:[String(finish)],size:10,gap:12,y:121};
}

export function paintRecapPoster(recap,plan,canvas,art){
 const ctx=canvas.getContext('2d');
 if(!ctx||!plan)return false;
 canvas.width=W;canvas.height=H;
 const mint='#a5f5cd', white='#f4f5e9', dim='#adbed0', orange='#ffad75', blue='#9dc6ff';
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
 function arrow(points,color){
  pline(points,'#0b1321',10);pline(points,color,3);
  const [x,y]=points.at(-1),[a,b]=points.at(-2),theta=Math.atan2(y-b,x-a);
  pline([[x-9*Math.cos(theta-.55),y-9*Math.sin(theta-.55)],[x,y],[x-9*Math.cos(theta+.55),y-9*Math.sin(theta+.55)]],color,3);
 }
 function cut(x,y,w,h,color,edge){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w-16,y);ctx.lineTo(x+w,y+16);
  ctx.lineTo(x+w,y+h);ctx.lineTo(x+13,y+h);ctx.lineTo(x,y+h-13);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.stroke();}
 }
 rect(0,0,W,H,'#091321');
 const artW=hero>=365?865:786, artX=W-artW;
 if(art?.naturalWidth){
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,hero);ctx.clip();
  const scaledH=art.naturalHeight*artW/art.naturalWidth;
  ctx.drawImage(art,artX,Math.max(-18,Math.min(0,(hero-scaledH)*.24)),artW,scaledH);
  ctx.restore();
 }
 const fade=ctx.createLinearGradient(0,0,790,0);
 fade.addColorStop(0,'#091321'); fade.addColorStop(.24,'#091321');fade.addColorStop(.6,'#091321c4');fade.addColorStop(1,'#09132100');
 rect(0,0,W,hero,fade);
 const shade=ctx.createLinearGradient(0,hero*.62,0,hero);
 shade.addColorStop(0,'#09132100');shade.addColorStop(1,'#091321');
 rect(0,hero*.62,W,hero*.38,shade);
 for(let i=0;i<5;i++)pline([[58+i*17,hero-23],[68+i*17,hero-38]],i<3?mint:'#365666',2);
 rect(57,39,6,26,mint);
 text('COUNTERWEIGHT   /   NO-GI PLAYBOOK',78,59,20,800,mint);
 const heading=recapHeading(ctx,recap.finish,515,hero);
 ctx.save();ctx.translate(58,0);ctx.transform(1,0,-.085,1,0,0);
 text('Path to',21,119,hero>=365?57:49,950,mint);
 heading.lines.forEach((line,i)=>{
  const y=heading.y+heading.gap*i;
  text(line,y*.085,y,heading.size,950,white,515);
 });
 ctx.restore();
 pline([[56,hero+9],[252,hero+9],[269,hero-8],[1024,hero-8]],'#365666',2);
 rect(56,hero+25,106,34,'#254c48');
 text('START',72,hero+49,18,900,mint);
 fit(recap.start,177,hero+50,620,26,17,800,white);
 text(pad(count)+' '+(count===1?'EXCHANGE':'EXCHANGES'),846,hero+49,17,850,dim,178);
 const last=cells.at(-1);
 cells.slice(1).forEach((b,i)=>{
  const a=cells[i],color=isCounter(a)?orange:mint;
  const d=b.y-a.y;
  if(d===0){
   const right=b.x>a.x, ay=a.y+a.h/2;
   arrow([[right?a.x+a.w:a.x,ay],[right?b.x:b.x+b.w,ay]],color);
  }else{
   const ax=columns===1?a.x+a.w*.64:a.x+a.w/2,bx=columns===1?b.x+b.w*.42:b.x+b.w/2;
   const sy=a.y+a.h, mid=(sy+b.y)/2;
   arrow([[ax,sy],[ax,mid],[bx,mid],[bx,b.y]].filter((p,i,all)=>!i||p[0]!==all[i-1][0]||p[1]!==all[i-1][1]),color);
  }
 });
 const endX=last.x+last.w/2;
 arrow([[endX,last.y+last.h],[endX,1182]],mint);
 cells.forEach(row=>{
  const {x,y,w,h,index}=row;
  const color=row.terminal?mint:isCounter(row)?orange:blue;
  const fill=row.terminal?'#13382f':isCounter(row)?'#312623':index%2?'#142b3e':'#19283b';
  const dense=columns===3, small=h<112;
  cut(x,y,w,h,fill,row.terminal?'#55a88e':isCounter(row)?'#805744':'#345672');
  const inset=dense?10:20,numW=dense?33:48,numH=small?21:30;
  cut(x+inset,y+8,numW,numH,color);
  text(pad(index+1),x+inset+(dense?6:10),y+(small?24:30),dense?15:19,900,'#091321');
  const flag=row.aGame?(dense?'★':'★ A-GAME'):'';
  const tagW=flag?(dense?19:95):0;
  fit(row.position,x+inset+numW+10,y+(small?24:31),w-2*inset-numW-13-tagW,dense?16:23,12,750,dim);
  if(flag)text(flag,x+w-inset-tagW,y+(small?24:30),dense?15:16,850,mint);
  const reply=row.outcome==='Outcome'&&row.same?'Position unchanged':row.outcome==='Move successful'&&row.next?row.next:row.response;
  const label=row.terminal?'SUBMISSION':isCounter(row)?'COUNTER':row.outcome==='Move successful'?'SUCCESS':row.same?'HOLDS':'OUTCOME';
  if(columns===1&&h>=145){
   const lane=(w-3*inset-26)/2;
   const yLabel=y+(count===1?133:Math.min(79,h*.46));
   const x2=x+w/2+15;
   pline([[x+w/2,yLabel-19],[x+w/2,y+h-21]],'#4b6575',1.5);
   text('YOUR MOVE',x+inset,yLabel,17,850,mint);
   text(label,x2,yLabel,17,850,color);
   fit(row.move,x+inset,yLabel+(count===1?80:36),lane,count===1?46:32,16,900,white);
   fit(reply,x2,yLabel+(count===1?80:36),lane,count===1?40:28,16,700,white);
   if(count===1){
    pline([[x+inset,y+h-82],[x+w-inset,y+h-82]],'#4b6575',1.5);
    text('END OF THE REHEARSAL ROUTE',x+inset,y+h-39,20,800,mint);
   }
  }else{
   const moveY=y+(small?Math.min(52,h-24):Math.min(80,h*.59));
   const replyY=y+h-(small?10:15);
   fit(row.move,x+inset,moveY,w-2*inset,small?17:dense?20:30,dense?13:16,900,white);
   const prefix=label+' ›';
   text(prefix,x+inset,replyY,dense?11:15,900,color);
   const offset=ctx.measureText(prefix).width+8;
   fit(reply,x+inset+offset,replyY,w-2*inset-offset,small?13:dense?15:22,12,700,dim);
  }
 });
 cut(56,1182,968,103,'#153b34','#55a88e');
 const finishMark=last.aGame?'★ A-GAME FINISH':'✓ PLANNED FINISH';
 text(finishMark,76,1213,18,900,mint);
 fit(recap.finish,76,1260,624,46,19,950,white);
 fit(recap.finishPosition,721,1259,282,20,14,800,mint);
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
