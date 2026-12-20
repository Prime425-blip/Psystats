// RFC 4180-style quoted fields, plus semicolon and tab delimiters.
export function parseCSV(text, delimiter) {
  text=text.replace(/^\uFEFF/,'');
  if(!delimiter){
    const header=text.split(/\r?\n/,1)[0]||'';
    const choices=[',',';','\t']; const count=d=>{let q=false,n=0;for(let i=0;i<header.length;i++){if(header[i]==='"'){if(q&&header[i+1]==='"')i++;else q=!q;}else if(!q&&header[i]===d)n++;}return n;};
    delimiter=choices.sort((a,b)=>count(b)-count(a))[0];
  }
  const rows=[]; let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=c;}
    else if(c==='"'&&field==='')quoted=true;
    else if(c===delimiter){row.push(field);field='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(v=>v.trim()))rows.push(row);row=[];field='';}
    else field+=c;
  }
  if(quoted)throw new Error('CSV contains an unclosed quoted field.');
  row.push(field);if(row.some(v=>v.trim()))rows.push(row);
  if(rows.length<2)throw new Error('CSV needs a header row and at least one data row.');
  const headers=rows.shift();
  if(rows.some(r=>r.length!==headers.length))throw new Error('CSV rows must contain the same number of columns.');
  return {headers,rows,delimiter};
}
export function csvNumber(cell,decimal='.') {
  const s=cell.trim();if(s==='')return null;
  const normalized=decimal===','?s.replace(',','.'):s;
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)||!Number.isFinite(Number(normalized)))throw new Error(`Invalid numeric cell: "${s}"`);
  if(decimal===','&&s.includes('.'))throw new Error('Check the decimal separator; thousands separators are not supported.');
  return Number(normalized);
}
