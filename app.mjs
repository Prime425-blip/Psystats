import {VERSION,methods,runAnalysis,stepsFor,auditRows,MAX_OBSERVATIONS} from './analysis.mjs';
import {parseCSV,csvNumber,profileCSV} from './csv.mjs';
import {makePassport,verifyPassport} from './passport.mjs';
import {strings,labels,hypotheses} from './i18n.mjs';
const $=id=>document.getElementById(id);
let lang=navigator.language.startsWith('de')?'de':'en',csvText='',parsed=null,current=null,lastText='',verification=null,provenance=null;
const tr=k=>strings[lang][k]??k;
const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
function fmt(v,k){
  if(v===null)return '—';if(Array.isArray(v))return v.length?v.map(x=>fmt(x)).join(', '):tr('noMode');
  if(typeof v!=='number')return String(v);
  if(k==='confidence')return (v*100)+'%';
  if(v!==0&&Math.abs(v)<.0001)return v.toExponential(3);
  return new Intl.NumberFormat(lang,{maximumSignificantDigits:6,useGrouping:false}).format(v);
}
function translatedResultText(v){
  const map={'Exact rank distribution':'rankExact','Normal approximation (tie and continuity corrected)':'rankApprox','Exact permutation test (absolute rho)':'spearmanExact','Asymptotic t approximation':'spearmanApprox','Small samples and/or ties: the approximate p-value may be imprecise. Consider a permutation test.':'smallSample','All values are identical.':'allSame','The p-value is approximate; for small or tied samples prefer a permutation test.':'spearmanWarning'};
  return map[v]?tr(map[v]):String(v);
}
function updateLabels(){
  const m=methods[$('analysis').value];
  $('methodInfo').textContent=m.info[lang];$('second').hidden=!m.two;
  $('labelA').textContent=tr(m.correlation?'variableX':m.pair?'pairedA':m.two?'groupA':'sampleA');
  $('labelB').textContent=tr(m.correlation?'variableY':m.pair?'pairedB':m.two?'groupB':'sampleB');
  $('alphaBox').hidden=!m.test;$('confidenceBox').hidden=!m.conf;$('csvSecond').hidden=!m.two;
  $('csvInfo').textContent=tr(m.pair?'csvPair':'csvIndependent');
}
function setLanguage(next){
  lang=next;document.documentElement.lang=lang;$('lang').value=lang;
  document.title=lang==='de'?'PsyStats – Reproduzierbare Statistik':'PsyStats — Reproducible statistics';
  document.querySelectorAll('[data-i]').forEach(e=>e.textContent=tr(e.dataset.i));
  const previous=$('analysis').value||'describe';$('analysis').replaceChildren();
  for(const [k,m] of Object.entries(methods)){const o=element('option','',m.name[lang]);o.value=k;$('analysis').append(o);}
  $('analysis').value=previous;updateLabels();recommend();
  if(current)render();else empty();if(verification)showVerification(verification);showQuality();
}
function empty(){
  $('result').replaceChildren(element('div','empty',tr('empty')));$('chart').replaceChildren();$('audit').hidden=true;$('exportBox').hidden=true;$('copy').disabled=true;lastText='';
}
function invalidate(){
  current=null;verification=null;$('verification').hidden=true;$('error').textContent='';empty();
}
function values(text){
  const tokens=text.trim().split(/\s+/).filter(Boolean);
  if(!tokens.length)throw new Error(lang==='de'?'Gib zuerst numerische Werte ein.':'Enter numeric data first.');
  if(tokens.length>MAX_OBSERVATIONS)throw new Error('Maximum '+MAX_OBSERVATIONS+' observations per sample.');
  return tokens.map(t=>{if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)||!Number.isFinite(Number(t)))throw new Error((lang==='de'?'Ungültiger Wert: ':'Invalid value: ')+t);return Number(t);});
}
function getInput(){
  const method=$('analysis').value,m=methods[method];
  const input={method,a:values($('dataA').value),b:m.two?values($('dataB').value):[],alpha:Number($('alpha').value),confidence:Number($('confidence').value)};if(provenance)input.provenance=provenance;return input;
}
function decision(r,input){
  const a=fmt(input.alpha);
  return lang==='de'?(r.p<=input.alpha?`Bei α = ${a} wird H₀ verworfen: Das Ergebnis ist statistisch signifikant.`:`Bei α = ${a} wird H₀ nicht verworfen. Es gibt nicht genügend Evidenz für H₁; das beweist H₀ nicht.`):(r.p<=input.alpha?`At α = ${a}, reject H₀: the two-sided test is statistically significant.`:`At α = ${a}, fail to reject H₀: insufficient evidence for H₁. This does not establish that H₀ is true.`);
}
function note(text,warn=false){$('result').append(element('div','note'+(warn?' warn':''),text));}
function run(){
  try{const input=getInput(),result=runAnalysis(input);current={input,result};verification=null;$('verification').hidden=true;$('error').textContent='';render();}
  catch(e){invalidate();$('error').textContent=e.message;}
}
function render(){
  const {input,result:r}=current,m=methods[input.method];$('result').replaceChildren();
  const metrics=element('div','metrics'),lines=[m.name[lang]];
  for(const [k,v] of Object.entries(r)){
    if(!labels[lang][k]||v===null&&k==='z')continue;
    const card=element('div','metric');card.append(element('span','',labels[lang][k]),element('strong','',fmt(v,k)));metrics.append(card);lines.push(labels[lang][k]+': '+fmt(v,k));
  }
  $('result').append(metrics);
  if(m.test){const h=hypotheses[lang][input.method];note('H₀: '+h[0]+'\nH₁: '+h[1]);lines.push('H₀: '+h[0],'H₁: '+h[1]);const d=decision(r,input);note(d);lines.push(d);}
  if(r.method){const line=tr('methodUsed')+': '+translatedResultText(r.method);note(line);lines.push(line);}
  if(r.warning){const line=tr('warning')+': '+translatedResultText(r.warning);note(line,true);lines.push(line);}
  note(m.info[lang]);lines.push(tr('assumptions')+': '+m.info[lang]);
  if(input.method==='ci')note(lang==='de'?'Bei wiederholter Stichprobenziehung überdecken so berechnete Intervalle den wahren Mittelwert mit der gewählten Konfidenzrate, sofern die Voraussetzungen erfüllt sind.':'Over repeated sampling, intervals constructed by this method cover the true mean at the selected confidence rate, under the assumptions.');
  if(input.provenance){const text=provenanceText(input.provenance);note(text);lines.push(text);}
  lastText=lines.join('\n');$('copy').disabled=false;$('exportBox').hidden=false;
  renderChart(input);renderAudit(input,r);
}
function renderAudit(input,r){
  $('audit').hidden=false;$('steps').replaceChildren();
  for(const [i,s] of stepsFor(input,r,lang).entries()){const line=element('div','step');line.append(element('span','step-number',String(i+1)),element('span','',s));$('steps').append(line);}
  $('auditTable').replaceChildren();
  const table=auditRows(input);if(!table)return;
  const wrapper=element('div','audit-scroll'),t=element('table'),head=element('thead'),hr=element('tr');
  for(const s of (lang==='de'?table.headersDe:table.headers))hr.append(element('th','',s));head.append(hr);t.append(head);
  const body=element('tbody');for(const row of table.rows.slice(0,200)){const trr=element('tr');for(const v of row)trr.append(element('td','',fmt(v)));body.append(trr);}t.append(body);wrapper.append(t);$('auditTable').append(wrapper);
  if(table.rows.length>200)$('auditTable').append(element('p','muted',tr('shown')+' 200 '+tr('of')+' '+table.rows.length+' '+tr('rows')));
}
function min(x){return x.reduce((a,b)=>Math.min(a,b),Infinity)}
function max(x){return x.reduce((a,b)=>Math.max(a,b),-Infinity)}
function renderChart(input){
  const {a,b,method}=input,m=methods[method],out=$('chart');out.replaceChildren();
  if(m.correlation){
    out.append(element('h3','',tr('scatter')));
    const c=element('canvas','scatter');c.width=640;c.height=300;c.setAttribute('role','img');c.setAttribute('aria-label',tr('scatter'));out.append(c);
    const ctx=c.getContext('2d');if(!ctx)return;
    const x0=min(a),x1=max(a),y0=min(b),y1=max(b),pad=40,xscale=v=>pad+(v-x0)/(x1-x0||1)*(c.width-2*pad),yscale=v=>c.height-pad-(v-y0)/(y1-y0||1)*(c.height-2*pad);
    ctx.strokeStyle='#c9d6e5';ctx.lineWidth=1;for(let i=0;i<5;i++){const y=pad+i*(c.height-2*pad)/4;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(c.width-pad,y);ctx.stroke();}
    ctx.fillStyle='#4e697d';ctx.font='12px system-ui';ctx.fillText('X '+fmt(x0),pad,c.height-13);ctx.fillText(fmt(x1),c.width-pad-35,c.height-13);ctx.fillText('Y '+fmt(y1),5,pad);ctx.fillText(fmt(y0),5,c.height-pad);
    ctx.fillStyle='rgba(24,93,105,.65)';for(let i=0;i<a.length;i++){ctx.beginPath();ctx.arc(xscale(a[i]),yscale(b[i]),a.length>100?2:4.5,0,Math.PI*2);ctx.fill();}return;
  }
  out.append(element('h3','',tr('chart')));
  const low=Math.min(min(a),m.two?min(b):Infinity),high=Math.max(max(a),m.two?max(b):-Infinity),bins=high===low?1:Math.max(3,Math.min(14,Math.ceil(Math.sqrt(a.length+(m.two?b.length:0)))));
  const count=arr=>{let c=Array(bins).fill(0);for(const n of arr)c[high===low?0:Math.min(bins-1,Math.floor((n-low)/(high-low)*bins))]++;return c;};
  const ca=count(a),cb=m.two?count(b):[],peak=Math.max(...ca,...cb,1),chart=element('div','hist');chart.setAttribute('role','img');chart.setAttribute('aria-label',tr('chart')+': A '+ca.join(', ')+(m.two?'; B '+cb.join(', '):''));
  for(let i=0;i<bins;i++){const bin=element('div','hist-bin'),p=element('div','bin');p.style.height=100*ca[i]/peak+'%';p.title='A: '+ca[i];bin.append(p);if(m.two){const q=element('div','bin b');q.style.height=100*cb[i]/peak+'%';q.title='B: '+cb[i];bin.append(q);}chart.append(bin);}
  out.append(chart);const ticks=element('div','chart-labels');ticks.append(element('span','',fmt(low)),element('span','',fmt(high)));out.append(ticks);
  if(m.two){const legend=element('div','legend');for(const [g,c] of [['A',''],['B',' b']]){const e=element('span');e.append(element('i','dot'+c),document.createTextNode(g));legend.append(e);}out.append(legend);}
}
function recommend(){
  const goal=$('goal').value,compare=goal==='compare',correlate=goal==='correlate';$('designBox').hidden=!compare;$('scaleBox').hidden=!(compare||correlate);
  const rank=$('scale').value==='rank',pair=$('design').value==='pair';
  let key=goal==='summary'?'describe':goal==='estimate'?'ci':correlate?(rank?'spearman':'pearson'):(pair?(rank?null:'paired'):(rank?'mw':'welch'));
  $('applyGuide').disabled=!key;$('applyGuide').dataset.method=key??'';
  $('recommendation').textContent=key?tr('choose')+' '+methods[key].name[lang]+'. '+tr('guideNote'):tr('unsupported');
}
function refreshCSV(){
  if(!csvText)return;const s=$('delimiter').value;parsed=null;$('csvOptions').hidden=true;$('quality').replaceChildren();parsed=parseCSV(csvText,s==='auto'?undefined:s==='tab'?'\t':s);
  ['colA','colB'].forEach((id,j)=>{$(id).replaceChildren();parsed.headers.forEach((v,i)=>{const o=element('option','',v.trim()||'Column '+(i+1));o.value=i;$(id).append(o);});$(id).selectedIndex=Math.min(j,parsed.headers.length-1);});$('csvOptions').hidden=false;showQuality();
}
function selectedProfile(){
  if(!parsed)return null;
  const m=methods[$('analysis').value],a=Number($('colA').value),b=Number($('colB').value);
  return profileCSV(parsed,m.two?[a,b]:[a],$('decimal').value);
}
function showQuality(){
  const q=$('quality');q.replaceChildren();if(!parsed)return;
  try{
    const p=selectedProfile();q.append(element('h4','',tr('quality')),element('p','',tr('totalRows')+': '+p.rows+' · '+tr('duplicates')+': '+p.duplicates));
    const table=element('table'),head=element('thead'),row=element('tr');for(const k of ['column','observed','missing','invalid'])row.append(element('th','',tr(k)));head.append(row);table.append(head);
    const body=element('tbody');for(const c of p.columns){const r=element('tr');for(const v of [parsed.headers[c.index]||String(c.index+1),c.observed,c.missing,c.invalid])r.append(element('td','',String(v)));body.append(r);}table.append(body);q.append(table);
    if(methods[$('analysis').value].pair)q.append(element('p','',tr('completePairs')+': '+p.completePairs+' · '+tr('incompletePairs')+': '+p.incompletePairs+' · '+tr('invalidPairs')+': '+p.invalidPairs));
    if(p.duplicates)q.append(element('p','muted',tr('qualityWarning')));
  }catch(e){q.append(element('p','',e.message));}
}
function provenanceText(p){
  const summary=tr('importAudit')+': '+tr('totalRows')+' '+p.rows+', '+tr('duplicates')+' '+p.duplicates+'.';
  const details=p.columns.map((c,i)=>String.fromCharCode(65+i)+': '+tr('observed')+' '+c.observed+', '+tr('missing')+' '+c.missing+', '+tr('invalid')+' '+c.invalid).join('; ');
  return summary+' '+details+'. '+(p.paired?tr('completePairs')+' '+p.completePairs+', '+tr('incompletePairs')+' '+p.incompletePairs+'. ':'')+tr('importAuditNote');
}
function download(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type})),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function report(){
  const {input,result}=current,m=methods[input.method],steps=stepsFor(input,result,lang),line=lang==='de'?'Signifikanzniveau':'Significance level';
  return '# PsyStats '+tr('report')+'\n\n**'+m.name[lang]+'** · v'+VERSION+'\n\n'+tr('noData')+'\n\n'+(m.test?line+' α = '+input.alpha+'\n\n':'')+'## '+tr('results')+'\n\n'+lastText.split('\n').slice(1).map(s=>'- '+s).join('\n')+'\n\n## '+tr('audit')+'\n\n'+steps.map((s,i)=>(i+1)+'. '+s).join('\n')+'\n\n'+tr('footer')+'\n\nhttps://github.com/Prime425-blip/Psystats\n';
}
function showVerification(v){
  const e=$('verification');e.hidden=false;e.classList.toggle('failure',!v.reproduced);
  e.textContent=v.reproduced?tr('verified')+' '+tr('checksum')+': '+v.sha256:v.reason==='checksum'?tr('badChecksum'):v.reason==='version'?tr('badVersion'):tr('badResult');
}
function ensureValue(id,value){
  let option=[...$(id).options].find(o=>Number(o.value)===value);if(!option){option=element('option','',id==='confidence'?fmt(value,'confidence'):String(value));option.value=String(value);$(id).append(option);}$(id).value=option.value;
}
$('lang').addEventListener('change',()=>setLanguage($('lang').value));
$('analysis').addEventListener('change',()=>{provenance=null;updateLabels();invalidate();showQuality();});
for(const id of ['alpha','confidence'])$(id).addEventListener('input',invalidate);
for(const id of ['dataA','dataB'])$(id).addEventListener('input',()=>{provenance=null;invalidate();});
for(const id of ['goal','design','scale'])$(id).addEventListener('change',recommend);
$('applyGuide').addEventListener('click',()=>{$('analysis').value=$('applyGuide').dataset.method;provenance=null;updateLabels();invalidate();showQuality();});
$('run').addEventListener('click',run);
$('example').addEventListener('click',()=>{provenance=null;const ex=methods[$('analysis').value].example;$('dataA').value=ex[0].split(' ').join('\n');$('dataB').value=(ex[1]||'').split(' ').join('\n');run();});
$('file').addEventListener('change',async()=>{try{const file=$('file').files[0];if(!file)return;parsed=null;csvText='';$('csvOptions').hidden=true;$('quality').replaceChildren();if(file.size>5_000_000)throw new Error('Choose a CSV smaller than 5 MB.');csvText=await file.text();refreshCSV();$('error').textContent='';}catch(e){$('error').textContent=e.message;}});
$('delimiter').addEventListener('change',()=>{try{refreshCSV();$('error').textContent='';}catch(e){$('error').textContent=e.message;}});
for(const id of ['colA','colB','decimal'])$(id).addEventListener('change',showQuality);
$('loadCols').addEventListener('click',()=>{try{
  if(!parsed)throw new Error('Choose a CSV file first.');
  const m=methods[$('analysis').value],ca=Number($('colA').value),cb=Number($('colB').value),d=$('decimal').value;
  if(m.two&&ca===cb)throw new Error('Choose two different numeric columns.');
  const a=[],b=[];for(const row of parsed.rows){const x=csvNumber(row[ca],d),y=m.two?csvNumber(row[cb],d):null;if(m.pair){if(x!==null&&y!==null){a.push(x);b.push(y);}}else{if(x!==null)a.push(x);if(y!==null)b.push(y);}}
  $('dataA').value=a.join('\n');$('dataB').value=b.join('\n');provenance={...selectedProfile(),paired:!!m.pair};invalidate();
  $('csvInfo').textContent=tr(m.pair?'csvPair':'csvIndependent')+' nA = '+a.length+(m.two?', nB = '+b.length:'');
}catch(e){$('error').textContent=e.message;}});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(lastText);$('copy').textContent=tr('copied');setTimeout(()=>$('copy').textContent=tr('copy'),1500);}catch{$('error').textContent=tr('clipboard');}});
$('exportReport').addEventListener('click',()=>{if(current)download('psystats-report.md',report(),'text/markdown;charset=utf-8');});
$('exportPass').addEventListener('click',async()=>{if(!current)return;try{const p=await makePassport(current.input);download('psystats-analysis-passport.json',JSON.stringify(p,null,2),'application/json');}catch(e){$('error').textContent=e.message;}});
$('importPass').addEventListener('click',()=>$('passFile').click());
async function loadPassport(raw){
  const v=await verifyPassport(raw);
  if(v.reproduced){$('analysis').value=v.input.method;$('dataA').value=v.input.a.join('\n');$('dataB').value=v.input.b.join('\n');ensureValue('alpha',v.input.alpha);ensureValue('confidence',v.input.confidence);provenance=v.input.provenance??null;updateLabels();current={input:v.input,result:v.result};$('error').textContent='';render();}
  verification=v;showVerification(v);showQuality();
}
$('passFile').addEventListener('change',async()=>{try{
  const file=$('passFile').files[0];if(!file)return;if(file.size>5_000_000)throw new Error(tr('rawLimit'));
  await loadPassport(JSON.parse(await file.text()));
}catch(e){$('error').textContent=e.message;}finally{$('passFile').value='';}});
$('tryPass').addEventListener('click',async()=>{try{const response=await fetch('./examples/mann-whitney-passport.json');if(!response.ok)throw new Error('Demo passport could not be loaded.');await loadPassport(await response.json());}catch(e){$('error').textContent=e.message;}});
setLanguage(lang);
