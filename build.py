"""Genera index.html uniendo el código de la app (src/app.html) con las animaciones (src/fig.js).

Uso:
    python3 build.py           # escribe index.html
    python3 build.py --check   # comprueba que index.html coincide con src/ (no escribe nada)
"""
import sys
from pathlib import Path

raiz = Path(__file__).parent
salida = raiz / "index.html"
marca = "/*FIG*/"


def genera():
    app = (raiz / "src" / "app.html").read_text(encoding="utf-8")
    fig = (raiz / "src" / "fig.js").read_text(encoding="utf-8")
    if app.count(marca) != 1:
        raise SystemExit("src/app.html debe tener una sola marca /*FIG*/")
    # Los saltos de línea finales de fig.js se normalizan a uno solo para que el
    # archivo generado no dependa de lo que deje el editor al final del fichero.
    return app.replace(marca, fig.rstrip("\n") + "\n")


def main(argv):
    nuevo = genera()
    if "--check" in argv:
        actual = salida.read_text(encoding="utf-8") if salida.exists() else ""
        if actual != nuevo:
            print(
                "index.html no coincide con src/: ejecuta `python3 build.py` y haz commit del resultado.",
                file=sys.stderr,
            )
            return 1
        print("index.html coincide con src/")
        return 0
    salida.write_text(nuevo, encoding="utf-8")
    print("index.html generado")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
