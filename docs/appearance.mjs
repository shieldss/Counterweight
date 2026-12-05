// iOS seed colors follow Apple's HIG system palette (default-light values).
// Material colors are seed suggestions, not a device wallpaper palette.
// https://developer.apple.com/design/human-interface-guidelines/color
// https://developer.android.com/develop/ui/compose/designsystems/material3
// Presets carry the same lane colors in the planner and the exported poster.
export const beltThemes={
 'belt-black':{label:'Black belt',primary:'#d52f43',secondary:'#e2e2e5',strip:'#18181b',tab:'#b91e35',
  light:['#f1eff1','#fffdfd','#e9e4e8','#21191e','#5d5159','#bfb2bb'],
  dark:['#100f12','#19171b','#262228','#f9f5f7','#d4c4ce','#51444d'],
  lanes:['#202126','#691e2f','#284438','#37323a']},
 'belt-brown':{label:'Brown belt',primary:'#935034',secondary:'#b78059',strip:'#763c26',
  light:['#f3e9df','#fffaf4','#ecdfd1','#2d1c15','#625043','#bda38c'],
  dark:['#1e1511','#2b1d16','#3a291e','#fff5e9','#e4c7af','#705644'],
  lanes:['#543225','#70492e','#434b35','#45372e']},
 'belt-blue':{label:'Blue belt',primary:'#285dc0',secondary:'#7199e1',strip:'#235cc1',
  light:['#edf3fc','#fdfdff','#e1eaf8','#14223a','#465b76','#a7b9d3'],
  dark:['#101928','#192638','#22354d','#f4f8ff','#c2d3ed','#435879'],
  lanes:['#173e77','#273861','#184b44','#293f5d']},
 'belt-white':{label:'White belt',primary:'#41444a',secondary:'#747985',strip:'#fbfaf6',
  light:['#f2f1ee','#ffffff','#e9e8e5','#1e2024','#525761','#aeb0b7'],
  dark:['#1a1c20','#26282d','#33363d','#f9f9f8','#d1d4db','#606571'],
  lanes:['#f6f5f1','#dddfe5','#d1e8dc','#d0d3da']},
};
export const themeStyles={
 counterweight:{label:'Counterweight',primary:'#e0f884',secondary:'#bad7f0',source:'material'},
 ios:{label:'iOS',primary:'#0088ff',secondary:'#6155f5',source:'ios'},
 material:{label:'Material You',primary:'#435ea9',secondary:'#625b71',source:'material'},
 glass:{label:'Glass',primary:'#00c3d0',secondary:'#6155f5',source:'ios'},
 ...Object.fromEntries(Object.entries(beltThemes).map(([id,{label,primary,secondary}])=>[id,{label,primary,secondary,source:'material'}])),
};
export const themeModes={system:'System',light:'Light',dark:'Dark'};
export const suggestions={
 ios:{label:'iOS',primary:[['Blue','#0088ff'],['Indigo','#6155f5'],['Teal','#00c3d0'],['Red','#ff383c'],['Orange','#ff8d28']],
  secondary:[['Indigo','#6155f5'],['Teal','#00c3d0'],['Blue','#0088ff'],['Purple','#cb30e0'],['Orange','#ff8d28']]},
 material:{label:'Material You',primary:[['Blue','#435ea9'],['Baseline violet','#6750a4'],['Evergreen','#386a55'],['Terracotta','#994328'],['Slate','#476172']],
  secondary:[['Slate blue','#565e71'],['Muted violet','#625b71'],['Sage','#52635a'],['Rosewood','#775652'],['Warm stone','#6f5b40']]},
};
const hex=value=>typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value)?value.toLowerCase():'';
export function sanitizeAppearance(value){
 return {
  style:typeof value?.style==='string'&&Object.hasOwn(themeStyles,value.style)?value.style:'counterweight',
  mode:typeof value?.mode==='string'&&Object.hasOwn(themeModes,value.mode)?value.mode:'dark',
  primary:hex(value?.primary),secondary:hex(value?.secondary),
 };
}
const rgb=value=>value.slice(1).match(/../g).map(x=>parseInt(x,16));
export function mix(a,b,amount){
 const color=rgb(b);
 return '#'+rgb(a).map((n,i)=>Math.round(n+(color[i]-n)*amount).toString(16).padStart(2,'0')).join('');
}
const luminance=hex=>rgb(hex).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 .reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0);
export function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function contrasting(seed,surfaces,target,dark){
 for(let step=0;step<=40;step++){
  const candidate=mix(seed,dark?'#ffffff':'#000000',step/40);
  if(surfaces.every(bg=>contrast(candidate,bg)>=target))return candidate;
 }
 return dark?'#ffffff':'#000000';
}
export function beltVisuals(value,systemDark=false){
 const settings=sanitizeAppearance(value),belt=beltThemes[settings.style];
 if(!belt)return null;
 const dark=settings.mode==='system'?systemDark:settings.mode==='dark';
 const [base,panel,,ink,muted,line]=belt[dark?'dark':'light'];
 const accent=contrasting(settings.primary||belt.primary,[base,panel],4.7,dark);
 const roles=['move','reaction','finish','position'];
 const lanes=Object.fromEntries(roles.map((role,i)=>{
  const fill=belt.lanes[i], white=contrast(fill,'#ffffff')>=5.5;
  const ink=white?'#ffffff':'#181a20';
  const button=mix(fill,white?'#ffffff':'#151820',.08);
  const soft=contrasting(mix(fill,ink,.83),[fill,button],4.7,white);
  const border=contrasting(mix(fill,ink,.4),[fill,button],3,white);
  return [role,{fill,ink,soft,button,border}];
 }));
 const arrow=contrasting(settings.secondary||belt.secondary,[base,panel],4.5,dark);
 const tab=belt.tab??belt.strip;
 const outlineLanes=contrast(base,lanes.move.fill)<1.7;
 return {label:belt.label,base,panel,ink,muted,line,accent,arrow,lanes,outlineLanes,
  strip:belt.strip,tab,stripeInk:contrast(tab,'#ffffff')>=4.5?'#ffffff':'#16181b',
  star:contrast(lanes.move.fill,'#ffda79')>=3?'#ffda79':'#795000'};
}

function chartTokens(belt){
 const lanes={you:belt.lanes.move,theirs:belt.lanes.reaction,win:belt.lanes.finish,position:belt.lanes.position};
 return Object.fromEntries([
  ['belt-strip',belt.strip],['belt-tab',belt.tab],['belt-star',belt.star],['belt-arrow',belt.arrow],
  ...Object.entries(lanes).flatMap(([name,style])=>[
   ['belt-'+name,style.fill],...['ink','soft','button','border'].map(key=>['belt-'+name+'-'+key,style[key]])
  ])
 ]);
}
export function appearanceTokens(value,systemDark=false){
 const settings=sanitizeAppearance(value), theme=themeStyles[settings.style];
 const dark=settings.mode==='system'?systemDark:settings.mode==='dark';
 const primary=settings.primary||theme.primary, secondary=settings.secondary||theme.secondary;
 const belt=beltThemes[settings.style], visual=beltVisuals(settings,systemDark);
 const neutral=belt?.[dark?'dark':'light']??{
  counterweight:dark?['#151a1a','#202827','#26302e','#f7f7eb','#b7c6bd','#40504a']:['#eef2e9','#ffffff','#e8eee3','#18251e','#46594d','#a9b8ad'],
  ios:dark?['#111114','#1c1c1e','#2c2c2e','#f7f7fb','#b9b9c5','#46464d']:['#f2f2f7','#ffffff','#eaeaf2','#191920','#53535f','#b6b6c5'],
  material:dark?['#14151a','#1e2027','#282b35','#f2eff8','#c1bdd0','#565869']:['#f8f8ff','#f0f1fb','#e4e8f5','#1a1b24','#484957','#afb3c6'],
  glass:dark?['#131824','#20283b','#283449','#f5f8ff','#c4cfe3','#4c5a73']:['#e9effb','#fafcff','#eaedfc','#17233b','#475773','#a7b4ce'],
 }[settings.style];
 const [base0,panel0,raised0,ink,muted,line]=neutral, tonal=settings.style==='material'||settings.style==='glass';
 const base=tonal?mix(base0,primary,dark ? .025 : .03):base0;
 const panel=tonal?mix(panel0,primary,dark ? .045 : .035):panel0;
 const raised=tonal?mix(raised0,secondary,dark ? .075 : .055):raised0;
 const accentSurface=mix(raised,primary,dark ? .085 : .09),otherSurface=mix(raised,secondary,dark ? .085 : .09);
 const successSurface=mix(raised,dark?'#63d695':'#33a767',.10);
 const dangerSurface=mix(raised,dark?'#fb887e':'#bf392f',.10);
 const surfaces=[base,panel,raised,accentSurface,otherSurface,successSurface,dangerSurface];
 const fg=(color,ratio=4.7)=>contrasting(color,surfaces,ratio,dark);
 const fill=primary;
 const onPrimary=contrast(fill,'#ffffff')>contrast(fill,'#000000')?'#ffffff':'#000000';
 return {dark,settings,primary,secondary,tokens:{
  base,panel,raised,ink,muted:fg(muted),line,'lime':fg(primary),'blue':fg(secondary),
  'primary-fill':fill,'on-primary':onPrimary,'accent-surface':accentSurface,'secondary-surface':otherSurface,
  dull:accentSurface,'warm':fg(dark?'#ffb587':'#804121'),
  'success-ink':fg(dark?'#a8efc7':'#16683c'),'success-surface':successSurface,
  'danger-ink':fg(dark?'#ffb1a7':'#942825'),'danger-surface':dangerSurface,
  'accent-line':mix(line,fg(primary),.40),'secondary-line':mix(line,fg(secondary),.40),
  'success-line':mix(line,fg(dark?'#a8efc7':'#16683c'),.36),
  'danger-line':mix(line,fg(dark?'#ffb1a7':'#942825'),.36),
  'hero-glow':mix(base,primary,dark ? .20 : .15),
  ...(visual?chartTokens(visual):{}),
 }};
}
