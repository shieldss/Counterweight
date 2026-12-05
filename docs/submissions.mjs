// No-gi sport outcome labels, not instructions or a competition legality guide.
// Positional examples: https://submeta.io/@lachlangiles/courses/foundations-v-controls-submissions
// Guard families: https://submeta.io/@lachlangiles/courses/foundations-vi-expanding-your-game
// Front headlock: https://submeta.io/@lachlangiles/courses/front-headlock
const names={
 bananaSplit:'Banana Split',electricChair:'Electric Chair',gogoplata:'Gogoplata',twister:'Twister',
 americana:'Americana',armbar:'Armbar',armTriangle:'Arm triangle',darce:'D’Arce choke',
 guillotine:'Guillotine',kimura:'Kimura',legAmericana:'Leg Americana',northSouth:'North–south choke',
 omoplata:'Omoplata',rearNaked:'Rear-naked choke',straightAnkle:'Straight ankle lock',triangle:'Triangle choke',
};
const byPosition={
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
export function submissionOptions(from){
 return Object.hasOwn(byPosition,from)?byPosition[from].map(key=>({id:'submission:'+key,label:names[key]})):[];
}
