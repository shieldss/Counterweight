export const version = '1.11.0';
export const builds = [
 ['compact-light','Compact / light','Shorter reach · lighter frame'],
 ['compact-heavy','Compact / heavy','Shorter reach · heavier frame'],
 ['balanced-light','Balanced / light','Medium reach · lighter frame'],
 ['balanced-heavy','Balanced / heavy','Medium reach · heavier frame'],
 ['long-light','Long / light','Longer reach · lighter frame'],
 ['long-heavy','Long / heavy','Longer reach · heavier frame']
];
const grid = [
 [
 'Arm drag to get off-center|Re-square before they turn the corner',
 'Wrestle up if their hips back away and you can sit up|Recover knee shield before they settle chest-to-chest',
 'Try a seated single when a leg enters your range|Keep your feet between you when they circle',
 'Make an angle before trying the hook sweep|Stay on your side rather than accepting flat half guard',
 'Get inside their reach before attacking|Clear long hooks before moving past their knees',
 'Test a seated single if they give you space|Rebuild a knee frame before they close it'
 ],[
 'Funnel a mobile guard into controlled top half|Keep your base when they sit up to wrestle',
 'Off-balance from half instead of driving straight through|Win inside position before their pressure settles',
 'Control their knees before bringing your weight in|Close their reset lane without overreaching',
 'Use your best top-half pass once you control the underhook|Recover guard instead of pushing their weight straight off',
 'Clear long frames, then pass from tight half|Don’t load your weight onto an active hook',
 'Turn the corner before closing chest-to-chest|Free your trapped leg before transferring weight'
 ],[
 'Alternate outside passing with controlled top half|Re-square rather than chasing a fast hip escape',
 'Use your seated sweep-or-wrestle-up choice|Keep elbow and knee connected against pressure',
 'Lead with your best entry and pair it with a second threat|Defend the first meaningful grip or hook',
 'Make them adjust their base before entering underneath|Reset guard before upper-body control settles',
 'Clear their near leg, then cut an angle|Keep elbows close when they reach past your frames',
 'Come up on an available leg rather than staying underneath|Recover inside knee position early'
 ],[
 'Slow the guard with knee and hip control, then pass|Re-square if they get around your shoulder',
 'Change passing direction instead of matching force|Keep a recoverable base during their bridge or wrestle-up',
 'Steer them toward your best top-half setup|Clear their hooks before committing your weight',
 'Seek an angle before committing to the pass|Prevent head-and-shoulder control from settling',
 'Get past their feet before closing distance|Clear the frame instead of leaning into it',
 'Threaten an outside pass to open tight half|Recover your base when they get underneath you'
 ],[
 'Keep useful distance with your feet and threaten a sweep|Re-square when they duck inside your reach',
 'Sweep when they pressure forward; wrestle up if they sit back|Recover a knee frame before chest pressure settles',
 'Use your reach and a two-on-one to create an angle|Recover foot contact when they circle your legs',
 'Make them step before you commit to an entry|Don’t accept flat half guard just to keep a leg trapped',
 'Win inside contact rather than trading reach|Clear their first effective hook before advancing',
 'Come up when they give space rather than carry their weight|Recover both knees between you when they compress guard'
 ],[
 'Use reach to guide their legs, then control the hips|Keep your elbows connected if they slip underneath',
 'Change angle before adding pressure|Rebuild base when they get underneath your hips',
 'Guide their legs aside and settle after the pass|Avoid reaching with extended arms when they change angle',
 'Threaten outside first, then connect to controlled half|Clear their inside hooks before adding weight',
 'Clear or pin their frames before closing distance|Protect your lead leg if they sit up to wrestle',
 'Win inside position, then pick your familiar pass or sweep|Keep a clear reset if neither of you wins the exchange'
 ]
];

export const weights = {
 unknown:['Not sure','Let the build and observed reactions guide the round.'],
 lighter:['I’m lighter','From bottom, make them shift and recover your knee frame early. Don’t make lifting a settled opponent your opening bet.'],
 same:['About the same','Use your default entry and let inside position and their actual reactions guide you.'],
 heavier:['I’m heavier','Clear active hooks and frames before using weight to settle on top. Don’t load your weight into a sweep.']
};
export const starts = {seated:'Seated start',top:'Top half',bottom:'Bottom half',side:'Already in side control'};
export const cues = {
 frames:{number:'01', label:'Frames after I pass',position:'Side control', title:'Frame comes in, circle early', lines:['If you still have contact and a clear path, circle to north–south.','Knee already back inside? Reset to top half.'], responses:['Circled to north–south','Re-settled in side control','Reset to top half'], outcomes:['Held top control','Reset to top half','Lost top control'], success:'Held top control',status:'In testing'},
 post:{number:'02', label:'Plants lockdown leg',position:'Bottom half',title:'Foot plants, switch',lines:['Half butterfly: if they pressure in and you can deny the post, test the hook sweep.','Hips back and room to sit up? Test the wrestle-up. Flat or stuck? Recover your angle or reset.'],responses:['Hook sweep','Wrestle-up','Recovered guard'],outcomes:['Got on top','Held half butterfly','Reset to guard','Got passed'],success:'Got on top',status:'In testing'}
};
export const sources = [
 ['John Danaher','New Wave Open Guard','Inside and outside control from seated guard.','https://bjjfanatics.com/collections/john-danaher/products/new-wave-jiu-jitsu-open-guard-the-two-foundations-of-guard-play-by-john-danaher'],
 ['Gordon Ryan','Half Guard Passing','Inside position, upper-body frames and passing half butterfly.','https://bjjfanatics.com/products/systematically-attacking-the-guard-half-guard-passing-by-gordon-ryan'],
 ['Craig Jones','The B Team Bottom Game','Seated shots and wrestle-ups.','https://bjjfanatics.com/products/bteam-bottom-by-craig-jones'],
 ['Mikey Musumeci','Power Switch Guard Retention','Guard recovery; distinguish gi-dependent grips from no-gi applications.','https://bjjfanatics.com/products/power-switch-guard-retention-and-genius-back-takes-by-mikey-musumeci'],
 ['Bernardo Faria','No-Gi Pressure Passing','Passing hooks and converting control from top half.','https://bjjfanatics.com/products/no-gi-pressure-passing-by-bernardo-faria'],
 ['Lachlan Giles','Half Butterfly','Butterfly sweep and alternative entries from half butterfly.','https://submeta.io/@lachlangiles/courses/half-butterfly']
];
export function match(my,them) {
 const a=builds.findIndex(([id])=>id===my), b=builds.findIndex(([id])=>id===them);
 if(a<0||b<0) return null;
 const [offense,defense]=grid[a][b].split('|');
 return {offense,defense};
}
export const reverseWeight = {lighter:'heavier',heavier:'lighter',same:'same',unknown:'unknown'};
export const statuses = {notSeen:'Cue didn’t come up',skipped:'Saw it, didn’t try the response',tried:'Tried a response'};
export const game = [
 {id:'seated', title:'Seated start', note:'Hand fight and win head position. Look for a foot between their legs and an underhook.', routes:[['Can draw them in and catch the leg','lockdown'],['Get to bottom half but the target foot plants','butterfly']]},
 {id:'lockdown', title:'Lockdown → electric double unders', note:'Electric chair is the primary finish. If they reach for a guillotine before it is secured, the familiar Plan B sweep leads to side control. If the choke is secured, defend or tap rather than forcing the sweep.',routes:[['Plan B sweep lands on top','side'],['Foot plants before lockdown is established','butterfly']]},
 {id:'bottom', title:'Bottom half', note:'If you can capture the leg, enter lockdown. If they plant the foot you need, switch rather than chasing it.',routes:[['Leg available','lockdown'],['Target foot planted','butterfly']]},
 {id:'butterfly', title:'Half butterfly · in testing', note:'Pressure forward and no hand post: test the hook sweep. Hips back with room to sit up: test the wrestle-up. If flat, re-angle or reset.',routes:[['Come up in top half','top'],['Recover bottom half','bottom']]},
 {id:'top', title:'Top half → weave pass',note:'Keep the weave pass. Track clearing their legs separately from settling the position.',routes:[['Cleared their legs','side']]},
 {id:'side', title:'Side control', note:'Settle first. If strong frames come in early, circle only if you still have contact and the path is open. If their knee is back inside, reset.',routes:[['Knee enters the near armpit','scarf'],['Knee blocked, far armpit accessible','pillow'],['Neither entry, or an early frame with an open path','north'],['Knee back inside','top']]},
 {id:'scarf', title:'Scarf hold',note:'Settle with pressure. Hug: kimura if available. Arm comes forward after the grip breaks: leg Americana. If rolled with the grip intact and they post, the bottom Americana is a recovery option, not the goal.', routes:[['Release and recover if the grip is lost','bottom']]},
 {id:'pillow',title:'Pillow scarf',note:'The alternate scarf entry when the knee is blocked. If their free arm comes up to defend, look for your Americana. Otherwise retain the position.',routes:[['Back to side control','side']]},
 {id:'north',title:'North–south',note:'A framing arm you can secure is your scorpion death lock branch. No frame and head available: north–south choke. Neither: hold and reassess. Use only finishes allowed by your gym or competition rules.',routes:[['Return to side control','side']]}
];
export function summarize(entries, key) {
 const filtered=entries.filter(e=>e.cue===key);
 const reached=filtered.filter(e=>e.status!=='notSeen');
 const attempts=filtered.filter(e=>e.status==='tried');
 return {logged:filtered.length, seen:reached.length, attempts:attempts.length,success:attempts.filter(e=>e.outcome===cues[key].success).length};
}
