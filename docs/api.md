# Public JavaScript API

PsyStats is designed as a dependency-free ECMAScript module library for Node.js 20+ and modern browsers. The web application and reusable library share the same engine, so example analyses can be repeated without a hosted service.

The proposed npm package is `psystats-reproducible`. Until published to the public npm registry, install a locally packed tarball or clone the repository. The name is not a claim that the package is already published.

## Develop and verify

```sh
npm test
npm run example
npm pack
```

If a package tarball has been created:

```sh
npm install ./psystats-reproducible-0.2.0.tgz
```

After the updated source is available on GitHub, a consumer can also install from the repository without waiting for public npm publication:

```sh
npm install github:Prime425-blip/Psystats
```

For reproducible projects, pin a reviewed release or commit rather than a moving branch.

Then use ESM:

```js
import { runAnalysis, stepsFor, makePassport, verifyPassport } from 'psystats-reproducible';

const input = {
  method: 'mw',
  a: [3, 4, 5, 5, 6, 7, 8, 9],
  b: [6, 7, 8, 9, 10, 11, 12, 13],
  alpha: 0.05,
  confidence: 0.95
};
const result = runAnalysis(input);
console.log(result.u1, result.u2, result.p);
console.log(stepsFor(input, result, 'en'));
const passport = await makePassport(input);
console.log((await verifyPassport(passport)).reproduced);
```

The packaged binary `psystats-verify path/to/passport.json` verifies an exported passport by recalculation. It returns nonzero on errors, version mismatch, checksum mismatch, or altered results.

## Methods and utility functions

- `describe(a)`, `meanCI(a, confidence)`
- `welchT(a, b, confidence)`, `pairedT(a, b, confidence)`
- `mannWhitney(a, b)`, `pearson(a, b)`, `spearman(a, b)`
- `rankValues(values)`, `rankAudit(a, b)`
- `runAnalysis(input)`: validated dispatcher with a 20,000-observation per-sample limit and finite-output checks
- `stepsFor(input, result, 'en' | 'de')`, `auditRows(input)`
- `parseCSV(text, delimiter?)`, `csvNumber(cell, decimal?)`, `profileCSV(parsed, columns, decimal?)`
- `makePassport(input)`, `verifyPassport(passport)`, `checksum(value)`, `canonicalJSON(value)`

TypeScript declarations describe the ESM exports and typed results. Consumers should prefer the validated dispatcher for end-user data; lower-level methods expose numerical primitives and may require caller-side size and value-range checks. The TypeScript declarations describe the API but are not a runtime guarantee.

The analysis passport uses SHA-256 via Web Crypto and therefore requires a secure browser context (HTTPS or localhost) or compatible Node runtime. Never publish sensitive participant data in exported passports. The numerical limitations and inference assumptions are documented in [validation.md](validation.md).
