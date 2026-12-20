import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runAnalysis} from '../library.mjs';
const suite=JSON.parse(await readFile(new URL('./fixtures/scipy-reference.json',import.meta.url),'utf8'));
for(const fixture of suite.cases)test('SciPy benchmark: '+fixture.name,()=>{
 const result=runAnalysis(fixture.input);
 for(const [key,expected] of Object.entries(fixture.expected)){
   const actual=result[key];
   const tolerance=fixture.absoluteTolerance+1e-9*Math.abs(expected);
   assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=tolerance,`${fixture.name} ${key}: ${actual} vs ${expected}`);
 }
});
