import test from 'node:test';
import assert from 'node:assert/strict';
import {appearanceTokens,themeStyles,suggestions,sanitizeAppearance,contrast} from '../docs/appearance.mjs';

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
