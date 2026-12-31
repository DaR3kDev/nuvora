# ADR-0005: Inyección a mano, sin Hilt por ahora

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

`NuvoraApp` crea unos 12 objetos con `by lazy`, y las pruebas cambian el servidor heredando de ella (`LocalApp`). El problema real
no es crearlos: es que varias clases reciben `NuvoraApp` entera y toman de ahí lo que quieren.

## Decisión

Seguimos creando los objetos a mano en `NuvoraApp`, pero cada clase recibe en su constructor **solo lo que usa**. Los ViewModels se
crean con `viewModelFactory`. Es inyección de dependencias, sin librería.

## Alternativas

### Hilt

- **A favor:** la opción que recomienda Android para apps complejas. Revisa las dependencias al compilar y se integra con
  ViewModel y WorkManager. Funciona con AGP 9 desde la versión 2.59.
- **En contra:** agrega un plugin, un procesador de código y anotaciones para unos 12 objetos que viven lo mismo que la app.
- **Por qué no todavía:** la guía de Android acepta hacerlo a mano en apps simples. Con constructores limpios, pasar a Hilt
  después es agregar anotaciones.

### Koin

- **A favor:** sin código generado.
- **En contra:** si falta algo, se descubre al abrir la app.
- **Por qué no:** pierde la revisión al compilar, que hoy se tiene gratis.

## Consecuencias

- **Mejora:** se ve qué usa cada clase, y se prueba pasándole otra cosa.
- **Cuesta:** cada ViewModel nuevo necesita unas líneas para crearlo.
- **Riesgo:** que `NuvoraApp` crezca.

## Cuándo revisarla

Pasar a Hilt si hay más de unos 8 ViewModels, si aparecen objetos que vivan menos que la app, o si crear las dependencias a mano
ocupa más de unas 100 líneas.
