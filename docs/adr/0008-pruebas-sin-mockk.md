# ADR-0008: JUnit con dobles escritos a mano, sin MockK

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

Hay 142 pruebas, 4 de ellas omitidas si no hay un servidor: reglas contra una tabla de casos, `NuvoraApi` contra MockWebServer, pantallas con Robolectric y dos recorridos
con un servidor de verdad. `core` usa JUnit 5 y `app` JUnit 4, que es el que piden Robolectric y Compose. El ViewModel se
prueba con un servidor simulado (`FakeServer`).

## Decisión

Mantenemos JUnit. En vez de simular clases, usamos la clase real con algo falso en el borde: MockWebServer para la red, una carpeta
temporal para los archivos y funciones para lo demás. No agregamos MockK.

## Alternativas

### MockK

- **A favor:** rápido para simular cualquier clase de Kotlin y comprobar qué se llamó.
- **En contra:** las pruebas quedan atadas a cómo está escrito el código, y fallan al reorganizarlo aunque funcione.
- **Por qué no:** aquí se va a reorganizar bastante. La guía de Android también prefiere los dobles escritos a mano, y las piezas
  de `core` ya se pueden usar de verdad en una prueba.

### Solo pruebas con la app completa

- **A favor:** prueban lo que vive la persona.
- **En contra:** lentas, y necesitan un servidor. Por eso se omiten en GitHub.
- **Por qué no:** se quedan como última comprobación, no como la única.

## Consecuencias

- **Mejora:** las pruebas siguen sirviendo al mover el código, y también cubren la lectura de las respuestas.
- **Cuesta:** escribir algún doble a mano.
- **Riesgo:** un servidor falso que responda distinto al real. Lo cubre `LocalServerTest`, pero hay que
  correrlo a mano antes de publicar: en GitHub se omite.

## Cuándo revisarla

Si hay que probar algo de Android que ni Robolectric ni un doble pequeño puedan reemplazar.
