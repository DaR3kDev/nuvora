# ADR-0004: Jetpack Compose para las pantallas

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

La app se hizo en Compose con Material 3 desde el principio de la 3.0.0. Este ADR deja escrita una decisión que ya está en el
código. Los widgets usan Glance, que se escribe parecido.

## Decisión

Todas las pantallas son de Compose. Reciben un estado y funciones, y no el ViewModel. La navegación sigue con `Navigator`, el
propio de la app.

## Alternativas

### Vistas con XML

- **A favor:** muy probadas.
- **En contra:** habría que rehacer todas las pantallas.
- **Por qué no:** sería volver atrás sin ganar nada.

### Navigation Compose en vez de `Navigator`

- **A favor:** la oficial, con enlaces y ViewModels por pantalla.
- **En contra:** `Navigator` tiene menos de 40 líneas, ya guarda dónde estaba la persona y funciona.
- **Por qué no:** no hay un requisito que lo pida.

## Consecuencias

- **Mejora:** las pantallas se prueban y se dibujan en el computador, con Robolectric.
- **Cuesta:** con `Navigator`, un ViewModel no se cierra solo al salir de su pantalla: hay que darle su propio espacio.
- **Riesgo:** pantallas que se redibujan de más. Ayuda que los estados sean `data class` que no cambian.

## Cuándo revisarla

La navegación, si dar a cada pantalla su ViewModel obliga a rehacer lo que la librería ya trae.
