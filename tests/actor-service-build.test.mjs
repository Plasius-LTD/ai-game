import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import buildConfig from '../tsup.config.ts';
import testConfig from '../vitest.config.js';

test('builds the declared public entry graph without adding the optional actor path to the root',()=>{
  const manifest=JSON.parse(readFileSync('package.json','utf8'));
  assert.deepEqual(buildConfig.entry.map(p=>p.replace(/^src\//,'').replace(/\.ts$/,'')),['index','actors']);
  assert.deepEqual(manifest.exports['./actors'],{types:'./dist/actors.d.ts',import:'./dist/actors.js',require:'./dist/actors.cjs'});
  assert.doesNotMatch(readFileSync('src/index.ts','utf8'),/from ["']\.\/actors/);
});
test('requires every coverage metric to meet the repository80%floor',()=>{
  for(const metric of ['lines','functions','statements','branches'])assert(testConfig.test.coverage.thresholds[metric]>=80);
});
