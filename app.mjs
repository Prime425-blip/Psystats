import {describe,meanCI,welchT,mannWhitney,pearson} from './stats.mjs';
import {parseCSV,csvNumber} from './csv.mjs';
const $=id=>document.getElementById(id);
const defs={
  describe:{info:'Summarize one sample with central tendency, dispersion and quartiles.',a:'Sample A',example:['12 15 18 21 21 24']},
  ci:{info:'Estimate a population mean from independent observations using Student’s t distribution. Assumes approximately normal data for small samples.',a:'Sample A',conf:true,example:['12 15 18 21 21 24']},
  welch:{info:'Compare independent group means; unequal variances are allowed. Use for approximately normal data or sufficiently large samples.',a:'Group A',b:'Group B',test:true,conf:true,example:['10 12 13 14 15 17 18 20','15 16 17 19 21 22 24 26']},
  mw:{info:'Compare two independent groups using ranks. A location or median interpretation requires similar distribution shapes.',a:'Group A',b:'Group B',test:true,example:['3 4 5 5 6 7 8 9','6 7 8 9 10 11 12 13']},
  pearson:{info:'Measure linear association between paired observations. The significance test assumes independent pairs from a bivariate normal population; correlation does not imply causation.',a:'Variable X',b:'Variable Y',test:true,example:['1 2 3 4 5 6 7 8','2 3 5 4 7 7 8 10']}
};
let csvText='',parsed=null,lastText='';
function showOptions(){
  const d=defs[$('analysis').value];
  $('methodInfo').textContent=d.info;$('labelA').textContent=d.a;
  $('second').hidden=!d.b;$('labelB').textContent=d.b||'Sample B';
  $('alphaBox').hidden=!d.test;$('confidenceBox').hidden=!d.conf;$('csvSecond').hidden=!d.b;
  $('error').textContent='';$('result').replaceChildren();$('chart').replaceChildren();$('copy').disabled=true;lastText='';
  const empty=document.createElement('div');empty.className='empty';empty.textContent='Enter data and run an analysis to see your results.';$('result').append(empty);
}
function values(text){
  const tokens=text.trim().split(/\s+/).filter(Boolean);
  if(!tokens.length)throw new Error('Enter numeric data first.');
  return tokens.map(t=>{if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)||!Number.isFinite(Number(t)))throw new Error(`Invalid value: "${t}"`);return Number(t);});
}
const labels={n:'Sample size',n1:'Size A',n2:'Size B',mean:'Mean',mean1:'Mean A',mean2:'Mean B',median:'Median',sd:'Sample SD',variance:'Sample variance',min:'Minimum',max:'Maximum',q1:'Q1',q3:'Q3',range:'Range',modes:'Mode(s)',df:'Degrees of freedom',se:'Standard error',confidence:'Confidence level',critical:'Critical t',lower:'Lower bound',upper:'Upper bound',margin:'Margin of error',difference:'Mean difference (A − B)',t:'t statistic',p:'Two-sided p',u:'Minimum U',u1:'U₁',u2:'U₂',rankSum1:'Rank sum A',rankSum2:'Rank sum B',rankBiserial:'Rank-biserial r',z:'Continuity-corrected |z|',r:'Pearson r',rSquared:'R²'};
function fmt(v,k){
  if(v===null)return '—';if(Array.isArray(v))return v.length?v.join(', '):'No repeated mode';if(typeof v!=='number')return String(v);
  if(k==='confidence')return (v*100)+'%';
  return v!==0&&Math.abs(v)<.0001?v.toExponential(3):Number(v.toPrecision(6)).toString();
}
function note(text,warn=false){
  const el=document.createElement('div');el.className='note'+(warn?' warn':'');el.textContent=text;$('result').append(el);
}
function histogram(a){
  const el=$('chart');el.replaceChildren();let low=a.reduce((m,v)=>Math.min(m,v),Infinity),high=a.reduce((m,v)=>Math.max(m,v),-Infinity);
  const bins=Math.max(1,Math.min(14,Math.ceil(Math.sqrt(a.length))));const counts=Array(bins).fill(0);
  for(const n of a)counts[high===low?0:Math.min(bins-1,Math.floor((n-low)/(high-low)*bins))]++;
  const h=document.createElement('h3');h.textContent='Sample A distribution';
  const chart=document.createElement('div');chart.className='hist';chart.setAttribute('role','img');chart.setAttribute('aria-label','Histogram of sample A: bin counts '+counts.join(', '));
  for(let i=0;i<bins;i++){const b=document.createElement('div');b.className='bin';b.style.height=(100*counts[i]/Math.max(...counts))+'%';b.title=counts[i]+' observations';chart.append(b);}
  const ticks=document.createElement('div');ticks.className='chart-labels';[low,high].forEach(v=>{const s=document.createElement('span');s.textContent=fmt(v);ticks.append(s);});el.append(h,chart,ticks);
}
function run(){
  try{
    const method=$('analysis').value,d=defs[method],a=values($('dataA').value),b=d.b?values($('dataB').value):null,conf=Number($('confidence').value);
    const result=method==='describe'?describe(a):method==='ci'?meanCI(a,conf):method==='welch'?welchT(a,b,conf):method==='mw'?mannWhitney(a,b):pearson(a,b);
    $('error').textContent='';$('result').replaceChildren();
    const metrics=document.createElement('div');metrics.className='metrics';const lines=[$('analysis').selectedOptions[0].textContent];
    Object.entries(result).filter(([k])=>labels[k]).forEach(([k,v])=>{if(v===null&&k==='z')return;const item=document.createElement('div');item.className='metric';const label=document.createElement('span'),value=document.createElement('strong');label.textContent=labels[k];value.textContent=fmt(v,k);item.append(label,value);metrics.append(item);lines.push(labels[k]+': '+fmt(v,k));});
    $('result').append(metrics);
    if(d.test){const alpha=Number($('alpha').value);const decision=result.p<=alpha?`At α = ${alpha}, reject H₀: the two-sided test is statistically significant.`:`At α = ${alpha}, fail to reject H₀: insufficient evidence for the alternative. This does not establish that H₀ is true.`;note(decision);lines.push(decision);}
    if(result.method){note('Method: '+result.method);lines.push('Method: '+result.method);}
    if(result.warning){note(result.warning,true);lines.push('Warning: '+result.warning);}
    note(d.info);lines.push('Assumptions: '+d.info);if(method==='ci')note('Over repeated sampling, intervals constructed by this method cover the true mean at the selected confidence rate, under the assumptions.');
    lastText=lines.join('\n');$('copy').disabled=false;
    histogram(a);
  }catch(e){$('error').textContent=e.message;$('result').replaceChildren();$('chart').replaceChildren();$('copy').disabled=true;lastText='';}
}
function refreshCSV(){
  if(!csvText)return;const sel=$('delimiter').value;parsed=parseCSV(csvText,sel==='auto'?undefined:sel==='tab'?'\t':sel);
  ['colA','colB'].forEach((id,j)=>{$(id).replaceChildren();parsed.headers.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=v.trim()||'Column '+(i+1);$(id).append(o);});$(id).selectedIndex=Math.min(j,parsed.headers.length-1);});$('csvOptions').hidden=false;
}
$('analysis').addEventListener('change',showOptions);$('run').addEventListener('click',run);
$('example').addEventListener('click',()=>{const ex=defs[$('analysis').value].example;$('dataA').value=ex[0].split(' ').join('\n');$('dataB').value=(ex[1]||'').split(' ').join('\n');run();});
$('file').addEventListener('change',async()=>{try{const file=$('file').files[0];if(!file)return;if(file.size>5_000_000)throw new Error('Choose a CSV file smaller than 5 MB.');csvText=await file.text();refreshCSV();$('error').textContent='';}catch(e){$('error').textContent=e.message;}});
$('delimiter').addEventListener('change',()=>{try{refreshCSV();$('error').textContent='';}catch(e){$('error').textContent=e.message;}});
$('loadCols').addEventListener('click',()=>{try{
  if(!parsed)throw new Error('Choose a CSV file first.');
  const method=$('analysis').value, pair=method==='pearson',second=!!defs[method].b,ca=Number($('colA').value),cb=Number($('colB').value),d=$('decimal').value;
  if(second&&ca===cb)throw new Error('Choose two different numeric columns.');
  let a=[],b=[];for(const row of parsed.rows){const x=csvNumber(row[ca],d),y=second?csvNumber(row[cb],d):null;if(pair){if(x!==null&&y!==null){a.push(x);b.push(y);}}else{if(x!==null)a.push(x);if(y!==null)b.push(y);}}
  $('dataA').value=a.join('\n');$('dataB').value=b.join('\n');$('error').textContent='';
}catch(e){$('error').textContent=e.message;}});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(lastText);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy results',1500);}catch{$('error').textContent='Clipboard unavailable. Select and copy the result text manually.';}});
showOptions();
