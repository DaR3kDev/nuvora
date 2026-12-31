# Desarrollo

[← Volver al README](../README.md)

## Preparar

Necesitas Java 21 y el SDK de Android. Su carpeta va en `local.properties` (`sdk.dir=...`).

```sh
git config core.hooksPath .githooks
```

Eso activa la comprobación antes de subir: impide subir directo a `main` o `developer`, y corre las pruebas si
cambió el código.

## Compilar y probar

```sh
./gradlew :app:assembleRelease                 # app/build/outputs/apk/release
./gradlew :app:installRelease                  # en un teléfono conectado
./gradlew :core:test :app:testDebugUnitTest    # deja una imagen de cada pantalla en app/build/screens
./gradlew :app:lintDebug                       # errores que el compilador no ve; el CI también lo pasa
```

Sin la firma publicada se compila una app de prueba, «Nuvora 3», que se instala al lado de la publicada y no se actualiza
sola.

## El servidor

La app usa [nuvora-api](https://github.com/DaR3kDev/nuvora-api), en
<https://nuvora-api.villegasdeveloper.workers.dev/api/docs>. Su dirección está en `app/build.gradle.kts`. Para probar con uno de
tu computador, enciéndelo como dice su README y compila así, desde el emulador:

```sh
./gradlew :app:assembleDebug -Pserver=http://10.0.2.2:8787
```

`LocalServerTest` y `WholeAppTest` recorren la app entera con ese servidor. Solo corren con
`NUVORA_TEST_SERVER=http://localhost:8787`. Crean usuarios: úsalos con una base de datos de prueba.

## Estructura

```text
app/       Pantallas con Jetpack Compose. notices son los avisos y widgets, los de la pantalla de inicio
core/      Sin nada de Android: la conexión con el servidor, lo que espera por enviar y la lectura de archivos CSV.
           En rules, las reglas del dinero, los meses y lo que se puede guardar
gradle/    Las versiones de las librerías, en libs.versions.toml
docs/      Esta documentación
```

- **Dinero:** pesos colombianos enteros. Las fechas son `AAAA-MM-DD`.
- **Reglas:** `core/src/test/resources/rules.json` dice qué responde cada una. Las del servidor están en `nuvora-api`: si cambia una,
  cambia en los dos.
- **Reintentos:** la app elige el id de cada registro, y enviarlo otra vez no lo duplica.
- **Al actualizar desde la 2.2.0**, `OldApp.kt` trae una sola vez lo que esa versión guardó en el teléfono: la sesión, el PIN,
  los movimientos sin enviar, los ajustes, los recordatorios y los widgets.

## Ramas

`rama → developer → main`, siempre con pull request. A `main` solo llega `developer`, o `hotfix/…` en una urgencia. Cada pull
request pasa por `.github/workflows/ci.yml`: las pruebas y la compilación.

Para que GitHub también lo exija: **Settings → Rules → Rulesets → New ruleset → Import a ruleset** y elige
`.github/rulesets/ramas.json`.
