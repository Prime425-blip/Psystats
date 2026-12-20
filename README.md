# PsyStats

PsyStats is a free, open-source statistics toolkit for psychology and behavioral-science education. It is designed to help students understand the numbers behind common research methods, not merely obtain a p-value. It runs locally in the browser without a backend, account, analytics, or external dependencies.

**Status:** Early prototype (v0.1.0). Feedback, reproducible bug reports, and independent validation are welcome. No claims about adoption or research validation are made.

## Run locally

Clone the repository, open a terminal in its root, and run:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. No installation of JavaScript dependencies is required. The site can also be hosted as a static GitHub Pages site.

## Methods

| Method | Outputs |
|---|---|
| Descriptive statistics | Mean, median, mode(s), sample variance and SD, range, linearly interpolated quartiles |
| One-sample mean CI | Student t critical value, standard error, lower and upper confidence limits |
| Welch's independent-samples t-test | Mean difference, t statistic, Welch–Satterthwaite degrees of freedom, two-sided p, confidence interval for the mean difference |
| Mann–Whitney U | Average ranks for ties, rank sums, both U statistics, rank-biserial correlation (positive means A tends higher), p-value |
| Pearson correlation | Coefficient, R², two-sided p-value |

For Mann–Whitney, the exact rank distribution is used for untied samples where the smaller group has at most eight observations and the total size is at most 60. Otherwise the normal approximation uses tie correction and continuity correction. Small-sample approximations can be inaccurate; a warning is shown. Mann–Whitney tests equality of distributions under its null, not simply equality of medians. A location interpretation requires additional assumptions.

For confidence intervals and t-based p-values, the Student t distribution is evaluated via the regularized incomplete beta function. The CI assumes independent observations, and small-sample use generally requires approximately normal data. Pearson inference assumes independent pairs from a bivariate normal population.

All hypothesis tests are two-sided. A failure to reject the null is not evidence that the null is true. Statistical significance does not establish practical or clinical significance.

## Data

Paste numeric observations separated by newlines or whitespace, or import a CSV containing a header row. The importer accepts comma, semicolon, or tab separators and configurable decimal punctuation. For independent groups, blank cells are skipped separately. For Pearson correlation, a row is included only when both variables have numeric observations. Invalid nonempty cells are flagged, not silently imputed. Files are loaded into browser memory only.

## Tests and verification

Run `npm test` with Node.js 20 or newer. The test suite checks analytical examples, edge cases, CSV behavior, and benchmark outputs from SciPy 1.17. These examples do not constitute comprehensive numerical validation. Review and independent test cases are welcome.

Method references:
- [SciPy: Mann–Whitney U test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.mannwhitneyu.html)
- [SciPy: independent-samples t-test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html)
- [SciPy: Pearson correlation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html)
- [SciPy: Student t distribution](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.t.html)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please include a minimal example, expected output and a reliable statistical reference when proposing numerical changes. Student and educator usability feedback is especially valuable.

## Roadmap

- Export analysis output as CSV and Markdown
- More assumption checks, effect sizes, and nonparametric permutation tests
- Paired tests, Spearman correlation, and robust visualization
- German and English interface localization
- Independent verification against R and SciPy on varied datasets
- Accessibility and keyboard-navigation review

## License

MIT. See LICENSE.
