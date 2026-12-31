#!/bin/sh
# Escribe la versión de la app, que está en gradle.properties.
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/^nuvora.version=\([0-9.]*\).*/\1/p' gradle.properties)
if [ -z "$version" ]; then
    echo "::error::Falta nuvora.version en gradle.properties" >&2
    exit 1
fi
printf '%s\n' "$version"
