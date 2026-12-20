# Analysis passport format (v1)

The passport is a JSON object containing:

- format: `psystats-analysis-passport/v1`
- engineVersion: exact analysis-engine version
- input: method identifier, numeric arrays A and B, alpha, confidence and optional CSV-import counts
- result: all numerical outputs, selected calculation method and warnings
- sha256: lowercase SHA-256 hex digest of the canonical payload excluding the sha256 field

The canonical representation recursively sorts object keys, preserves array order, and uses JSON encoding for finite numerical and other primitive values. Browser and Node use Web Crypto SHA-256. A retained passport may be verified in the UI or with `npm run verify -- path/to/passport.json`.

Verification checks the checksum, engine-version compatibility, schema/count consistency, and independently recomputes the outputs. Numerical equality uses 1e-11 absolute plus 1e-10 relative tolerance for floating-point values; text and keys must match. A mismatched engine version is not silently declared reproduced.

The checksum catches accidental edits and corruption, **not authorship or authenticity**. Anyone with access to the data can regenerate a checksum. The recomputation still detects an altered result that is inconsistent with the supplied data and method, within numerical tolerance. It cannot establish that the input observations are genuine, detect analysis selection bias, or certify an uploaded original CSV. Raw-data passports should not be publicly shared when observations are sensitive or participant consent prohibits sharing.

## Reproducible example

[examples/mann-whitney-passport.json](../examples/mann-whitney-passport.json) includes a synthetic independent-groups example with 8 observations per group. It has U1=8, U2=56 and a two-sided p approximately .0132448 using a normal approximation with tie and continuity correction. It is not a real study or evidence of research adoption.

```sh
npm run verify -- examples/mann-whitney-passport.json
```
