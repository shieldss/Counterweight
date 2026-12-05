// Only use these aliases when the move starts from standing neutral.
export function isRussianTie(label){
 if(typeof label!=='string')return false;
 const key=label.trim().toLowerCase().replace(/[–—‑-]/g,' ').replace(/\s+/g,' ');
 return ['russian tie','russian arm tie','russian tie (two on one)','russian tie (2 on 1)',
  'russian two on one','russian 2 on 1','two on one russian tie','2 on 1 russian tie','two on one','2 on 1'].includes(key);
}
export const correctMoveIntent=(from,label,intent)=>from==='standing'&&isRussianTie(label)?'offense':intent;
