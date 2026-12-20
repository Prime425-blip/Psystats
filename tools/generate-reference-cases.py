"""Regenerate public synthetic statistical reference fixtures. Requires NumPy and SciPy."""
import itertools
import json
from pathlib import Path
import numpy as np
import scipy
from scipy import stats

rng = np.random.default_rng(20261220)
cases = []

def add(name, method, a, b, expected, tolerance=1e-8, confidence=.95):
    cases.append({
        "name": name,
        "input": {"method": method, "a": list(map(float,a)), "b": list(map(float,b)), "alpha": .05, "confidence": confidence},
        "expected": {key:float(value) for key,value in expected.items()},
        "absoluteTolerance": tolerance,
    })

for n in [3,5,8,15,30,75]:
    a = rng.normal(3,2,n)
    q1,med,q3=np.quantile(a,[.25,.5,.75])
    add(f"describe-{n}","describe",a,[],{"mean":np.mean(a),"variance":np.var(a,ddof=1),"sd":np.std(a,ddof=1),"q1":q1,"median":med,"q3":q3})
    conf=.9 if n%2 else .99
    low,high=stats.t.interval(conf,n-1,loc=np.mean(a),scale=stats.sem(a))
    add(f"mean-ci-{n}","ci",a,[],{"mean":np.mean(a),"se":stats.sem(a),"lower":low,"upper":high},confidence=conf)

for n,m in [(3,5),(5,5),(8,12),(12,17),(25,40),(50,100)]:
    a=rng.normal(-.5,1.3,n);b=rng.normal(.4,2.1,m)
    t=stats.ttest_ind(a,b,equal_var=False)
    ci=t.confidence_interval()
    add(f"welch-{n}-{m}","welch",a,b,{"t":t.statistic,"df":t.df,"p":t.pvalue,"lower":ci.low,"upper":ci.high})
    untied=rng.permutation(np.arange(n+m))
    x=untied[:n];y=untied[n:]
    exact=min(n,m)<=8 and n+m<=60
    u=stats.mannwhitneyu(x,y,method="exact" if exact else "asymptotic")
    add(f"mann-whitney-untied-{n}-{m}","mw",x,y,{"u1":u.statistic,"u2":n*m-u.statistic,"p":u.pvalue},tolerance=2e-7)
    x=rng.integers(0,5,n);y=rng.integers(0,5,m)
    u=stats.mannwhitneyu(x,y,method="asymptotic",use_continuity=True)
    add(f"mann-whitney-ties-{n}-{m}","mw",x,y,{"u1":u.statistic,"u2":n*m-u.statistic,"p":u.pvalue},tolerance=2e-7)

for n in [3,5,8,12,30,100]:
    x=rng.normal(0,1,n);y=x*.6+rng.normal(0,1,n)
    p=stats.ttest_rel(x,y)
    ci=p.confidence_interval()
    add(f"paired-{n}","paired",x,y,{"t":p.statistic,"df":p.df,"p":p.pvalue,"lower":ci.low,"upper":ci.high})
    r=stats.pearsonr(x,y)
    add(f"pearson-{n}","pearson",x,y,{"r":r.statistic,"p":r.pvalue})
    # Exact absolute-rho permutation p-value for <=8 pairs; t approximation otherwise.
    rank_x=stats.rankdata(x);rank_y=stats.rankdata(y)
    rho=stats.spearmanr(x,y)
    pval=rho.pvalue
    if n<=8:
        xc=rank_x-rank_x.mean();yc=rank_y-rank_y.mean()
        permutations=np.array(list(itertools.permutations(yc)))
        values=permutations @ xc/(np.linalg.norm(xc)*np.linalg.norm(yc))
        pval=float(np.mean(np.abs(values)>=abs(rho.statistic)-1e-12))
    add(f"spearman-{n}","spearman",x,y,{"rho":rho.statistic,"p":pval})

output={"generator":"tools/generate-reference-cases.py","seed":20261220,"numpy":np.__version__,"scipy":scipy.__version__,"data":"Synthetic data; no research subjects.","cases":cases}
dest=Path(__file__).resolve().parents[1]/"tests"/"fixtures"/"scipy-reference.json"
dest.parent.mkdir(exist_ok=True,parents=True)
dest.write_text(json.dumps(output,indent=2,allow_nan=False)+"\n")
print(f"Generated {len(cases)} independent reference fixtures with SciPy {scipy.__version__}.")
