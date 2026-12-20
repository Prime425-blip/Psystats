import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as library from 'psystats-reproducible';
test('public ESM entry point has documented methods and utilities',()=>{
 for(const method of ['describe','meanCI','welchT','mannWhitney','pairedT','pearson','spearman','rankValues','rankAudit','runAnalysis','makePassport','verifyPassport','parseCSV','profileCSV','stepsFor'])assert.equal(typeof library[method],'function',method);
 assert.equal(library.VERSION,'0.2.0');
});
test('public package API exports a replayable result',async()=>{
 const input={method:'mw',a:[1,2,3],b:[4,5,6],alpha:.05,confidence:.95};
 const r=library.runAnalysis(input);assert.equal(r.u,0);assert.equal(r.p,.1);
 const p=await library.makePassport(input);assert.equal((await library.verifyPassport(p)).reproduced,true);
});
