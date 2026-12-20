/** PsyStats public ESM API (v0.2.0). Finite numeric inputs only. */
export type Method = 'describe'|'ci'|'welch'|'mw'|'paired'|'pearson'|'spearman';
export interface ColumnProfile { index: number; observed: number; missing: number; invalid: number }
export interface QualityProfile { rows:number; duplicates:number; columns:ColumnProfile[]; completePairs:number; incompletePairs:number; invalidPairs:number }
export interface Provenance extends QualityProfile { paired:boolean }
export interface AnalysisInput { method:Method; a:number[]; b:number[]; alpha:number; confidence:number; provenance?:Provenance }
export interface DescriptiveResult {n:number;mean:number;median:number;sd:number|null;variance:number|null;min:number;q1:number;q3:number;max:number;range:number;modes:number[]}
export interface CIResult {n:number;mean:number;df:number;se:number;confidence:number;critical:number;margin:number;lower:number;upper:number}
export interface WelchResult {n1:number;n2:number;mean1:number;mean2:number;difference:number;t:number;df:number;p:number;confidence:number;lower:number;upper:number;cohenD:number|null;hedgesG:number|null}
export interface MannWhitneyResult {n1:number;n2:number;rankSum1:number;rankSum2:number;u1:number;u2:number;u:number;rankBiserial:number;z:number|null;p:number;method:string;warning:string|null}
export interface PairedResult {n:number;mean1:number;mean2:number;difference:number;sdDifference:number;se:number;t:number;df:number;p:number;confidence:number;lower:number;upper:number;cohenDz:number}
export interface PearsonResult {n:number;r:number;rSquared:number;df:number;p:number}
export interface SpearmanResult {n:number;rho:number;p:number;method:string;warning:string|null}
export interface ResultMap {describe:DescriptiveResult;ci:CIResult;welch:WelchResult;mw:MannWhitneyResult;paired:PairedResult;pearson:PearsonResult;spearman:SpearmanResult}
export type AnalysisResult = ResultMap[Method];
export interface AnalysisPassport {format:string;engineVersion:string;input:AnalysisInput;result:AnalysisResult;sha256:string}
export type Verification = {integrity:true;reproduced:true;input:AnalysisInput;result:AnalysisResult;sha256:string} | {integrity:boolean;reproduced:false;reason:'checksum'|'version'|'result'};
export interface MethodInfo {name:{en:string;de:string};info:{en:string;de:string};example:string[];two?:boolean;pair?:boolean;correlation?:boolean;test?:boolean;conf?:boolean}
export declare const VERSION:string;
export declare const FORMAT:string;
export declare const MAX_OBSERVATIONS:number;
export declare const methods:Record<Method,MethodInfo>;
export declare function describe(a:number[]):DescriptiveResult;
export declare function meanCI(a:number[],confidence?:number):CIResult;
export declare function welchT(a:number[],b:number[],confidence?:number):WelchResult;
export declare function mannWhitney(a:number[],b:number[]):MannWhitneyResult;
export declare function pairedT(a:number[],b:number[],confidence?:number):PairedResult;
export declare function pearson(a:number[],b:number[]):PearsonResult;
export declare function spearman(a:number[],b:number[]):SpearmanResult;
export declare function rankValues(a:number[]):number[];
export declare function rankAudit(a:number[],b:number[]):{group:'A'|'B';index:number;value:number;rank:number}[];
export declare function runAnalysis<M extends Method>(input:AnalysisInput & {method:M}):ResultMap[M];
export declare function stepsFor(input:AnalysisInput,result:AnalysisResult,lang?:'de'|'en'):string[];
export declare function auditRows(input:AnalysisInput):{headers:string[];headersDe:string[];rows:(string|number)[][]}|null;
export interface ParsedCSV {headers:string[];rows:string[][];delimiter:string}
export declare function parseCSV(text:string,delimiter?:string):ParsedCSV;
export declare function csvNumber(cell:string,decimal?:'.'|','):number|null;
export declare function profileCSV(parsed:ParsedCSV,columns:number[],decimal?:'.'|','):QualityProfile;
export declare function canonicalJSON(value:unknown):string;
export declare function checksum(value:unknown):Promise<string>;
export declare function makePassport(input:AnalysisInput):Promise<AnalysisPassport>;
export declare function verifyPassport(passport:unknown):Promise<Verification>;
