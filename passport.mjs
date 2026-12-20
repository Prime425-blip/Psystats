import {VERSION,runAnalysis,methods,MAX_OBSERVATIONS} from './analysis.mjs';
export const FORMAT='psystats-analysis-passport/v1';
/** Deterministic canonical JSON: sorted object keys, preserved array order. */
export function canonicalJSON(value) {
  if(value===null||typeof value==='boolean'||typeof value==='string')return JSON.stringify(value);
  if(typeof value==='number'){if(!Number.isFinite(value))throw new Error('Non-finite number in passport.');return JSON.stringify(value);}
  if(Array.isArray(value))return '['+value.map(canonicalJSON).join(',')+']';
  if(typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalJSON(value[k])).join(',')+'}';
  throw new Error('Unsupported value in passport.');
}
export async function checksum(value){
  if(!globalThis.crypto?.subtle)throw new Error('Secure context required for SHA-256 (HTTPS or localhost).');
  const bytes=new TextEncoder().encode(canonicalJSON(value));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function makePassport(input) {
  const clean={method:input.method,a:[...input.a],b:methods[input.method]?.two?[...input.b]:[],alpha:input.alpha,confidence:input.confidence};
  if(input.provenance)clean.provenance=input.provenance;
  const payload={format:FORMAT,engineVersion:VERSION,input:clean,result:runAnalysis(clean)};
  return {...payload,sha256:await checksum(payload)};
}
function close(a,b){
  if(typeof a==='number'&&typeof b==='number')return a===b||Math.abs(a-b)<=1e-11+1e-10*Math.max(Math.abs(a),Math.abs(b));
  if(a===b)return true;
  if(a===null||b===null||typeof a!==typeof b||typeof a!=='object')return false;
  const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();
  return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&close(a[k],b[k]));
}
export async function verifyPassport(passport){
  if(!passport||passport.format!==FORMAT||typeof passport.sha256!=='string'||!/^[a-f0-9]{64}$/.test(passport.sha256))throw new Error('Not a valid PsyStats analysis passport.');
  const {sha256,...payload}=passport;
  const i=payload.input;
  if(!i||!Object.hasOwn(methods,i.method)||!Array.isArray(i.a)||!Array.isArray(i.b)||i.a.length>MAX_OBSERVATIONS||i.b.length>MAX_OBSERVATIONS)throw new Error('Invalid input data in passport.');
  const integrity=(await checksum(payload))===sha256;
  if(!integrity)return {integrity:false,reproduced:false,reason:'checksum'};
  if(payload.engineVersion!==VERSION)return {integrity:true,reproduced:false,reason:'version'};
  const result=runAnalysis(i);
  if(!close(result,payload.result))return {integrity:true,reproduced:false,reason:'result'};
  return {integrity:true,reproduced:true,input:i,result,sha256};
}
