"""Valori di riferimento calcolati con numpy e scipy, senza usare il codice dell'app.
   Uso: python scripts/riferimenti.py   (scrive frontend/tests/riferimenti.json)"""
import json
import pathlib
import numpy as np
from scipy import stats, integrate

rng = np.random.default_rng(42)
n = 3000
v = np.round(rng.weibull(1.8, n) * 4.2, 2)
d = np.round(np.degrees(rng.vonmises(np.radians(250), 0.9, n)) % 360) % 360
month = rng.integers(1, 13, n)
hour = rng.integers(0, 24, n)

# rosa: ogni grado intero e' un intervallo di un grado, diviso in 400 parti
sub = (np.arange(400) + 0.5) / 400 - 0.5
sector = (np.floor(((d[:, None] + sub + 11.25) % 360) / 22.5)).astype(int) % 16
windy = v >= 0.5
rose = [[float(((sector[windy & (v >= lo) & (v < hi)]) == s).sum() / 400) for lo, hi in zip([0.5, 2, 4, 6, 8, 11], [2, 4, 6, 8, 11, np.inf])] for s in range(16)]

w = np.radians(d[windy])
z = np.exp(1j * w).mean()
pos = v[v > 0]
k, _, c = stats.weibull_min.fit(pos, floc=0)
u = (v * np.exp(1j * np.radians(d)))[windy].sum() / n

rho = 1.225 * (1 - 2.25577e-5 * 300) ** 4.2559
hub = v * np.log(80 / 0.1) / np.log(10 / 0.1)
p = np.minimum(2000, 0.5 * rho * np.pi * 45 ** 2 * 0.42 * hub ** 3 / 1000)
p[(hub < 3) | (hub >= 25)] = 0

head = 137
cross = np.abs(v * np.sin(np.radians(d - head)))
use = float(np.where(v < 0.5, True, cross <= 5.14).mean())
bearing = 70
delta = np.abs((d + 180 - bearing + 180) % 360 - 180)
down = float(((delta <= 15) & windy).mean())
diff = np.abs((d - 200 + 180) % 360 - 180)
ang = np.minimum(diff, 180 - diff)
cv = np.where(ang <= 45, 0.55 - 0.25 * ang / 45, 0.3 * (1 - (ang - 45) / 45))
ach = np.where(windy, cv * 1.5 * (v * 27 ** 0.14 * (6 / 370) ** 0.22) * 3600 / 60, 0)

out = dict(v=v.tolist(), d=d.tolist(), month=month.tolist(), hour=hour.tolist(), rose=rose, calm=int((~windy).sum()),
           mean=float(np.degrees(np.angle(z)) % 360), R=float(abs(z)), sd=float(np.degrees(np.sqrt(-2 * np.log(abs(z))))),
           vector=float(abs(u)), vectorDir=float(np.degrees(np.angle(u)) % 360), k=float(k), c=float(c),
           wmean=float(stats.weibull_min.mean(k, scale=c)), wcube=float(integrate.quad(lambda x: x ** 3 * stats.weibull_min.pdf(x, k, scale=c), 0, 80)[0]),
           energy=float(p.mean() * 0.9 * 8760), usability=use, downwind=down, ach=float(np.median(ach)), achOk=float((ach >= 20).mean()))
# confronto fra modello e stazione
r2 = np.random.default_rng(5)
m_ = 600
st = np.round(r2.weibull(1.8, m_) * 3, 2)
mo = np.round(st * 1.2 + r2.normal(0, .8, m_).clip(-1, 1) + .3, 2).clip(0)
ds = np.round(r2.uniform(0, 360, m_))
dm = np.array([float(round((a + 15 + x) % 360)) for a, x in zip(ds, r2.normal(0, 25, m_))])
ok = (st >= 2) & (mo >= 2)
turn = np.degrees(np.angle(np.exp(1j * np.radians(dm - ds))))[ok]
out['confronto'] = dict(s=st.tolist(), m=mo.tolist(), ds=ds.tolist(), dm=dm.tolist(), bias=float((mo - st).mean()), mae=float(abs(mo - st).mean()),
                        rmse=float(np.sqrt(((mo - st) ** 2).mean())), r=float(np.corrcoef(mo, st)[0, 1]), cube=float((mo ** 3).mean() / (st ** 3).mean()),
                        turns=int(ok.sum()), turn=float(np.degrees(np.angle(np.exp(1j * np.radians(turn)).mean()))),
                        turnAbs=float(abs(turn).mean()), within30=float((abs(turn) <= 30.0000001).mean()))
path = pathlib.Path(__file__).resolve().parent.parent / 'frontend/tests/riferimenti.json'
path.write_text(json.dumps(out))
print({k: v for k, v in out.items() if not isinstance(v, list)})
