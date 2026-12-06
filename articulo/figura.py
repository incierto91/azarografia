"""Figura 1 del artículo: distribución de citas y concentración. Lee ../datos/derivados/trabajos.csv (n = 24,791 en la v1.2)."""
import csv, os, numpy as np, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
AQUI = os.path.dirname(os.path.abspath(__file__))
c = np.array([int(r["citas_openalex"] or 0) for r in csv.DictReader(open(os.path.join(AQUI, "..", "datos", "derivados", "trabajos.csv")))])
n = len(c); s = np.sort(c)[::-1]
plt.rcParams.update({"font.family": "serif", "font.size": 8.5, "axes.spines.top": False, "axes.spines.right": False})
fig, ax = plt.subplots(1, 2, figsize=(6.4, 2.6))
x = np.arange(1, 400)
ax[0].loglog(x, [(c >= k).mean() for k in x], color="#12606b", lw=1.4)
ax[0].set_xlabel("citas, x"); ax[0].set_ylabel("proporción de trabajos con ≥ x citas"); ax[0].set_title("(a) Cola pesada", loc="left", fontsize=9)
cum = np.cumsum(s) / s.sum(); f = np.arange(1, n + 1) / n
ax[1].plot(f * 100, cum * 100, color="#12606b", lw=1.4); ax[1].plot([0, 100], [0, 100], color="#bbb", lw=.8, ls="--")
k = int(np.ceil(.01 * n)); ax[1].scatter([1], [cum[k - 1] * 100], color="#b8860b", zorder=3, s=14)
ax[1].annotate("1 %% más citado: %.1f %% de las citas" % (cum[k - 1] * 100), (1, cum[k - 1] * 100), (20, 45), fontsize=8, arrowprops=dict(arrowstyle="-", color="#999", lw=.6))
ax[1].set_xlabel("% de trabajos (de más a menos citados)"); ax[1].set_ylabel("% acumulado de citas"); ax[1].set_title("(b) Concentración", loc="left", fontsize=9)
fig.tight_layout(); fig.savefig(os.path.join(AQUI, "figura1.pdf")); print(n, c.sum(), k, cum[k - 1])
