"""Genera index.html uniendo el código de la app (src/app.html) con las animaciones (src/fig.js)."""
from pathlib import Path

raiz = Path(__file__).parent
app = (raiz / "src" / "app.html").read_text(encoding="utf-8")
fig = (raiz / "src" / "fig.js").read_text(encoding="utf-8")
if app.count("/*FIG*/") != 1:
    raise SystemExit("src/app.html debe tener una sola marca /*FIG*/")
(raiz / "index.html").write_text(app.replace("/*FIG*/", fig), encoding="utf-8")
print("index.html generado")
