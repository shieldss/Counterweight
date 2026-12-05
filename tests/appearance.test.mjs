import test from 'node:test';
import assert from 'node:assert/strict';
import {appearanceTokens,beltThemes,beltVisuals,themeStyles,suggestions,sanitizeAppearance,contrast} from '../docs/appearance.mjs';

test('appearance preferences are optional, constrained, and stable for old backups',()=>{
 assert.deepEqual(sanitizeAppearance(undefined),{style:'counterweight',mode:'dark',primary:'',secondary:''});
 assert.deepEqual(sanitizeAppearance({style:'__proto__',mode:{toString:0,valueOf:0},primary:'url(x)',secondary:'#ABCDEF'}),
  {style:'counterweight',mode:'dark',primary:'',secondary:'#abcdef'});
 assert.equal(appearanceTokens({style:'ios',mode:'system'},true).dark,true);
 assert.equal(appearanceTokens({style:'ios',mode:'system'},false).dark,false);
 assert.equal(appearanceTokens({style:'ios',mode:'dark'},false).dark,true);
 assert.equal(appearanceTokens({style:'ios',mode:'light'},true).dark,false);
});
test('all styles and extreme or suggested seed colors retain readable text',()=>{
 const seeds=['#000000','#ffffff','#777777','#ffff00','#0000ff',...Object.values(suggestions).flatMap(s=>[...s.primary,...s.secondary].map(([,c])=>c))];
 for(const style of Object.keys(themeStyles))for(const mode of ['light','dark'])for(const color of seeds){
  const {tokens:t}=appearanceTokens({style,mode,primary:color,secondary:color});
  for(const bg of ['base','panel','raised','accent-surface','secondary-surface','success-surface','danger-surface']){
   for(const fg of ['ink','muted','lime','blue','success-ink','danger-ink'])
    assert.ok(contrast(t[fg],t[bg])>=4.5,`${style} ${mode} ${color} ${fg}/${bg}`);
  }
  assert.ok(contrast(t['primary-fill'],t['on-primary'])>=4.5);
 }
});

test('four belt presets carry distinct readable palettes into the app and poster',()=>{
 assert.deepEqual(Object.values(beltThemes).map(x=>x.label),['Black belt','Brown belt','Blue belt','White belt']);
 assert.equal(beltVisuals({style:'counterweight'}),null);
 const moves=new Set();
 for(const style of Object.keys(beltThemes)){
  for(const mode of ['dark','light','system']){
   const value={style,mode};
   const v=beltVisuals(value,false),{tokens}=appearanceTokens(value,false);
   assert.equal(v.lanes.move.fill,tokens['belt-you']);
   assert.equal(v.lanes.reaction.fill,tokens['belt-theirs']);
   assert.equal(v.lanes.finish.fill,tokens['belt-win']);
   moves.add(v.lanes.move.fill);
   for(const surface of [v.base,v.panel]){
    for(const fg of [v.ink,v.muted,v.accent,v.arrow])assert.ok(contrast(surface,fg)>=4.5);
   }
   for(const {fill,button,ink,soft,border} of Object.values(v.lanes)){
    for(const bg of [fill,button]){
     for(const fg of [ink,soft])assert.ok(contrast(bg,fg)>=4.5);
     assert.ok(contrast(bg,border)>=3);
    }
   }
   assert.ok(contrast(v.tab,v.stripeInk)>=4.5);
   assert.ok(contrast(v.lanes.move.fill,v.star)>=3);
  }
 }
 assert.equal(moves.size,4);
 assert.equal(beltVisuals({style:'belt-black',mode:'system'},true).base,beltThemes['belt-black'].dark[0]);
});
