/** Build npm tarball, install into a fresh offline consumer and execute its public API. */
import {mkdtemp,writeFile,readFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=await mkdtemp(join(tmpdir(),'psystats-package-'));
const npm=process.platform==='win32'?'npm.cmd':'npm';
const options={encoding:'utf8',shell:process.platform==='win32',stdio:['ignore','pipe','pipe']};
try{
 const packed=JSON.parse(execFileSync(npm,['pack','--json','--pack-destination',dir],{...options,cwd:root}))[0];
 const archive=join(dir,packed.filename);
 const files=packed.files.map(v=>v.path);
 for(const required of ['LICENSE','package.json','library.mjs','index.d.ts','tools/verify-passport.mjs'])if(!files.includes(required))throw Error('Missing package file: '+required);
 if(files.some(p=>p.startsWith('.github/')||p.startsWith('tests/')||p.endsWith('.zip')))throw Error('Unexpected packaged files');
 await writeFile(join(dir,'package.json'),JSON.stringify({name:'psystats-consumer-test',version:'1.0.0',private:true,type:'module'}));
 execFileSync(npm,['install','--offline','--ignore-scripts','--no-audit','--no-fund',archive],{...options,cwd:dir});
 await writeFile(join(dir,'smoke.mjs'),`import assert from 'node:assert/strict'; import {mannWhitney,makePassport,verifyPassport} from 'psystats-reproducible'; const r=mannWhitney([1,2,3],[4,5,6]);assert.equal(r.u1,0);assert.equal(r.p,.1);const p=await makePassport({method:'mw',a:[1,2,3],b:[4,5,6],alpha:.05,confidence:.95});assert.ok((await verifyPassport(p)).reproduced);console.log('Clean install: public ESM API and passport replay passed.');`);
 console.log(execFileSync(process.execPath,['smoke.mjs'],{encoding:'utf8',cwd:dir}).trim());
 const installed=join(dir,'node_modules','psystats-reproducible');
 const pkg=JSON.parse(await readFile(join(installed,'package.json'),'utf8'));
 if(pkg.private===true)throw Error('Package unexpectedly marked private.');
 const binary=pkg.bin['psystats-verify'];await access(join(dir,'node_modules','.bin',process.platform==='win32'?'psystats-verify.cmd':'psystats-verify'));
 const cli=execFileSync(process.execPath,[join(installed,binary),join(installed,'examples','mann-whitney-passport.json')],{cwd:dir,encoding:'utf8'});
 if(!cli.includes('VERIFIED:'))throw Error('Command-line package verification failed.');
 console.log('Clean install: CLI and bundled reference passport verified.');
 console.log('Packed '+files.length+' whitelisted release files.');
}finally{await rm(dir,{recursive:true,force:true});}
