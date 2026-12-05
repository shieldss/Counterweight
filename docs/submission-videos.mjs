// Video IDs are keyed to the canonical submission, not to a position or its display name.
// Sources are original YouTube uploads from coaches, academies and event publishers.
const youtubeIds=Object.freeze({
 outsideHeel:'omeI3BqWK8s',
 insideHeel:'w-W0ug7Edag',
 kneebar:'4gTwzDHiLzw',
 toeHold:'9gpbXK393jY',
 bananaSplit:'ZFRZ9B2GubI',
 electricChair:'8Pegu58bFyM',
 gogoplata:'Imzhd85Fgew',
 twister:'stPC21p7Qp0',
 americana:'cVg78crQNRA',
 armbar:'lo59fcutHSM',
 armTriangle:'203yxArxCq4',
 darce:'d7k0xMjLa4c',
 guillotine:'o6D68LWAVlU',
 kimura:'jcnc7jlrZkA',
 legAmericana:'rzFRpreQsxg',
 northSouth:'ExRy6o0fbAM',
 omoplata:'ngPBF9sSkUU',
 rearNaked:'e_DbVxOY_Vk',
 straightAnkle:'1UShYzZtG_8',
 triangle:'JCSgIE_EkWw',
});
const videoId=/^[\w-]{11}$/;
const yt=id=>({url:'https://www.youtube.com/watch?v='+id,platform:'YouTube'});

export function parseSubmissionVideo(value){
 if(typeof value!=='string'||value.length>500)return null;
 let u;
 try{u=new URL(value.trim());}catch{return null;}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname)){
  const short=u.hostname==='youtu.be';
  const id=short?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/shorts\/([\w-]{11})\/?$/)?.[1];
  return id&&videoId.test(id)?yt(id):null;
 }
 if(['instagram.com','www.instagram.com'].includes(u.hostname)){
  const item=u.pathname.match(/^\/(reel|p)\/([\w-]{1,40})\/?$/);
  if(item)return {url:'https://www.instagram.com/'+item[1]+'/'+item[2]+'/',platform:'Instagram'};
 }
 return null;
}

export function submissionVideo(responseId,custom=[]){
 if(typeof responseId!=='string')return null;
 if(responseId.startsWith('submission:')){
  const key=responseId.slice('submission:'.length);
  return Object.hasOwn(youtubeIds,key)?yt(youtubeIds[key]):null;
 }
 if(responseId.startsWith('custom-submission:')){
  const item=custom.find(x=>x.id===responseId.slice('custom-submission:'.length));
  return parseSubmissionVideo(item?.videoUrl);
 }
 return null;
}
