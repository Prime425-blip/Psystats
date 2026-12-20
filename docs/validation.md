# Numerical validation and limitations

PsyStats v0.2.0 is a learning and open-source research-support prototype, not a fully validated replacement for professional statistical software.

## Expanded reference corpus

The repository includes 48 deterministic synthetic fixtures spanning all seven available methods, various sample sizes, ties, different confidence levels, and paired/independent designs. The data are generated with NumPy 2.3.5 using seed 20261220, and reference outputs are computed with SciPy 1.17.0. Exact small-sample Spearman p-values are computed by enumerating the absolute statistic over permutations, independently of the JavaScript algorithm.

- Regenerator: [tools/generate-reference-cases.py](../tools/generate-reference-cases.py)
- Fixtures: [tests/fixtures/scipy-reference.json](../tests/fixtures/scipy-reference.json)
- Test runner: [tests/reference.test.mjs](../tests/reference.test.mjs)

Each fixture specifies its tolerance and expected key statistics. This is a broader check, not an assurance of correctness for every dataset, and does not constitute independent peer review.

## Numerical reference cases

The automated fixture tests include values calculated using SciPy 1.17.0.

| Procedure | Reference case | Reference result |
|---|---|---|
| Welch independent t | A=[3,4,5,5,6,7,8,9], B=[6,7,8,9,10,11,12,13] | t=-3.2222222222222223; df=13.535809018567637; p=.006377859865768154 |
| Mann–Whitney U, asymptotic | Same groups as above | U1=8; p=.013244829025840319 |
| Paired t | A=[13,12,14,15,10,11,14,16], B=[11,11,12,13,10,10,12,15] | t=5.227100596426407; p=.0012163045351376515; CI=[.7529805293659505,1.9970194706340494] |
| Pearson | X=[1,2,3,4,5,6,7,8], Y=[2,3,5,4,7,7,8,10] | r=.967574143209444; p=.00008317489459379183 |
| Spearman, exact permutation | X=[1,2,3,4,5], Y=[2,4,1,5,3] | rho=.3; exact absolute-statistic permutation p=82/120 |

Rank computations average tied ranks. Mann–Whitney uses an exact rank distribution for untied samples where the smaller n≤8 and total N≤60. Other samples use a normal approximation with tie and continuity correction; small samples are flagged. The two-sided exact Spearman permutation statistic is |rho|, enumerating all permutations of one variable for ≤8 pairs. For larger samples, an explicitly approximate t transformation is used. It is not appropriate to interpret every Mann–Whitney result as a median difference; that interpretation needs further distribution-shape assumptions.

Cohen d for independent groups uses the pooled sample SD. Hedges g applies the approximation J=1−3/(4df−1), df=n1+n2−2. Cohen d_z for paired observations uses the SD of within-pair differences. The pooled effect size is a descriptive standardized difference and does not change Welch's unequal-variance inference.

All tests are two-sided. A failure to reject the null does not establish equivalence or absence of association. A significant correlation is not proof of causation. The selected significance level is not a measure of the probability that a hypothesis is true. Outliers, sampling, dependence, measurement design, multiple comparisons and distributional assumptions must be assessed separately.

## References

- [SciPy: Mann–Whitney U test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.mannwhitneyu.html)
- [SciPy: independent-samples t-test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html)
- [SciPy: paired-samples t-test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_rel.html)
- [SciPy: Pearson correlation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html)
- [SciPy: Spearman correlation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.spearmanr.html)
- [SciPy: permutation tests](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html)
- [SciPy: Student t distribution](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.t.html)

Independent checks against additional numerical packages, extreme datasets, ties and unusual missingness patterns are welcome.
