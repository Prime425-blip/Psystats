import {test} from 'node:test';
import assert from 'node:assert/strict';
import {describe,meanCI,welchT,mannWhitney,pearson} from '../stats.mjs';
import {parseCSV,csvNumber} from '../csv.mjs';
const close=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<tol,`${actual} ≠ ${expected}`);
const a=[3,4,5,5,6,7,8,9],b=[6,7,8,9,10,11,12,13];
test('descriptive statistics, sample variance and interpolated quartiles',()=>{
  const s=describe([1,2,2,3,7]);assert.equal(s.n,5);close(s.mean,3);close(s.median,2);close(s.variance,5.5);assert.deepEqual(s.modes,[2]);close(s.q1,2);close(s.q3,3);
  assert.equal(describe([1]).sd,null);assert.deepEqual(describe([1,2]).modes,[]);
});
test('95% t confidence interval agrees with scipy.stats.t',()=>{
  const s=meanCI([1,2,3]);close(s.critical,4.302652729696142);close(s.lower,-.484137711719546);close(s.upper,4.484137711719546);
});
test('Welch t-test and confidence interval agree with SciPy 1.17',()=>{
  const s=welchT(a,b);close(s.t,-3.2222222222222223);close(s.df,13.535809018567637);close(s.p,.006377859865768154);close(s.lower,-6.045671137867418);close(s.upper,-1.2043288621325816);
});
test('Mann–Whitney exact distribution for no ties',()=>{
  const s=mannWhitney([1,2,3],[4,5,6]);close(s.u1,0);close(s.u2,9);close(s.p,.1);assert.equal(s.rankBiserial,-1);
});
test('Mann–Whitney approximate p value matches SciPy with ties',()=>{
  const s=mannWhitney(a,b);close(s.u1,8);close(s.u2,56);close(s.p,.013244829025840319,2e-7);assert.equal(s.rankSum1+s.rankSum2,136);assert.ok(s.warning);
});
test('identical data and sign symmetry',()=>{
  const s=mannWhitney([2,2,2],[2,2]);assert.equal(s.p,1);assert.equal(s.rankBiserial,0);
  close(mannWhitney(a,b).p,mannWhitney(b,a).p);
});
test('Pearson correlation agrees with SciPy 1.17',()=>{
  const s=pearson([1,2,3,4,5,6,7,8],[2,3,5,4,7,7,8,10]);close(s.r,.967574143209444);close(s.p,.00008317489459379183,1e-10);
  close(pearson([1,2,3],[3,2,1]).r,-1);
});
test('invalid input is rejected rather than silently coerced',()=>{
  assert.throws(()=>describe([NaN]));assert.throws(()=>meanCI([1]));assert.throws(()=>pearson([1,2,3],[1,1,1]));assert.throws(()=>welchT([1,1],[2,2]));assert.throws(()=>pearson([1,2,3],[1,2,3,4]));assert.throws(()=>csvNumber('12kg'));
});
test('CSV supports quoted headers, escaped quotes, CRLF, and decimal commas',()=>{
  const s=parseCSV('Name;"Score; A";B\r\n"Al""ex";1,3;9\r\nSam;;7');
  assert.deepEqual(s.headers,['Name','Score; A','B']);assert.deepEqual(s.rows,[['Al"ex','1,3','9'],['Sam','','7']]);close(csvNumber(s.rows[0][1],','),1.3);assert.equal(csvNumber(s.rows[1][1]),null);assert.throws(()=>parseCSV('A,B\n1'));
});
