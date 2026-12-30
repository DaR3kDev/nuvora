# Nuvora para Android, en Kotlin y Rust

Prueba de la versión 3.0.0. Usa el mismo servidor que la app actual y se instala a su lado, con otro
nombre. Tiene Inicio, movimientos, cajitas y cuentas; lo demás sigue solo en la app actual.

- `../rust/rules`: las reglas del dinero, los meses y lo que se puede guardar.
- `core`: la conexión con el servidor. No depende de Android.
- `app`: las pantallas, con Jetpack Compose.
- `icons.mjs`: vuelve a crear los iconos a partir de los de la web.

Las reglas del servidor siguen en TypeScript. `rust/rules/tests/cases.json` tiene los mismos casos
para los dos: `cargo test` prueba las de Rust y `bun run test` las del servidor.

## Compilar

Necesita Java 21, Rust y el SDK de Android con el NDK, cuya carpeta va en `local.properties`
(`sdk.dir=...`):

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
cargo install cargo-ndk

./gradlew :app:assembleRelease                      # app/build/outputs/apk/release
./gradlew :core:test :app:testDebugUnitTest         # deja una imagen de cada pantalla en app/build/screens
./gradlew :app:assembleDebug -Pserver=http://10.0.2.2:8124   # con un servidor local, desde el emulador
```

`LocalServerTest` y `WholeAppTest` solo corren con `NUVORA_TEST_SERVER=http://localhost:<puerto>`.
Crean usuarios: úsalos con una base de datos de prueba.
