#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {verifyPassport} from '../passport.mjs';
const filepath=process.argv[2];
if(!filepath){console.error('Usage: npm run verify -- path/to/passport.json');process.exitCode=2;}
else try{
  const body=await readFile(filepath,'utf8');
  if(Buffer.byteLength(body,'utf8')>5_000_000)throw new Error('Passport exceeds 5 MB.');
  const result=await verifyPassport(JSON.parse(body));
  if(!result.reproduced){console.error('Verification failed:',result.reason);process.exitCode=1;}
  else console.log('VERIFIED: SHA-256 '+result.sha256+'\nRecomputed results match.\n'+JSON.stringify(result.result,null,2));
}catch(error){console.error('Verification failed:',error.message);process.exitCode=1;}
