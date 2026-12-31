# Widgets de Android

[← Volver al README](../README.md)

Son siete: lo libre para gastar, próximos pagos, gastos del mes, reparto del salario, metas de ahorro, cajitas
favoritas y accesos rápidos para anotar un gasto o un ingreso. Están hechos con Jetpack Glance, en
`app/src/main/kotlin/com/dar3kdev/nuvora/widgets`.

- No muestran datos hasta que el usuario elige cuáles en Perfil › Widgets.
- Solo reciben los textos que muestran. Se vacían al cerrar sesión y no entran en las copias de
  seguridad del teléfono.
- Si los valores están ocultos en la app, los widgets tampoco los reciben. Las fechas, los porcentajes y las barras
  se siguen viendo.
- Los que ya estaban puestos con la 2.2.0 siguen en su sitio: usan los mismos nombres. No los cambies.
- Los accesos rápidos abren el formulario, y el bloqueo de la app se pide antes.

## Probarlos

```bash
./gradlew :app:testDebugUnitTest --tests '*idget*'
./gradlew :app:installDebug
```

El primero los comprueba en el computador. El segundo instala la app de prueba en un teléfono conectado, al lado de la
publicada.
