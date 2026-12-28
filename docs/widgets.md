# Widgets de Android

[← Volver al README](../README.md)

Son siete: lo libre para gastar, próximos pagos, gastos del mes, reparto del salario, metas de ahorro, cajitas
favoritas y accesos rápidos para anotar un gasto o un ingreso. Usan `expo-widgets`, que genera las
clases de Kotlin y dibuja con Jetpack Glance. El diseño está en `src/widgets/home-screen` y su registro en `app.json`.

- No muestran datos hasta que el usuario elige cuáles en Perfil › Widgets.
- Solo reciben los textos que muestran. Se vacían al cerrar sesión y no entran en las copias de
  seguridad del teléfono.
- No se ofrecen para la pantalla bloqueada (`plugins/with-widgets-off-lock-screen.ts`).
- Si los valores están ocultos en la app, los widgets tampoco los reciben. Las fechas, los porcentajes y las barras
  se siguen viendo.
- Se actualizan al usar la app, no en segundo plano. Cada uno dice de cuándo son sus datos.
- Son siempre oscuros, porque Android no los vuelve a dibujar al cambiar de modo. El único color es el que el usuario
  elige en Personalizar.
- Los pagos llevan la fecha y no «mañana»: el widget puede leerse días después de dibujarse. El de una tarjeta no
  dice cuánto pagar, porque depende de cada compra.
- Para agregar uno: `app.json`, `installed-widgets.ts`, `content.ts`, `settings.ts` y su vista previa en
  `plugins/with-widget-previews.ts`. La compilación se detiene si falta la vista previa.
- Los accesos rápidos abren el formulario, y el bloqueo de la app se pide antes.

## Probarlos

No funcionan en Expo Go. Para probarlos, crea e instala un development build. Hace falta una cuenta de Expo:

1. `bunx eas-cli login`
2. `bunx eas-cli build --profile development --platform android`
3. Instala el APK del enlace que aparece al terminar.
4. `bunx expo start` y abre la app instalada.

Cambiar los widgets en `app.json` exige otro build. Cambiar su diseño, no.
