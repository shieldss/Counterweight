import test from 'node:test';
import assert from 'node:assert/strict';
import {heightParts,heightText} from '../docs/height.mjs';
test('existing imperial and metric height text populates the dropdowns',()=>{
 for(const raw of ['5 ft 7 in','5 feet 7 inches','5′7″','5-7','67 in','170 cm']){
  assert.deepEqual(heightParts(raw),{feet:'5',inches:'7'},raw);
 }
});
test('partial height, zero inches and explicit clearing round-trip',()=>{
 for(const [feet,inches] of [['5',''],['','7'],['6','0'],['','']]){
  assert.deepEqual(heightParts(heightText({feet,inches})),{feet,inches});
 }
 assert.deepEqual(heightParts('unrecognized'),{feet:'',inches:''});
 assert.equal(heightText({feet:'9',inches:'12'}),'');
});
