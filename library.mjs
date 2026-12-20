/** Public, dependency-free ESM API. The browser uses the same numerical engine. */
export {describe,meanCI,welchT,mannWhitney,pearson,pairedT,spearman,rankValues,rankAudit} from './stats.mjs';
export {runAnalysis,stepsFor,auditRows,VERSION,MAX_OBSERVATIONS,methods} from './analysis.mjs';
export {parseCSV,csvNumber,profileCSV} from './csv.mjs';
export {makePassport,verifyPassport,checksum,canonicalJSON,FORMAT} from './passport.mjs';
