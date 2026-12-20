# PsyStats

**Reproducible, explainable statistics for psychology and behavioral-science education.**

[Open the web application](https://prime425-blip.github.io/Psystats/) · [Methods and validation](docs/validation.md) · [Analysis passport format](docs/analysis-passport.md) · [JavaScript API](docs/api.md)

PsyStats is a free, MIT-licensed toolkit that runs in the browser without a backend, account, analytics, or external dependencies. It combines common statistics with transparent calculations, non-destructive CSV data-quality checks, and replayable analysis passports.

**Status:** Early open-source project (v0.2.0). The project welcomes independent numerical review and usability feedback. No claims are made about adoption, uniqueness in the ecosystem, or comprehensive research validation.

## What makes the project useful?

- **Show the work.** For Mann–Whitney, see every pooled observation and average rank, rank sums, both U statistics, and the rank-biserial effect size. Paired t tests show each difference; Spearman shows both sets of ranks.
- **Verify an analysis.** Export a structured analysis passport containing the selected data, method, parameters, engine version, outputs and SHA-256 checksum. Import it to check the checksum and independently recalculate results. A standalone command-line verifier uses the same public numerical engine.
- **Check data before computing.** CSV profiling exposes missing and invalid values, repeated rows, and incomplete pairs. No repeated observation is silently deleted. The optional import audit records counts in the reproducible analysis; it does not authenticate the original CSV.
- **Learn study-design decisions.** A method-selection guide distinguishes independent from paired observations and rank-based from mean-based analyses. Results show assumptions and null/alternative hypotheses rather than equating a non-significant result with proof of no difference.
- **Use locally.** German and English interface, local CSV import, a Markdown result report without raw input data, visualizations, and downloadable passports. Passports intentionally include raw selected observations; only save and share them if permitted.

## Try it

1. Open the web application and click **Verify demo passport** to validate a synthetic Mann–Whitney example and inspect its trace.
2. Select another method, input your own data or use a built-in example, then calculate.
3. Export the passport, import it again, and confirm the recalculated result. Optionally verify the same passport from the command line.

Run locally:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. SHA-256 verification requires HTTPS or localhost. No JavaScript dependencies need installation.

## Reusable JavaScript library

The numerical engine is available as a dependency-free ESM package with a public API, TypeScript declarations, and a standalone passport-verification command. The proposed npm name is `psystats-reproducible`; this repository is being prepared for npm publishing, and a registry listing is not claimed before publication.

See [API documentation](docs/api.md) and [the executable example](examples/library-usage.mjs). Run `npm pack` to produce the distributable tarball and `npm run smoke-package` to exercise a clean consumer installation without network access.

## Methods

| Method | Outputs |
|---|---|
| Descriptive statistics | Mean, median, mode(s), sample variance and SD, range, linearly interpolated quartiles |
| One-sample mean CI | Student t critical value, standard error, lower and upper confidence limits |
| Welch independent-samples t-test | Mean difference, t statistic, Welch–Satterthwaite degrees of freedom, two-sided p, confidence interval, pooled Cohen d and approximate Hedges g |
| Mann–Whitney U | Average ranks for ties, rank sums, both U statistics, rank-biserial correlation (positive means A tends higher), p-value |
| Paired-samples t-test | Mean difference, SD of differences, t, df, p, CI and Cohen d_z |
| Pearson correlation | Coefficient, R², two-sided p-value |
| Spearman correlation | Average ranks, rho, exact permutation p for up to 8 pairs, otherwise labeled t approximation |

All hypothesis tests are two-sided. The guide does not automatically verify study-design or distributional assumptions. See [validation notes](docs/validation.md) for statistical conventions and limitations.

## Data handling and privacy

CSV files must contain a header. Supported separators: comma, semicolon, tab; decimal punctuation is configurable. Missing cells in independent groups are skipped separately. For paired tests and correlations, incomplete rows are excluded as whole pairs. Invalid nonempty cells are flagged and block import. Exact repeated rows are flagged, not automatically removed. No files are transmitted by the app; the only fetch used by the demo button reads a bundled synthetic example. Each sample is limited to 20,000 finite observations; file uploads are limited to 5 MB.

When inputs or the selected method are edited after CSV import, the original import provenance is cleared. Import summaries describe the selected CSV at that time and do not authenticate its contents. Do not include real participant data in public issues or pull requests.

## Tests and verification

Run the test suite with Node.js 20 or newer:

```sh
npm test
npm run verify -- examples/mann-whitney-passport.json
```

The suite contains 73 tests, including 48 deterministic synthetic reference fixtures independently generated with SciPy 1.17.0, analytical cases, CSV behavior, rank calculations, provenance consistency, checksum and replay checks, and public package API tests. It is not a comprehensive numerical certification. The command-line tool exits with a nonzero status on verification failure.

To regenerate the reference fixtures with installed NumPy and SciPy, run `python3 tools/generate-reference-cases.py`. The source, random seed and dependency versions are retained with the fixtures. See [validation notes](docs/validation.md).

## Cite this software

A [CITATION.cff](CITATION.cff) file provides citation metadata without inventing a DOI. Record the engine version and a verified analysis passport when appropriate. Do not share participant observations without permission.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Useful work includes independent validation against R or SciPy, translation, accessibility review, and small reproducible bug reports. Please include the expected result and a reliable statistical source for numerical changes.

## Roadmap

- Broader independent numerical validation, especially small tied samples
- Wilcoxon signed-rank, effect-size confidence intervals, and permutation tests for larger samples
- Long-format grouped CSV data and richer graphical diagnostics
- Accessible data visualizations and keyboard-navigation review
- Additional languages and compatibility across browsers
- Versioned analysis-passport schemas with migration tools

MIT. See LICENSE.
