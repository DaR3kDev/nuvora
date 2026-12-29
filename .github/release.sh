#!/bin/sh
# Escribe la página de una versión en GitHub: descarga y lo que cuenta CHANGELOG.md.
# Uso: sh .github/release.sh 1.3.0
# La app lee el título «Novedades» y su lista: ver src/entities/app-update.
# GitHub respeta aquí cada salto de línea: los párrafos van en una sola.
set -eu
cd "$(dirname "$0")/.."
version=${1:?Falta la versión, por ejemplo: sh .github/release.sh 1.3.0}
notes=$(sh .github/notes.sh "$version")
repo=https://github.com/DaR3kDev/nuvora
cat <<EOF
Nuvora te ayuda a llevar tus cuentas, gastos y ahorros en pesos colombianos.

- [**Descargar para Android**]($repo/releases/download/v$version/Nuvora.apk): abre el archivo en tu teléfono. Si ya tienes Nuvora, se actualiza sin perder nada.
- [**Usar en el navegador**](https://nuvora.expo.app)

Android puede pedir permiso para instalar, porque la app todavía no está en Google Play.

## Novedades

$notes

---

¿Algo no funciona o tienes una idea? [Cuéntanoslo]($repo/issues).
EOF
