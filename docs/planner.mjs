import {legPositions,legPlaybooks,legMove} from './leg-flows.mjs';
import {isRussianTie,correctMoveIntent} from './russian-tie.mjs';
import {prioritizeCounters} from './build-counters.mjs';
import {positionCatalog} from './position-catalog.mjs';
import {archivedCustomFinish,submissionOptions} from './submissions.mjs';
import {successChoices} from './success-transitions.mjs';
import {researchedCounters,resolveCounter,normalizeMove} from './counters.mjs';
import {positionFor,positionLabel} from './positions.mjs';

// Offense, defense, then possible opponent reactions in the order of each
// position's verified transitions. These are scenarios to rehearse, not odds.
const tactics={
 'russian-tie':['Single-leg takedown from Russian tie','Recover standing stance',['They retain open guard when the takedown settles','They trap one leg as you come on top','They turtle and you stay on top','They disengage and you return to neutral']],
 'lockdown-bottom':['Come on top from Lockdown','Release to regular half guard',['They lose their base and you come up in open guard','They lose their leg line and you settle side control','They clear the Lockdown but you retain half guard']],
 'rubber-bottom':['Establish Mission Control','Reset to a familiar guard',['They posture and you return to closed guard','They open the guard and you recover your leg line','They clear your legs and settle side control']],
 'truck-top':['Advance to the back','Reset without forcing control',['They turn and you follow to back control','They turn into you and you settle side control','They recover open guard']],
 standing:['Angle to a takedown entry','Reset your stance and distance',['They stay connected and play open guard','They follow you to seated guard','They sit to guard first','They let you establish the Russian tie']],
 seated:['Connect into half guard','Recover your inside position',['They come close enough to establish hooks','They step in and leave a leg available','They drive forward and make you play supine']],
 'closed-bottom':['Create an angle for a sweep','Recover an active guard',['They post and you come on top','They stand and open your guard','They retreat and give you space to sit up']],
 'closed-top':['Open the guard with balance','Rebuild posture and base',['They open their legs and keep open guard','They catch one leg on the way past','They off-balance you and come on top']],
 'open-bottom':['Establish inside hooks','Recover your knee line',['They back away and you sit up','They approach and you establish hooks','They beat both knees and settle past your legs']],
 'open-top':['Pass around the legs','Stabilize before committing',['They recover around one leg','They lose their leg line and you settle the pass','They sit up and secure inside hooks']],
 'butterfly-bottom':['Hook sweep','Return to an active seated guard',['They load the hook and you come up','They move their hips back','They trap one leg but leave a hook available']],
 'butterfly-top':['Clear the hooks and pass','Widen your base and reset',['They lose the hooks but keep open guard','They keep one hook and catch a leg','They lose the leg line and you settle the pass']],
 bottom:['Find a sweep from half guard','Recover knee shield',['They leave enough space for a shield','They shift and leave room for an inside hook','They clear your legs and settle side control']],
 top:['Weave pass','Rebuild your base in top half',['They lose the trapped leg and concede the pass','They bring a knee shield back in','They sit up and reverse the position']],
 'shield-bottom':['Sit up to attack the balance','Keep the shield and recover space',['They ease off and you recover both legs','They collapse your shield','They shift and leave room for a hook']],
 'shield-top':['Change angle around the shield','Reset your base outside the shield',['They lose the shield but still hold half guard','They recover both knees inside','They lose both legs and you stabilize the pass']],
 'half-butterfly-bottom':['Hook sweep','Recover regular half guard',['They load the hook and you come up','They give you room for both hooks','They clear the hook but your half guard stays']],
 'half-butterfly-top':['Clear the inside hook','Keep your base against the sweep',['They lose the hook but keep half guard','They load the hook and sweep you','They lose both legs and you stabilize the pass']],
 'x-bottom':['Off-balance into a sweep','Recover open guard',['They lose their base and you come on top','They clear your hook','They disengage to standing']],
 'x-top':['Free your hooks and look to pass','Regain base and disengage',['They lose the hooks but keep open guard','They off-balance you and come on top','They disengage to standing']],
 side:['Advance toward mount','Stay connected against frames',['They frame and you circle to north–south','They leave room for mount','They put a knee back inside','They leave space for scarf hold']],
 'side-bottom':['Recover a knee or turn to base','Protect your arms and build space',['They give you room to recover one knee','They give you room to recover both legs','They follow as you turn to turtle','They circle around your head']],
 'scarf-top':['Transition to another pin','Rebalance and retain scarf hold',['They turn in and you settle side control','They leave space to circle to north–south','They reverse you']],
 'scarf-bottom':['Work back toward guard','Create space without forcing the escape',['They leave room to recover a leg','They lose their base and you come on top','They switch back to side control']],
 'north-top':['Change sides under control','Maintain the pin',['They turn and you regain side control','They get to their knees','They recover their legs inside']],
 'north-bottom':['Recover guard or return to knees','Protect your arms while they circle',['They leave enough room to recover guard','They follow as you turn to your knees','They return to side control']],
 'knee-top':['Transition to mount','Keep base and return to a pin',['They leave room for mount','They bridge and you return to side control','They recover both legs']],
 'knee-bottom':['Recover an inside leg','Make space and stay balanced',['They leave room to recover both legs','They return to side control','They advance to mount']],
 'mount-top':['Follow a turn to back control','Retain mount against a bridge',['They turn and expose the back','They recover a leg','They bridge and reverse into your guard']],
 'mount-bottom':['Recover half guard or reverse','Protect your arms and rebuild frames',['They leave room for you to trap a leg','They lose their base and you come on top','They follow your turn to back control']],
 'back-top':['Follow a turn into mount','Retain back control',['They turn and you land in mount','They turn toward turtle','They clear control and both stand']],
 'back-bottom':['Turn in and recover a guard','Defensive hand fighting',['They lose the connection and you recover half guard','They follow your turn into mount','They lose control and both stand']],
 'turtle-top':['Follow to back control','Stay balanced as they move',['They expose the back','They sit back to guard','They stand and disengage']],
 'turtle-bottom':['Sit back to guard or stand','Defend the back first',['They leave space for you to sit back to guard','They disengage as you stand','They establish back control']],
 'front-top':['Circle to stable top control','Release and reset',['They stay on their knees and you gain top position','They sit back to guard','They regain posture and both stand']],
 'front-bottom':['Recover posture or guard','Protect yourself and reset',['They leave space for seated guard','They circle behind','They release and both stand']],
 'ashi-top':['Clear before looking to pass','Balance and disengage',['They release the entanglement but keep guard','They sweep and come on top','They disengage and both stand']],
 'ashi-bottom':['Sweep or recover guard','Release to a safer position',['They lose balance and you come on top','They clear the entanglement and you retain guard','They disengage and both stand']],
};

for(const p of legPositions){
 const moves=legPlaybooks[p.id].moves;
 tactics[p.id]=[moves[0].label,moves[3].label,p.routes.map(([,to])=>'They allow the exchange to settle at '+positionLabel(to)+'.')];
}

export const intentions=['offense','defense'];
export const MAX_EXCHANGES=30;
export const cleanMove=value=>typeof value==='string'?value.trim().slice(0,80):'';
export function positionMoves(id){
 const t=tactics[id];
 return t?{offense:t[0],defense:t[1]}:null;
}
export function defenseReferences(id){
 const base=positionMoves(id);
 if(!base)return [];
 const seen=new Set();
 return intentions.flatMap(intent=>[{
  group:(intent==='offense'?'Offense':'Defense')+' · Starter',
  labels:[base[intent]],
 },...(positionCatalog[id]?.[intent]??[]).map(([group,labels])=>({group:(intent==='offense'?'Offense':'Defense')+' · '+group,labels}))]
 ).map(({group,labels})=>({group,labels:labels.filter(label=>{
  const key=normalizeMove(label);
  if(seen.has(key)||!researchedCounters(id,label).length)return false;
  seen.add(key);return true;
 })})).filter(x=>x.labels.length);
}
export function defenseReference(id,value){
 const key=normalizeMove(cleanMove(value));
 if(!key)return '';
 if(id==='standing'&&isRussianTie(key))return 'Russian tie (two-on-one)';
 return defenseReferences(id).flatMap(x=>x.labels).find(label=>normalizeMove(label)===key)??'';
}
export function sanitizeFavorites(value){
 const result={};
 for(const id of Object.keys(tactics)){
  let offense=cleanMove(value?.[id]?.offense), defense=cleanMove(value?.[id]?.defense);
  if(id==='standing'&&isRussianTie(defense)&&(!offense||isRussianTie(offense))){
   offense=offense||defense;defense='';
  }
  const seen=new Set();
  const stars=(Array.isArray(value?.[id]?.stars)?value[id].stars:[]).flatMap(move=>{
   const label=cleanMove(move?.label);
   if(!label||!intentions.includes(move.intent))return [];
   const intent=correctMoveIntent(id,label,move.intent),key=intent+':'+normalizeMove(label);
   if(seen.has(key))return [];
   seen.add(key);return [{intent,label}];
  });
  if(!offense&&!defense&&!stars.length)continue;
  result[id]={offense,defense,...(stars.length?{stars}:{})};
  for(const intent of intentions){
   const label=result[id][intent], key=intent+'Reference';
   if(label&&!researchedCounters(id,label).length){
    const reference=defenseReference(id,value?.[id]?.[key]);
    if(reference)result[id][key]=reference;
   }
  }
 }
 return result;
}
function sameFavorite(from,move,label,intent){
 const key=normalizeMove(cleanMove(move?.label)), other=normalizeMove(cleanMove(label));
 return !!key&&!!other&&correctMoveIntent(from,label,intent)===move.intent&&
  (key===other||from==='standing'&&isRussianTie(key)&&isRussianTie(other));
}
export function isSavedAGameMove(from,move,favorites){
 const set=favorites?.[from];
 return !!set&&!!positionFor(from)&&intentions.includes(move?.intent)&&
  (intentions.some(slot=>sameFavorite(from,move,set[slot],slot))||
   (set.stars??[]).some(star=>sameFavorite(from,move,star.label,star.intent)));
}
export function toggleMoveFavorite(favorites,from,move){
 const next=sanitizeFavorites(favorites),label=cleanMove(move?.label);
 if(!positionFor(from)||!label||!intentions.includes(move?.intent))return next;
 const intent=correctMoveIntent(from,label,move.intent), choice={label,intent};
 const set=next[from]??={offense:'',defense:''},stars=set.stars??[];
 if(isSavedAGameMove(from,choice,next)){
  for(const slot of intentions)if(sameFavorite(from,choice,set[slot],slot)){
   delete set[slot];delete set[slot+'Reference'];
  }
  set.stars=stars.filter(star=>!sameFavorite(from,choice,star.label,star.intent));
 }else set.stars=[...stars,choice];
 return sanitizeFavorites(next);
}
export function moveOptions(id, favorites){
 const base=positionMoves(id);
 if(!base)return [];
 const picks=intentions.flatMap(slot=>{
  const label=cleanMove(favorites?.[id]?.[slot]);
  if(!label)return [];
  const intent=correctMoveIntent(id,label,slot),reference=defenseReference(id,favorites?.[id]?.[slot+'Reference']);
  return [{key:slot+'-favorite',intent,label,favorite:true,...(reference?{reference}:{})}];
 });
 for(const star of favorites?.[id]?.stars??[]){
  if(picks.some(x=>sameFavorite(id,star,x.label,x.intent)))continue;
  picks.push({...star,key:'star-'+star.intent+':'+encodeURIComponent(normalizeMove(star.label)),favorite:true});
 }
 return intentions.flatMap(intent=>{
  const saved=picks.filter(x=>x.intent===intent),standard=base[intent];
  return [...saved,...(saved.some(x=>normalizeMove(x.label)===normalizeMove(standard))?[]:[{key:intent,intent,label:standard,favorite:false}])];
 });
}
export function reactionOptions(id,intent,cues=[]){
 const pos=positionFor(id), t=tactics[id];
 if(!pos||!t||!intentions.includes(intent))return [];
 const rows=pos.routes.map(([,to],i)=>({index:i,to,label:t[2][i]}));
 // On defense, rehearse a response to resistance first. A live observed cue
 // gets the first slot, but nothing chooses it on the user's behalf.
 let first=intent==='defense'?1:0;
 if(id==='side'&&cues.includes('frames'))first=0;
 if(id==='bottom'&&cues.includes('post'))first=1;
 return [...rows.slice(first,first+1),...rows.filter(x=>x.index!==first)];
}
export function responseChoices(from,move,cues=[],opponent=null){
 const name=cleanMove(move.sourceLabel)||move.label;
 const own=researchedCounters(from,name);
 const reference=!own.length?defenseReference(from,move.reference):'';
 const counters=prioritizeCounters(reference?researchedCounters(from,reference):own,opponent);
 const outcomes=(legMove(from,name)||from==='standing'&&isRussianTie(name)?[]:reactionOptions(from,move.intent,cues)).map(r=>({...r,id:`position:${r.index}`}));
 return {successes:successChoices(from,name),counters,outcomes,reference};
}
export function savedResponse(step){
 if(step?.responseId?.startsWith?.('custom-submission:'))return archivedCustomFinish(step);
 if(step?.responseId?.startsWith?.('submission:')){
  const submission=submissionOptions(step.from).find(x=>x.id===step.responseId);
  return submission&&step.intent==='offense'&&cleanMove(step.label)===submission.label?{id:submission.id,label:'Opponent taps',to:step.from,terminal:true}:null;
 }
 if(step?.responseId?.startsWith?.('success:')){
  if(step.from==='standing'&&isRussianTie(step.label)&&step.responseId==='success:standing'){
   return {id:step.responseId,label:'Previous standing result (before Russian tie became its own position).',to:'standing'};
  }
  if(step.responseId==='success:bottom'&&['bottom','seated'].includes(step.from)&&cleanMove(step.label).toLowerCase()==='lockdown'){
   return {id:step.responseId,label:'You established the half-guard connection.',to:'bottom'};
  }
  return successChoices(step.from,cleanMove(step.sourceLabel)||step.label).find(r=>r.id===step.responseId);
 }
 if(step?.responseId?.startsWith?.('success-followup:')){
  const to=step.responseId.slice('success-followup:'.length);
  return positionFor(to)?{label:(to===step.from?'You continue in ':'You reach ')+positionLabel(to)+'.',to}:null;
 }
 if(step?.responseId?.startsWith?.('success-manual:')){
  const to=step.responseId.slice('success-manual:'.length);
  return positionFor(to)?{label:'Successful landing selected by you',to}:null;
 }
 if(step?.responseId==='position:stay'&&positionFor(step.from))return {label:'The move is checked and the position stays the same.',to:step.from};
 if(step?.responseId?.startsWith?.('counter:'))return resolveCounter(step.from,step.responseId);
 const outcome=typeof step?.responseId==='string'?step.responseId.match(/^position:(\d)$/):null;
 if(step?.responseId!==undefined&&!outcome)return null;
 const index=outcome?Number(outcome[1]):step?.reaction;
 return reactionOptions(step?.from,step?.intent).find(r=>r.index===index);
}
export function sanitizeExchanges(start,value){
 if(!positionFor(start)||!Array.isArray(value))return [];
 let from=start;
 const result=[];
 for(const step of value.slice(0,MAX_EXCHANGES)){
  const label=cleanMove(step?.label);
  if(step?.from!==from||!label||!intentions.includes(step.intent))break;
  const response=savedResponse(step);
  if(!response||!positionFor(response.to))break;
  const intent=correctMoveIntent(from,label,step.intent);
  const entry=typeof step.responseId==='string'?{from,label,intent,responseId:step.responseId}:{from,label,intent,reaction:response.index};
  if(step.responseId?.startsWith('success:')&&cleanMove(step.sourceLabel))entry.sourceLabel=cleanMove(step.sourceLabel);
  if(typeof step.aGame==='boolean')entry.aGame=step.aGame;
  result.push(entry);
  if(response.terminal)break;
  from=response.to;
 }
 return result;
}
export const timelineFinish=steps=>savedResponse(steps.at(-1))?.terminal?steps.at(-1):null;
export function currentPosition(start,steps){
 const last=steps.at(-1);
 return last?savedResponse(last)?.to??start:start;
}
export function sanitizeTimelines(raw){
 const timelines={};
 for(const id of Object.keys(tactics)){
  const steps=sanitizeExchanges(id,raw?.[id]);
  if(steps.length)timelines[id]=steps;
 }
 return timelines;
}
