/** Pure numerical statistics. All hypothesis tests are two-sided. */
function numeric(values, min = 1) {
  if (!Array.isArray(values) || values.length < min || values.some(v => typeof v !== 'number' || !Number.isFinite(v)))
    throw new Error(`Enter at least ${min} finite numeric values.`);
  return values;
}
const sum = x => x.reduce((s, v) => s + v, 0);
const mean = x => sum(x) / x.length;
function variance(x) {
  const m = mean(x);
  return sum(x.map(v => (v - m) ** 2)) / (x.length - 1);
}
function quantileSorted(x,p) {
  const i = (x.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return x[lo] + (x[hi] - x[lo]) * (i-lo);
}
export function describe(x) {
  numeric(x);
  const a = [...x].sort((a,b) => a-b), n = a.length;
  const counts = new Map();
  for (const v of a) counts.set(v, (counts.get(v)||0)+1);
  const maxFreq = [...counts.values()].reduce((m,v)=>Math.max(m,v),0);
  return {n, mean: mean(a), median: quantileSorted(a,.5), sd: n>1?Math.sqrt(variance(a)):null,
    variance:n>1?variance(a):null, min:a[0], q1:quantileSorted(a,.25), q3:quantileSorted(a,.75),
    max:a[n-1], range:a[n-1]-a[0], modes:maxFreq>1?[...counts].filter(([,v])=>v===maxFreq).map(([v])=>v):[]};
}
function logGamma(z) {
  const p=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(z<.5) return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGamma(1-z);
  z--; let x=.99999999999980993;
  p.forEach((v,i)=>x+=v/(z+i+1));
  const t=z+p.length-.5;
  return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);
}
function betaFraction(a,b,x) {
  const tiny=1e-300, eps=3e-14;
  let c=1, d=1-(a+b)*x/(a+1);
  if(Math.abs(d)<tiny)d=tiny;
  d=1/d; let h=d;
  for(let m=1;m<=300;m++){
    const m2=2*m;
    let aa=m*(b-m)*x/((a+m2-1)*(a+m2));
    d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;
    c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;
    d=1/d;h*=d*c;
    aa=-(a+m)*(a+b+m)*x/((a+m2)*(a+m2+1));
    d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;
    c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;
    d=1/d;const delta=d*c;h*=delta;
    if(Math.abs(delta-1)<eps) return h;
  }
  throw new Error('Numerical integration did not converge.');
}
function ibeta(x,a,b) {
  if(x<=0)return 0;if(x>=1)return 1;
  const f=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log1p(-x));
  return x<(a+1)/(a+b+2)?f*betaFraction(a,b,x)/a:1-f*betaFraction(b,a,1-x)/b;
}
function tP(t,df) {
  if(!Number.isFinite(t))return 0;
  return Math.max(0,Math.min(1,ibeta(df/(df+t*t),df/2,.5)));
}
function tQuantile(conf,df) {
  let lo=0, hi=1;
  const alpha=1-conf;
  while(tP(hi,df)>alpha && hi<1e10)hi*=2;
  for(let i=0;i<80;i++){const mid=(lo+hi)/2;if(tP(mid,df)>alpha)lo=mid;else hi=mid;}
  return (lo+hi)/2;
}
export function meanCI(x,confidence=.95) {
  numeric(x,2);
  if(!(confidence>0&&confidence<1))throw new Error('Confidence must be between 0 and 1.');
  const m=mean(x), df=x.length-1, se=Math.sqrt(variance(x)/x.length), critical=tQuantile(confidence,df), margin=critical*se;
  return {n:x.length, mean:m, df,se,confidence,critical,margin,lower:m-margin,upper:m+margin};
}
export function welchT(a,b,confidence=.95) {
  numeric(a,2);numeric(b,2);
  if(!(confidence>0&&confidence<1))throw new Error('Confidence must be between 0 and 1.');
  const ma=mean(a),mb=mean(b),va=variance(a)/a.length,vb=variance(b)/b.length;
  const se=Math.sqrt(va+vb);
  if(se===0)throw new Error('Welch’s test is undefined when both sample variances are zero.');
  const df=(va+vb)**2/(va**2/(a.length-1)+vb**2/(b.length-1));
  const difference=ma-mb,t=difference/se,margin=tQuantile(confidence,df)*se;
  const pooledSD=Math.sqrt(((a.length-1)*variance(a)+(b.length-1)*variance(b))/(a.length+b.length-2));
  const cohenD=pooledSD>0?difference/pooledSD:null;
  const g=cohenD===null?null:cohenD*(1-3/(4*(a.length+b.length-2)-1));
  return {n1:a.length,n2:b.length,mean1:ma,mean2:mb,difference,t,df,p:tP(t,df),confidence,lower:difference-margin,upper:difference+margin,cohenD,hedgesG:g};
}
function normalTail(x) {
  // Numerical Recipes approximation of erfc; absolute error below ~1.2e-7.
  const z=Math.abs(x)/Math.SQRT2,t=1/(1+.5*z);
  const e=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
  return x>=0?e/2:1-e/2;
}
function exactU(n1,n2,u) {
  const n=n1+n2,k=Math.min(n1,n2),maxSum=k*(2*n-k+1)/2;
  const dp=Array.from({length:k+1},()=>new Float64Array(maxSum+1));dp[0][0]=1;
  for(let r=1;r<=n;r++)for(let j=Math.min(r,k);j>=1;j--)for(let s=maxSum;s>=r;s--)dp[j][s]+=dp[j-1][s-r];
  const limit=k*(k+1)/2+u;
  let tail=0,total=0;
  for(let s=0;s<=maxSum;s++){total+=dp[k][s];if(s<=limit)tail+=dp[k][s];}
  return Math.min(1,2*tail/total);
}
export function mannWhitney(a,b) {
  numeric(a);numeric(b);
  const n1=a.length,n2=b.length,n=n1+n2, pooled=[...a.map(v=>({v,g:1})),...b.map(v=>({v,g:2}))].sort((a,b)=>a.v-b.v);
  let r1=0,r2=0,tieTerm=0,hasTies=false;
  for(let i=0;i<n;){
    let j=i+1;while(j<n&&pooled[j].v===pooled[i].v)j++;
    const rank=(i+1+j)/2,k=j-i;
    if(k>1){hasTies=true;tieTerm+=k**3-k;}
    for(let q=i;q<j;q++)if(pooled[q].g===1)r1+=rank;else r2+=rank;
    i=j;
  }
  const u1=r1-n1*(n1+1)/2,u2=r2-n2*(n2+1)/2,u=Math.min(u1,u2);
  let p,method,z=null,warning=null;
  if(!hasTies&&Math.min(n1,n2)<=8&&n<=60){p=exactU(n1,n2,u);method='Exact rank distribution';}
  else{
    const sd=Math.sqrt(n1*n2/12*(n+1-tieTerm/(n*(n-1))));
    z=sd===0?0:Math.max(0,(Math.abs(u1-n1*n2/2)-.5)/sd);
    p=Math.min(1,2*normalTail(z));method='Normal approximation (tie and continuity corrected)';
    if(Math.min(n1,n2)<10)warning='Small samples and/or ties: the approximate p-value may be imprecise. Consider a permutation test.';
    if(sd===0){p=1;warning='All values are identical.';}
  }
  return {n1,n2,rankSum1:r1,rankSum2:r2,u1,u2,u,rankBiserial:2*u1/(n1*n2)-1,z,p,method,warning};
}
export function pearson(x,y) {
  numeric(x,3);numeric(y,3);
  if(x.length!==y.length)throw new Error('Paired observations require equal sample lengths.');
  const mx=mean(x),my=mean(y),dx=x.map(v=>v-mx),dy=y.map(v=>v-my);
  const denominator=Math.sqrt(sum(dx.map(v=>v*v))*sum(dy.map(v=>v*v)));
  if(denominator===0)throw new Error('Correlation is undefined for a constant variable.');
  const r=Math.max(-1,Math.min(1,sum(dx.map((v,i)=>v*dy[i]))/denominator)),df=x.length-2;
  const t=Math.abs(r)===1?Math.sign(r)*Infinity:r*Math.sqrt(df/(1-r*r));
  return {n:x.length,r,rSquared:r*r,df,p:tP(t,df)};
}

/** Paired-samples t test; signs and differences are explicitly A minus B. */
export function pairedT(a,b,confidence=.95) {
  numeric(a,2);numeric(b,2);
  if(a.length!==b.length)throw new Error('Paired observations require equal sample lengths.');
  const differences=a.map((v,i)=>v-b[i]);const ci=meanCI(differences,confidence);
  const sd=Math.sqrt(variance(differences));
  if(sd===0)throw new Error('Paired t-test is undefined when all paired differences are identical.');
  const t=ci.mean/ci.se;
  return {n:a.length,mean1:mean(a),mean2:mean(b),difference:ci.mean,sdDifference:sd,se:ci.se,t,df:ci.df,p:tP(t,ci.df),confidence,lower:ci.lower,upper:ci.upper,cohenDz:ci.mean/sd};
}
/** Assign average ranks, preserving each original observation's index. */
export function rankValues(values){
  numeric(values);
  const sorted=values.map((v,index)=>({v,index})).sort((a,b)=>a.v-b.v);
  const ranks=new Array(values.length);
  for(let i=0;i<sorted.length;){
    let j=i+1;while(j<sorted.length&&sorted[j].v===sorted[i].v)j++;
    const rank=(i+1+j)/2;
    for(let k=i;k<j;k++)ranks[sorted[k].index]=rank;
    i=j;
  }
  return ranks;
}
export function rankAudit(a,b) {
  numeric(a);numeric(b);
  return rankValues([...a,...b]).map((rank,i)=>({group:i<a.length?'A':'B',index:i<a.length?i+1:i-a.length+1,value:i<a.length?a[i]:b[i-a.length],rank})).sort((a,b)=>a.rank-b.rank||a.group.localeCompare(b.group)||a.index-b.index);
}
/** Spearman rho with exact permutation p for <=8 pairs (absolute statistic).
 * Larger samples use a t approximation and are explicitly marked as such. */
export function spearman(x,y){
  numeric(x,3);numeric(y,3);
  if(x.length!==y.length)throw new Error('Paired observations require equal sample lengths.');
  const a=rankValues(x),b=rankValues(y),base=pearson(a,b),n=a.length;
  let p=base.p,method='Asymptotic t approximation',warning='The p-value is approximate; for small or tied samples prefer a permutation test.';
  if(n<=8){
    const ma=mean(a),mb=mean(b),dx=a.map(v=>v-ma),dy=b.map(v=>v-mb);
    const denominator=Math.sqrt(sum(dx.map(v=>v*v))*sum(dy.map(v=>v*v)));
    const cutoff=Math.abs(base.r)-1e-12;let count=0,total=0;
    function permute(i){
      if(i===n){const r=sum(dx.map((v,j)=>v*dy[j]))/denominator;if(Math.abs(r)>=cutoff)count++;total++;return;}
      for(let j=i;j<n;j++){[dy[i],dy[j]]=[dy[j],dy[i]];permute(i+1);[dy[i],dy[j]]=[dy[j],dy[i]];}
    }
    permute(0);p=count/total;method='Exact permutation test (absolute rho)';warning=null;
  }
  return {n,rho:base.r,p,method,warning};
}
