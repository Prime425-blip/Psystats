// Run from the repository root with: npm run example
import {runAnalysis,makePassport,verifyPassport,stepsFor} from 'psystats-reproducible';

const input={method:'mw',a:[3,4,5,5,6,7,8,9],b:[6,7,8,9,10,11,12,13],alpha:.05,confidence:.95};
const result=runAnalysis(input);
console.log('U:',result.u,'two-sided p:',result.p);
console.log(stepsFor(input,result,'en').join('\n'));
const passport=await makePassport(input);
console.log('Replay:',(await verifyPassport(passport)).reproduced,'SHA-256:',passport.sha256);
