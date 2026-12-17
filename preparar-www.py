"""Copia los archivos de la web a www/ para Capacitor (sin node_modules ni android/)."""
from pathlib import Path
import shutil

raiz = Path(__file__).parent
dest = raiz / "www"
if dest.exists():
    shutil.rmtree(dest)
dest.mkdir()

archivos = ["index.html", "manifest.webmanifest", "sw.js"]
carpetas = ["css", "js", "icons"]
for nombre in archivos:
    shutil.copy2(raiz / nombre, dest / nombre)
for nombre in carpetas:
    shutil.copytree(raiz / nombre, dest / nombre)
print("www/ listo")
