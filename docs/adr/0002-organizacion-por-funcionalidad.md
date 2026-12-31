# ADR-0002: Organizar por funcionalidad, con paquetes

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

`ui` reunía unos 35 archivos: pantallas de deudas, dibujos de animales y botones, todos juntos. Los avisos y los
widgets importaban `ui` para saber qué pantalla abrir, y eso formaba círculos.

## Decisión

Cada funcionalidad tiene su paquete en `feature/`, con su pantalla, su ViewModel y su estado. Lo que comparten va en
`feature/shared`, `design`, `navigation` o `domain`. Una funcionalidad no importa a otra.

## Alternativas

### Un módulo de Gradle por funcionalidad

- **A favor:** el compilador impide los cruces, y en proyectos grandes compila más rápido.
- **En contra:** unos 15 módulos y su configuración, para 12.000 líneas.
- **Por qué no:** recompilar y probar todo tarda poco más de un minuto. No hay un problema que resolver.

### Organizar por tipo: `screens`, `viewmodels`, `states`

- **A favor:** fácil de explicar.
- **En contra:** un cambio en Deudas toca tres carpetas.
- **Por qué no:** separa lo que cambia junto.

## Consecuencias

- **Mejora:** lo de cada tema está en un solo sitio, y se borra o se cambia completo.
- **Cuesta:** mover los archivos deja un cambio grande en Git. Se hace aparte, sin tocar código, para que el historial se siga.
- **Riesgo:** que `feature/shared` termine guardando de todo. Solo entra lo que usan dos funcionalidades.

## Cuándo revisarla

Si trabajan varias personas a la vez o compilar tarda minutos.
