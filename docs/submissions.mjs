import {legFinishes} from './leg-flows.mjs';
import {parseSubmissionVideo} from './submission-videos.mjs';
import {positionFor} from './positions.mjs';
// No-gi sport outcome labels, not instructions or a competition legality guide.
// Positional examples: https://submeta.io/@lachlangiles/courses/foundations-v-controls-submissions
// Guard families: https://submeta.io/@lachlangiles/courses/foundations-vi-expanding-your-game
// Front headlock: https://submeta.io/@lachlangiles/courses/front-headlock
const names={
 outsideHeel:'Outside heel hook',insideHeel:'Inside heel hook',kneebar:'Kneebar',toeHold:'Toe hold',
 bananaSplit:'Banana Split',electricChair:'Electric Chair',gogoplata:'Gogoplata',twister:'Twister',
 americana:'Americana',armbar:'Armbar',armTriangle:'Arm triangle',darce:'D’Arce choke',
 guillotine:'Guillotine',kimura:'Kimura',legAmericana:'Leg Americana',northSouth:'North–south choke',
 omoplata:'Omoplata',rearNaked:'Rear-naked choke',straightAnkle:'Straight ankle lock',triangle:'Triangle choke',
};
const byPosition={
 ...legFinishes,
 'lockdown-bottom':['electricChair','kimura'],
 'rubber-bottom':['gogoplata','omoplata','triangle'],
 'truck-top':['twister','bananaSplit'],
 'closed-bottom':['triangle','armbar','kimura','omoplata'],
 'open-bottom':['triangle','armbar'],
 'butterfly-bottom':['guillotine','kimura'],
 bottom:['kimura'],
 'shield-bottom':['kimura'],
 'x-bottom':['straightAnkle'],
 side:['americana','kimura','armTriangle','armbar'],
 'scarf-top':['legAmericana','americana','kimura'],
 'north-top':['northSouth','kimura'],
 'knee-top':['armbar','kimura'],
 'mount-top':['armTriangle','armbar','americana'],
 'back-top':['rearNaked','armbar'],
 'turtle-top':['darce'],
 'front-top':['guillotine','darce'],
 'ashi-bottom':['straightAnkle'],
};
const customId=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const cleanSubmissionName=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,80):'';
const labelKey=value=>cleanSubmissionName(value).toLowerCase();
const builtIns=from=>Object.hasOwn(byPosition,from)?byPosition[from].map(key=>({id:'submission:'+key,label:names[key]})):[];
export function sanitizeCustomSubmissions(value){
 if(!Array.isArray(value))return [];
 const entries=[], ids=new Set(), keys=new Set();
 for(const raw of value.slice(0,250)){
  const id=raw?.id, position=raw?.position, label=cleanSubmissionName(raw?.label);
  if(typeof id!=='string'||!customId.test(id)||ids.has(id)||!positionFor(position)||!label)continue;
  const key=position+':'+labelKey(label);
  if(keys.has(key)||builtIns(position).some(x=>labelKey(x.label)===labelKey(label)))continue;
  const video=parseSubmissionVideo(raw?.videoUrl);
  entries.push(video?{id,position,label,videoUrl:video.url}:{id,position,label});ids.add(id);keys.add(key);
  if(entries.length===100)break;
 }
 return entries;
}
function availableSubmissions(from,custom){
 return [...custom.filter(x=>x.position===from).map(({id,label})=>({id:'custom-submission:'+id,label,custom:true})),...builtIns(from)];
}
export function sanitizeSubmissionAGame(value,custom=[]){
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const flags={};
 for(const [position,ids] of Object.entries(value)){
  if(!positionFor(position)||!Array.isArray(ids))continue;
  const allowed=new Set(availableSubmissions(position,custom).map(x=>x.id));
  const valid=[...new Set(ids.filter(x=>allowed.has(x)))];
  if(valid.length)flags[position]=valid;
 }
 return flags;
}
export function submissionOptions(from,custom=[],favorites={}){
 const picked=new Set(Array.isArray(favorites[from])?favorites[from]:[]);
 return availableSubmissions(from,custom).map(option=>picked.has(option.id)?{...option,aGame:true}:option)
  .sort((a,b)=>Number(!!b.aGame)-Number(!!a.aGame));
}
export function archivedCustomFinish(step){
 const id=step?.responseId, label=cleanSubmissionName(step?.label);
 // These are saved name snapshots, so removing or renaming a library entry
 // never invalidates a plan that already reached a finish.
 return typeof id==='string'&&id.startsWith('custom-submission:')&&customId.test(id.slice(18))&&
  positionFor(step.from)&&label&&step.intent==='offense'?
  {id,label:'Opponent taps',to:step.from,terminal:true}:null;
}
