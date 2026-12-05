export const heightFeet=Array.from({length:8},(_,i)=>String(i+1));
export const heightInches=Array.from({length:12},(_,i)=>String(i));
export function heightParts(value){
 if(typeof value!=='string')return {feet:'',inches:''};
 const s=value.trim().toLowerCase().replace(/[′‘’]/g,"'").replace(/[″“”]/g,'"');
 const valid=(feet,inches)=>({feet:heightFeet.includes(String(Number(feet)))&&feet?String(Number(feet)):'',
  inches:heightInches.includes(String(Number(inches)))&&inches!==undefined&&inches!==''?String(Number(inches)):''});
 const imperial=s.match(/^(\d+)\s*(?:feet|foot|ft\.?|')\s*(?:(\d+)\s*(?:inches|inch|in\.?|")?)?$/);
 if(imperial)return valid(imperial[1],imperial[2]);
 const shorthand=s.match(/^(\d+)\s*[-–]\s*(\d+)$/);
 if(shorthand)return valid(shorthand[1],shorthand[2]);
 const inches=s.match(/^(\d+)\s*(?:inches|inch|in\.?|")$/);
 const cm=s.match(/^(\d+(?:\.\d+)?)\s*(?:cm|centimet(?:er|re)s?)$/);
 if(inches&&Number(inches[1])<12)return valid('',inches[1]);
 const total=cm?Math.round(Number(cm[1])/2.54):inches?Number(inches[1]):0;
 if(total>=12&&total<108)return valid(String(Math.floor(total/12)),String(total%12));
 return {feet:'',inches:''};
}
export function heightText({feet,inches}){
 return [heightFeet.includes(feet)?feet+' ft':'',heightInches.includes(inches)?inches+' in':''].filter(Boolean).join(' ');
}
