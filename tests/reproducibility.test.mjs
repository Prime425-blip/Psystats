import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pairedT,spearman,rankAudit,welchT} from '../stats.mjs';
import {runAnalysis,stepsFor,auditRows,VERSION} from '../analysis.mjs';
import {makePassport,verifyPassport,checksum,canonicalJSON} from '../passport.mjs';
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const input={method:'mw',a:[3,4,5,5,6,7,8,9],b:[6,7,8,9,10,11,12,13],alpha:.05,confidence:.95};
test('paired t-test, CI and standardized difference match reference',()=>{
 const r=pairedT([13,12,14,15,10,11,14,16],[11,11,12,13,10,10,12,15]);close(r.t,5.227100596426407);close(r.p,.0012163045351376515);close(r.lower,.7529805293659505);close(r.upper,1.9970194706340494);close(r.cohenDz,r.t/Math.sqrt(8));assert.throws(()=>pairedT([1,2],[0,1]));
});
test('Cohen d and Hedges g are signed and corrected',()=>{const r=welchT([1,2,3],[4,5,6]);close(r.cohenD,-3);close(r.hedgesG,-2.4);});
test('Spearman exact permutation inference matches enumeration with 5 pairs',()=>{const r=spearman([1,2,3,4,5],[2,4,1,5,3]);close(r.rho,.3);close(r.p,82/120);assert.match(r.method,/Exact/);});
test('Spearman handles perfect ranks, ties and constant variables',()=>{
 close(spearman([1,2,3],[10,20,30]).p,1/3);close(spearman([1,1,2],[3,3,4]).rho,1);close(spearman([1,1,2],[3,3,4]).p,1/3);assert.throws(()=>spearman([1,1,1],[1,2,3]));
});
test('Mann–Whitney audit ranks match computed rank sums and tie average',()=>{
 const table=rankAudit(input.a,input.b),r=runAnalysis(input);close(table.filter(x=>x.group==='A').reduce((s,x)=>s+x.rank,0),r.rankSum1);close(table.filter(x=>x.group==='B').reduce((s,x)=>s+x.rank,0),r.rankSum2);const tied=table.filter(x=>x.value===5);assert.equal(tied[0].rank,tied[1].rank);assert.equal(auditRows(input).rows.length,16);assert.ok(stepsFor(input,r,'de').some(s=>s.includes('U₁')));
});
test('canonical JSON is independent of object-key order',()=>{assert.equal(canonicalJSON({b:2,a:[1,3]}),canonicalJSON({a:[1,3],b:2}));assert.throws(()=>canonicalJSON(NaN));});
test('analysis passport round trip and deterministic SHA-256',async()=>{
 const p=await makePassport(input);const p2=await makePassport(input);assert.equal(p.sha256,p2.sha256);assert.equal(p.engineVersion,VERSION);const v=await verifyPassport(JSON.parse(JSON.stringify(p)));assert.equal(v.reproduced,true);assert.equal(v.integrity,true);assert.deepEqual(v.result,runAnalysis(input));
});
test('modified data or result fails checksum verification',async()=>{
 const p=await makePassport(input);p.input.a[0]=100;const v=await verifyPassport(p);assert.equal(v.reason,'checksum');assert.equal(v.reproduced,false);
 const q=await makePassport(input);q.result.p=.01;assert.equal((await verifyPassport(q)).reason,'checksum');
});
test('recalculation detects altered result even if attacker recomputes checksum',async()=>{
 const p=await makePassport(input);p.result.p=.99;const {sha256,...payload}=p;p.sha256=await checksum(payload);const v=await verifyPassport(p);assert.equal(v.integrity,true);assert.equal(v.reproduced,false);assert.equal(v.reason,'result');
});
test('old engine version is not silently claimed reproduced',async()=>{
 const p=await makePassport(input);p.engineVersion='0.1.0';const {sha256,...payload}=p;p.sha256=await checksum(payload);const v=await verifyPassport(p);assert.equal(v.reason,'version');assert.equal(v.reproduced,false);
});
test('bundled example passport independently verifies',async()=>{
 const fixture=JSON.parse(await readFile(new URL('../examples/mann-whitney-passport.json',import.meta.url),'utf8'));assert.equal((await verifyPassport(fixture)).reproduced,true);
});
test('validation rejects unknown method, invalid confidence and oversized input',()=>{
 assert.throws(()=>runAnalysis({...input,method:'unknown'}));assert.throws(()=>runAnalysis({...input,confidence:1}));assert.throws(()=>runAnalysis({...input,a:Array(20001).fill(1)}));
});

test('CSV quality profile flags missing, invalid and repeated observations without deletion',async()=>{
 const {parseCSV,profileCSV}=await import('../csv.mjs');
 const csv=parseCSV('A,B\n1,2\n1,2\n,3\n4,missing\n5,6');const p=profileCSV(csv,[0,1]);
 assert.equal(p.rows,5);assert.equal(p.duplicates,1);assert.deepEqual(p.columns,[{index:0,observed:4,missing:1,invalid:0},{index:1,observed:4,missing:0,invalid:1}]);assert.equal(p.completePairs,3);assert.equal(p.incompletePairs,1);assert.equal(p.invalidPairs,1);
});
test('CSV import provenance is included in passport and inconsistent counts are rejected',async()=>{
 const {parseCSV,profileCSV}=await import('../csv.mjs');
 const q=profileCSV(parseCSV('A,B\n1,2\n1,2\n,3\n4,5'),[0,1]);
 const i={method:'pearson',a:[1,1,4],b:[2,2,5],alpha:.05,confidence:.95,provenance:{...q,paired:true}};
 const p=await makePassport(i);assert.equal((await verifyPassport(p)).reproduced,true);assert.equal(p.input.provenance.incompletePairs,1);
 assert.throws(()=>runAnalysis({...i,provenance:{...i.provenance,completePairs:4}}));
});
