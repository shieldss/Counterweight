// Legacy storage stays readable for upgrades. New views, setup and rounds never overwrite it.
export const LEGACY_KEY='counterweight-v1';
export const SETUP_KEY='counterweight-setup-v1';
export const VIEW_KEY='counterweight-view-v1';
export const ROUND_PREFIX='counterweight-rounds-v1:';

export function readSetup(storage,key){
 const data=JSON.parse(storage.getItem(key)||'null');
 return data && typeof data==='object' && !Array.isArray(data)?data:{};
}
export function writeSetup(storage,patch){
 storage.setItem(SETUP_KEY,JSON.stringify({...readSetup(storage,SETUP_KEY),...patch}));
}
const legacyRecords=data=>Array.isArray(data?.entries)?data.entries:[];
function readBatches(storage){
 const records=[];
 let damaged=false;
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(ROUND_PREFIX))continue;
  try {
   const batch=JSON.parse(storage.getItem(key));
   if(Array.isArray(batch)){for(const record of batch)records.push(record);}
   else if(batch!==null)damaged=true;
  } catch { damaged=true; }
 }
 return {records,damaged};
}
function unique(records){
 const indexed=new Map();
 for(const r of records)if(r&&typeof r.id==='string'&&Number.isFinite(Date.parse(r.at))&&!indexed.has(r.id))indexed.set(r.id,r);
 return [...indexed.values()];
}
export function readRounds(storage){
 const {records,damaged}=readBatches(storage);
 let legacy=[], unreadable=damaged;
 try { legacy=legacyRecords(readSetup(storage,LEGACY_KEY)); } catch { unreadable=true; }
 return {entries:unique([...records,...legacy]).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)),unreadable};
}
// A backup reflects saved data, never the potentially stale UI of this tab.
export function backupSnapshot(storage,defaults,version,view,catalog){
 const setup=readSetup(storage,SETUP_KEY), legacy=readSetup(storage,LEGACY_KEY);
 const profile={};
 for(const key of Object.keys(defaults)){
  if(key==='view'||key==='entries')continue;
  profile[key]=Object.hasOwn(setup,key)?setup[key]:Object.hasOwn(legacy,key)?legacy[key]:defaults[key];
 }
 const {entries,unreadable}=readRounds(storage);
 return {backup:{format:'counterweight',version,...profile,view,entries,...(catalog?{catalog}:{})},unreadable};
}
export function appendRounds(storage,records,makeId=()=>crypto.randomUUID()){
 if(records.length)storage.setItem(ROUND_PREFIX+makeId(),JSON.stringify(records));
}
export function archiveLegacyRounds(storage, data, makeId){
 const existing=new Set(readBatches(storage).records.map(x=>x?.id));
 const entries=unique(legacyRecords(data)).filter(x=>!existing.has(x.id));
 appendRounds(storage,entries,makeId);
}
