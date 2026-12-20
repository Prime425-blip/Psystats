import {describe,meanCI,welchT,mannWhitney,pearson,pairedT,spearman,rankAudit,rankValues} from './stats.mjs';
export const VERSION='0.2.0';
export const MAX_OBSERVATIONS=20000;
export const methods={
  describe:{name:{en:'Descriptive statistics',de:'Deskriptive Statistik'},info:{en:'Summarize one sample with central tendency, dispersion and quartiles.',de:'Beschreibe eine Stichprobe anhand von Lage- und Streuungsmaßen sowie Quartilen.'},example:['12 15 18 21 21 24']},
  ci:{name:{en:'Confidence interval for a mean',de:'Konfidenzintervall für einen Mittelwert'},info:{en:'Estimate the population mean from independent observations using Student’s t distribution. Small samples should be approximately normally distributed.',de:'Schätze den Populationsmittelwert aus unabhängigen Beobachtungen mit der t-Verteilung. Bei kleinen Stichproben sollten die Daten annähernd normalverteilt sein.'},conf:true,example:['12 15 18 21 21 24']},
  welch:{name:{en:'Welch independent samples t-test',de:'Welch-t-Test für unabhängige Stichproben'},info:{en:'Compare independent group means; unequal variances are allowed. Assumes approximately normal data or sufficiently large samples. Pooled-standard-deviation effect sizes do not imply equal variances.',de:'Vergleiche Mittelwerte unabhängiger Gruppen; ungleiche Varianzen sind zulässig. Für kleine Stichproben annähernde Normalverteilung vorausgesetzt. Die gepoolte Effektstärke setzt keine gleichen Varianzen beim Test voraus.'},two:true,test:true,conf:true,example:['10 12 13 14 15 17 18 20','15 16 17 19 21 22 24 26']},
  mw:{name:{en:'Mann–Whitney U test',de:'Mann-Whitney-U-Test'},info:{en:'Compare ranks of independent groups. A pure location or median interpretation needs similar distribution shapes.',de:'Vergleiche Ränge unabhängiger Gruppen. Eine reine Lage- oder Medianinterpretation erfordert ähnlich geformte Verteilungen.'},two:true,test:true,example:['3 4 5 5 6 7 8 9','6 7 8 9 10 11 12 13']},
  paired:{name:{en:'Paired samples t-test',de:'t-Test für verbundene Stichproben'},info:{en:'Compare paired measurements (e.g. before and after). Pairs must be independent of other pairs; small-sample differences should be approximately normally distributed.',de:'Vergleiche gepaarte Messwerte (z. B. vorher/nachher). Die Paare müssen untereinander unabhängig sein; bei kleinen Stichproben sollten die Differenzen annähernd normalverteilt sein.'},two:true,pair:true,test:true,conf:true,example:['13 12 14 15 10 11 14 16','11 11 12 13 10 10 12 15']},
  pearson:{name:{en:'Pearson correlation',de:'Pearson-Korrelation'},info:{en:'Measure linear association. Inference assumes independent pairs from a bivariate normal population; correlation does not imply causation.',de:'Miss einen linearen Zusammenhang. Die Inferenz setzt unabhängige Wertepaare aus einer bivariat normalverteilten Population voraus. Korrelation ist keine Kausalität.'},two:true,pair:true,correlation:true,test:true,example:['1 2 3 4 5 6 7 8','2 3 5 4 7 7 8 10']},
  spearman:{name:{en:'Spearman rank correlation',de:'Spearman-Rangkorrelation'},info:{en:'Measure monotonic association between paired ranks. Up to 8 pairs, use an exact two-sided permutation test for absolute rho; larger samples use an explicitly labeled t approximation.',de:'Miss einen monotonen Zusammenhang zwischen Rängen gepaarter Werte. Bis 8 Paare: exakter zweiseitiger Permutationstest für den Betrag von Rho; darüber eine gekennzeichnete t-Approximation.'},two:true,pair:true,correlation:true,test:true,example:['1 2 3 4 5 6 7 8','2 3 5 4 7 7 8 10']}
};
export function runAnalysis(input){
  if(!input||!Object.hasOwn(methods,input.method))throw new Error('Unknown statistical method.');
  const {method,a,b,alpha,confidence}=input,d=methods[method];
  for(const sample of [a,...(d.two?[b]:[])]){
    if(!Array.isArray(sample)||sample.length>MAX_OBSERVATIONS||sample.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw new Error('Use finite numeric data, at most '+MAX_OBSERVATIONS+' observations per sample.');
  }
  if(!Number.isFinite(alpha)||alpha<=0||alpha>=1||!Number.isFinite(confidence)||confidence<=0||confidence>=1)throw new Error('Invalid significance or confidence level.');
  if(input.provenance){
    const p=input.provenance,nonnegative=x=>Number.isSafeInteger(x)&&x>=0;
    if(!p||!nonnegative(p.rows)||!nonnegative(p.duplicates)||p.duplicates>p.rows||typeof p.paired!=='boolean'||p.paired!==!!d.pair||!Array.isArray(p.columns)||p.columns.length!==(d.two?2:1)||p.columns.some(c=>!c||![c.index,c.observed,c.missing,c.invalid].every(nonnegative)||c.observed+c.missing+c.invalid!==p.rows||c.invalid!==0)||![p.completePairs,p.incompletePairs,p.invalidPairs].every(nonnegative))throw new Error('Invalid CSV provenance metadata.');
    if(p.paired){if(p.completePairs+p.incompletePairs+p.invalidPairs!==p.rows||p.invalidPairs!==0||a.length!==p.completePairs||b.length!==p.completePairs)throw new Error('Inconsistent complete-pair counts in CSV provenance.');}
    else if(a.length!==p.columns[0].observed||(d.two&&b.length!==p.columns[1].observed))throw new Error('Inconsistent numeric counts in CSV provenance.');
  }
  let result;
  switch(method){
    case 'describe':result=describe(a);break;
    case 'ci':result=meanCI(a,confidence);break;
    case 'welch':result=welchT(a,b,confidence);break;
    case 'mw':result=mannWhitney(a,b);break;
    case 'paired':result=pairedT(a,b,confidence);break;
    case 'pearson':result=pearson(a,b);break;
    case 'spearman':result=spearman(a,b);break;
  }
  if(Object.values(result).some(v=>typeof v==='number'&&!Number.isFinite(v)))throw new Error('Numerical overflow; rescale very large or small measurements.');
  return result;
}
export function stepsFor(input,result,lang='en'){
 const {method,a,b}=input,r=result, f=v=>Number.isFinite(v)?Number(v.toPrecision(6)).toString():'—';
 const step=(en,de)=>lang==='de'?de:en;
 if(method==='mw')return [
   step('Pool the groups and assign average ranks to tied values.','Führe beide Gruppen zusammen. Gleiche Werte erhalten den mittleren Rang.'),
   `R₁ = ${f(r.rankSum1)}, R₂ = ${f(r.rankSum2)}; ΣR = ${f(r.rankSum1+r.rankSum2)} = N(N+1)/2`,
   `U₁ = R₁ − n₁(n₁ + 1)/2 = ${f(r.rankSum1)} − ${r.n1}×${r.n1+1}/2 = ${f(r.u1)}`,
   `U₂ = R₂ − n₂(n₂ + 1)/2 = ${f(r.rankSum2)} − ${r.n2}×${r.n2+1}/2 = ${f(r.u2)}`,
   `U₁ + U₂ = n₁n₂ = ${r.n1*r.n2}; U = min(U₁, U₂) = ${f(r.u)}`,
   `r = 2U₁/(n₁n₂) − 1 = ${f(r.rankBiserial)}`,
   step('Use the stated exact or approximate null distribution for the two-sided p-value.','Bestimme den zweiseitigen p-Wert mit der angegebenen exakten oder approximativen Nullverteilung.')
 ];
 if(method==='describe')return [`x̄ = Σx/n = ${f(r.mean)}`,step('Sort observations and interpolate quartiles at positions (n−1)p.','Sortiere die Werte und interpoliere Quartile an den Positionen (n−1)p.'),`s² = Σ(xᵢ−x̄)²/(n−1) = ${f(r.variance)}; s = √s² = ${f(r.sd)}`];
 if(method==='ci')return [`x̄ = ${f(r.mean)}, df = n−1 = ${r.df}`,`SE = s/√n = ${f(r.se)}`,`CI = x̄ ± t* × SE = ${f(r.mean)} ± ${f(r.critical)} × ${f(r.se)}`];
 if(method==='welch')return [`Δ = x̄₁ − x̄₂ = ${f(r.difference)}`,`t = Δ/√(s₁²/n₁+s₂²/n₂) = ${f(r.t)}`,`df (Welch–Satterthwaite) = ${f(r.df)}`,`d = Δ/sₚ = ${f(r.cohenD)}; g ≈ d[1 − 3/(4dfₚ−1)] = ${f(r.hedgesG)}`,step('Compare the two-sided p-value from the t distribution with α.','Vergleiche den zweiseitigen p-Wert der t-Verteilung mit α.')];
 if(method==='paired')return [step('Compute each difference dᵢ = Aᵢ − Bᵢ.','Berechne jede Differenz dᵢ = Aᵢ − Bᵢ.'),`d̄ = ${f(r.difference)}; s_d = ${f(r.sdDifference)}`,`SE = s_d/√n = ${f(r.se)}; t = d̄/SE = ${f(r.t)}`,`d_z = d̄/s_d = ${f(r.cohenDz)}`];
 if(method==='pearson')return [`r = Σ[(xᵢ−x̄)(yᵢ−ȳ)] / √[Σ(xᵢ−x̄)² Σ(yᵢ−ȳ)²] = ${f(r.r)}`,`r² = ${f(r.rSquared)}; df = n−2 = ${r.df}`,step('Compute the two-sided p-value from the t transformation of r.','Berechne den zweiseitigen p-Wert aus der t-Transformation von r.')];
 return [step('Rank each variable, using mean ranks for ties.','Bilde die Ränge beider Variablen; gleiche Werte erhalten mittlere Ränge.'),`ρ = Pearson(rank(X), rank(Y)) = ${f(r.rho)}`,step('Use the stated exact permutation distribution or t approximation.','Verwende die angegebene Permutationsverteilung oder t-Approximation.')];
}
export function auditRows(input){
  if(input.method==='mw')return {headers:['Group','Observation','Value','Rank'],headersDe:['Gruppe','Beobachtung','Wert','Rang'],rows:rankAudit(input.a,input.b).map(r=>[r.group,r.index,r.value,r.rank])};
  if(input.method==='paired')return {headers:['Pair','A','B','A − B'],headersDe:['Paar','A','B','A − B'],rows:input.a.map((v,i)=>[i+1,v,input.b[i],v-input.b[i]])};
  if(input.method==='spearman'){const ra=rankValues(input.a),rb=rankValues(input.b);return {headers:['Pair','X','Y','Rank X','Rank Y'],headersDe:['Paar','X','Y','Rang X','Rang Y'],rows:input.a.map((v,i)=>[i+1,v,input.b[i],ra[i],rb[i]])};}
  return null;
}
