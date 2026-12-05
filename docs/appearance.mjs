// iOS seed colors follow Apple's HIG system palette (default-light values).
// Material colors are seed suggestions, not a device wallpaper palette.
// https://developer.apple.com/design/human-interface-guidelines/color
// https://developer.android.com/develop/ui/compose/designsystems/material3
export const themeStyles={
 counterweight:{label:'Counterweight',primary:'#e0f884',secondary:'#bad7f0',source:'material'},
 ios:{label:'iOS',primary:'#0088ff',secondary:'#6155f5',source:'ios'},
 material:{label:'Material You',primary:'#435ea9',secondary:'#625b71',source:'material'},
 glass:{label:'Glass',primary:'#00c3d0',secondary:'#6155f5',source:'ios'},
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
export function appearanceTokens(value,systemDark=false){
 const settings=sanitizeAppearance(value), theme=themeStyles[settings.style];
 const dark=settings.mode==='system'?systemDark:settings.mode==='dark';
 const primary=settings.primary||theme.primary, secondary=settings.secondary||theme.secondary;
 const neutral={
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
 }};
}
