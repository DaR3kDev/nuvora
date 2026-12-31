# ADR-0007: OkHttp con Kotlinx Serialization, sin Retrofit

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

`NuvoraApi` hace las 59 operaciones del servidor en unas 350 líneas, con OkHttp 5 y Kotlinx Serialization. Lo que tiene de propio
es convertir los errores en textos para la persona, distinguir «sin conexión» de «sesión terminada», las cookies y la forma de
crear o editar un registro.

## Decisión

Mantenemos OkHttp con Kotlinx Serialization. Si `NuvoraApi` sigue creciendo, se divide por tema sobre la misma función `send`.

## Alternativas

### Retrofit con Kotlinx Serialization

- **A favor:** muy conocido, y cada ruta queda declarada en una línea.
- **En contra:** solo reemplaza las líneas más simples. Los errores, las cookies y los registros habría que escribirlos igual,
  con interceptores y adaptadores. Retrofit 3.0.0 se publicó con OkHttp 4.12, y la app usa la 5.
- **Por qué no:** cambia un archivo probado por una dependencia más, sin que la persona note nada.

### Ktor Client

- **A favor:** hecho en Kotlin, sirve también fuera de Android.
- **En contra:** más librerías.
- **Por qué no:** no hay otra plataforma que lo use: la web es otro proyecto.

## Consecuencias

- **Mejora:** menos dependencias, y un solo sitio que decide qué significa cada error.
- **Cuesta:** quien conozca Retrofit tiene que leer `send` una vez.
- **Riesgo:** escribir mal una ruta no falla al compilar. Lo cubre `LocalServerTest`, y solo en parte `NuvoraApiTest`.

## Cuándo revisarla

Si se genera el cliente desde `/api/openapi.json` del servidor, o si hay que hablar con otro servidor.
