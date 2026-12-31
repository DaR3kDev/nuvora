# ADR-0001: Clean Architecture con dos módulos

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

El módulo `core` ya está separado de Android, y sus reglas son funciones puras. Pero mezcla las reglas con la red y los archivos,
y en `app` las pantallas llaman directamente a `NuvoraApi`. Las reglas más pesadas, como los saldos, están en el servidor: la app
tiene poca lógica propia.

## Decisión

Usamos tres capas, **presentación → datos → dominio**, en los dos módulos que ya existen: `core` se divide en los paquetes
`domain` y `data`, y `app` es la presentación. No creamos casos de uso, interfaces ni modelos repetidos que solo pasen datos de un
lado a otro.

## Alternativas

### Clean Architecture completa: un módulo por capa, casos de uso, interfaces y modelos por capa

- **A favor:** separación estricta, conocida por muchos equipos.
- **En contra:** `NuvoraApi` tiene 59 funciones. Casi todas tendrían un caso de uso y un repositorio que solo la llaman.
- **Por qué no:** mucho código sin comportamiento. La guía de Android recomienda la capa de dominio para apps grandes.

### Dejarlo como está

- **A favor:** no cuesta nada, y funciona.
- **En contra:** la interfaz sigue atada a las rutas del servidor.
- **Por qué no:** cada pantalla nueva aumenta ese enlace.

## Consecuencias

- **Mejora:** se sabe dónde va cada cosa, y las reglas y los datos se prueban sin Android.
- **Cuesta:** `domain` y `data` están en el mismo módulo, así que el compilador no impide cruzarlos. Lo
  cuida `DependenciesTest`.
- **Riesgo:** el dominio depende de `@Serializable`. Se acepta: es una anotación, y evita duplicar cada modelo.

## Cuándo revisarla

Si aparece otra app que use `core`, o si `domain` y `data` se cruzan seguido: ahí conviene un tercer módulo.
