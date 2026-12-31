"""Arma `ruralanas-contenido.zip` para subir en WordPress → Plugins → Subir plugin.

Uso: python wordpress/empaquetar.py [carpeta de destino]
"""

import sys
import zipfile
from pathlib import Path

source = Path(__file__).parent / "ruralanas-contenido"
target = Path(sys.argv[1] if len(sys.argv) > 1 else ".") / "ruralanas-contenido.zip"

with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as package:
    for file in sorted(source.rglob("*")):
        if file.is_file():
            # Barras normales: con las de Windows, WordPress no reconoce la carpeta.
            package.write(file, file.relative_to(source.parent).as_posix())

print(target.resolve())
