import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSubmissionVideo,submissionVideo} from '../docs/submission-videos.mjs';
import {sanitizeCustomSubmissions,submissionOptions} from '../docs/submissions.mjs';
import {positions} from '../docs/positions.mjs';

test('the full built-in submission catalog has direct, distinct videos',()=>{
 const ids=[...new Set(positions.flatMap(p=>submissionOptions(p.id).map(x=>x.id)))];
 assert.ok(ids.length>=20);
 const urls=ids.map(id=>{
  const video=submissionVideo(id);
  assert.equal(video?.platform,'YouTube',id);
  assert.match(video.url,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  return video.url;
 });
 assert.equal(new Set(urls).size,ids.length);
 for(const id of ['success:side','counter:leg:0','submission:toString','submission:unknown',undefined]){
  assert.equal(submissionVideo(id),null);
 }
});

test('custom links survive sanitizing and backups without tracking parameters',()=>{
 const id='00000000-0000-4000-a000-000000000001';
 const stored=sanitizeCustomSubmissions([{id,position:'side',label:'My finish',videoUrl:'https://www.instagram.com/reel/ABC_def-12/?igsh=tracking'}]);
 assert.deepEqual(submissionVideo('custom-submission:'+id,stored),{url:'https://www.instagram.com/reel/ABC_def-12/',platform:'Instagram'});
 assert.deepEqual(sanitizeCustomSubmissions(JSON.parse(JSON.stringify(stored))),stored);
 assert.equal(submissionVideo('custom-submission:'+id),null);
 assert.equal(parseSubmissionVideo('https://youtu.be/d7k0xMjLa4c?si=tracking').url,'https://www.youtube.com/watch?v=d7k0xMjLa4c');
 assert.equal(parseSubmissionVideo('https://m.youtube.com/shorts/d7k0xMjLa4c/').platform,'YouTube');
});

test('arbitrary URLs, profiles, plain HTTP, and credentials cannot become links',()=>{
 const invalid=['javascript:alert(1)','//youtu.be/d7k0xMjLa4c','http://youtu.be/d7k0xMjLa4c','https://youtube.com.evil.test/watch?v=d7k0xMjLa4c','https://name:secret@youtube.com/watch?v=d7k0xMjLa4c','https://youtu.be:999/d7k0xMjLa4c','https://www.instagram.com/person/','https://www.youtube.com/results?search_query=jiujitsu','https://www.youtube.com/watch?v=too-short'];
 for(const url of invalid)assert.equal(parseSubmissionVideo(url),null,url);
});
