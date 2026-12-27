#!/bin/sh
# Escribe la versión de la app; falla si package.json y app.json no dicen la misma.
set -eu
cd "$(dirname "$0")/.."
read_version() { sed -n 's/^ *"version": "\([^"]*\)".*/\1/p' "$1" | head -n 1; }
package=$(read_version package.json)
app=$(read_version app.json)
if [ -z "$app" ] || [ "$package" != "$app" ]; then
    echo "::error::package.json dice $package y app.json dice $app" >&2
    exit 1
fi
printf '%s\n' "$app"
