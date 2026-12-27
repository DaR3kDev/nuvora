# Nuvora

Aplicación de finanzas personales para Android, iOS y web, hecha con Expo y Turso.

**Hecho:** inicio de sesión, cuentas, categorías, ingresos y gastos, transferencias entre cuentas,
búsqueda, movimientos que se repiten, recordatorios, resumen y comparación de meses, cajitas de
ahorro, reparto del salario, descarga de datos, bloqueo de la app y widgets de Android.

## Empezar

1. Instala las dependencias con `bun install`.
2. Copia `.env.example` como `.env` y completa los datos.
3. Crea o actualiza las tablas con `bun run db:migrate`.
4. Inicia la app con `bunx expo start --go` para abrirla en Expo Go, y crea tu cuenta.

Los widgets no funcionan en Expo Go: necesitan un [development build](#widgets-de-android).

## Cómo funciona

La app nunca habla directamente con Turso. Llama a las rutas de `src/app/api`, que se ejecutan en
el servidor de Expo y son las únicas que leen los secretos. Cada ruta exige una sesión y solo toca
los datos de ese usuario.

- **Dinero:** pesos colombianos enteros. Las fechas son `AAAA-MM-DD`.
- **Saldos:** nunca se guardan. Se calculan sumando movimientos, así que no pueden desajustarse.
- **Cajitas:** apartan dinero dentro de una cuenta, sin sacarlo de ella. Su historial
  (`pocket_movements`) no se edita ni se borra: una corrección es un movimiento nuevo.
- **Reintentos:** la app elige el id de cada operación, y repetirla no la duplica.
- **Aportes automáticos:** el porcentaje de un ingreso se aparta en la misma transacción que lo
  guarda. El aporte mensual se hace cuando el usuario abre la app; no hay una tarea en segundo plano.

- **Transferencias:** viven en su propia tabla, así que no cuentan como ingreso ni como gasto. No
  pueden sacar de una cuenta lo que apartan sus cajitas.
- **Movimientos que se repiten:** también se registran al abrir la app, con la fecha que les toca. El
  id sale de la regla y la fecha: dos teléfonos a la vez no los duplican, y uno que se borra no vuelve.
- **Eliminar la cuenta:** borra al usuario y todo lo que registró. Una tabla nueva con datos del usuario
  debe agregarse a `server/auth/delete-user-data.ts`.

## Recordatorios

Se activan en Perfil › Recordatorios, solo en Android y iOS: uno el día antes de cada pago que se repite
y otro diario para anotar los gastos. Los programa el propio teléfono, sin servidor, y nunca muestran
valores porque pueden aparecer en la pantalla bloqueada. Se cancelan al cerrar sesión.

## Navegación y velocidad

Las pantallas usan [React Navigation](https://reactnavigation.org). Expo Router queda solo como servidor
de `src/app/api` y no entra en la app. Para agregar una pantalla: su nombre y parámetros en
`shared/navigation`, su componente en `navigation/root-stack.tsx` y su dirección en
`navigation/linking.ts`, que también usan los widgets (`nuvora://…`).

- El código de cada pantalla se ejecuta la primera vez que se abre (`inlineRequires` en Metro).
- En el teléfono, la app abre con la sesión y los últimos datos guardados, y los actualiza después. Esa
  copia está en el almacenamiento privado de la app, fuera de las copias de seguridad, y se borra al
  cerrar sesión. Si cambia la forma de una respuesta, aumenta `VERSION` en `data-copy.native.ts`.
- Las animaciones usan [Reanimated](https://docs.swmansion.com/react-native-reanimated/) y están en
  `shared/ui/motion.tsx`.
- Las cuatro secciones cambian al deslizar la pantalla o al tocar la barra.
- Los meses vecinos se piden por adelantado (`usePreparedMonths`). Mientras llega uno que no estaba, el
  anterior sigue en pantalla, atenuado.

## Reparto del salario

El usuario divide su salario en las partes que quiera (hasta 10), con su nombre y porcentaje: gastos
personales, una moto, dinero disponible… Puede empezar desde cero o con una regla (50/30/20, 60/20/20
o 70/20/10) y cambiarla. El servidor calcula cada parte.

- Se reparte el salario fijo que escriba el usuario o, si no hay uno, los ingresos de cada mes.
- Una parte es para gastar (avisa al pasarse) o para ahorrar (dice cuánto falta).
- Los porcentajes aceptan hasta dos decimales, con punto o coma. Los pesos se calculan con enteros.
- Las partes pueden sumar menos del 100 %. Lo que queda aparece como libre.
- Cada categoría de gasto pertenece a una parte. Las que no tienen aparecen como «Sin clasificar».
- Una parte de ahorro suma los gastos de sus categorías y lo que pasa a su cajita, menos lo que se
  retira. Si es la única sin cajita elegida, cuenta todas las que no estén en otra parte.
- Al anotar un gasto, el formulario dice cuánto queda en su parte. Avisa, pero no lo impide.
- Es un cálculo: no mueve dinero. Para apartarlo de verdad está el porcentaje de cada cajita.

## Bloqueo de la app

Se activa en Perfil, solo en Android y iOS. Es independiente del desbloqueo del teléfono: acepta la
huella o el rostro, o un PIN propio de Nuvora, pero no el PIN del teléfono.

- Android o iOS comprueban la huella o el rostro. Nuvora solo recibe si coincidió.
- El PIN se guarda como hash en el almacenamiento seguro del teléfono y no se envía al servidor.
- Desde el quinto PIN incorrecto hay que esperar, cada vez más, hasta una hora.
- Quien olvida el PIN cierra la sesión y entra con su contraseña.
- Con el bloqueo activo, Android no permite capturas de pantalla: es la forma de ocultar el contenido
  en la lista de apps recientes.
- En iPhone, Face ID no funciona en Expo Go. Necesita un development build.

## Widgets de Android

Son seis: saldo disponible y de cada cajita, reparto del salario, gastos del mes, metas de ahorro,
cajitas favoritas y accesos rápidos para anotar un gasto o un ingreso. Usan `expo-widgets`, que genera las clases de Kotlin y dibuja con
Jetpack Glance. El diseño está en `src/widgets/home-screen` y su registro en `app.json`.

- No muestran datos hasta que el usuario elige cuáles en Perfil › Widgets.
- Solo reciben los textos que muestran. Se vacían al cerrar sesión y no entran en las copias de
  seguridad del teléfono.
- No se ofrecen para la pantalla bloqueada (`plugins/with-widgets-off-lock-screen.ts`).
- Se actualizan al usar la app, no en segundo plano. Cada uno dice de cuándo son sus datos.
- Los accesos rápidos abren el formulario, y el bloqueo de la app se pide antes.

Para probarlos, crea e instala un development build. Hace falta una cuenta de Expo:

1. `bunx eas-cli login`
2. `bunx eas-cli build --profile development --platform android`
3. Instala el APK del enlace que aparece al terminar.
4. `bunx expo start` y abre la app instalada.

Cambiar los widgets en `app.json` exige otro build. Cambiar su diseño, no.

## Publicar

El servidor va en Expo Hosting y la app instalada lo busca en el `origin` de `app.json`. Los secretos
viven en el entorno `production` de Expo, nunca en la app.

1. Solo la primera vez: `bunx eas-cli env:push production --path .env` y
   `bunx eas-cli env:create production --name BETTER_AUTH_URL --value https://nuvora.expo.app --visibility plaintext`.
2. `bun run db:migrate` si hay migraciones nuevas.
3. `bunx expo export --platform web`
4. `bunx eas-cli deploy --prod --environment production --no-source-maps`. Con los mapas de depuración del
   servidor se pasa del máximo de Expo (60 MB).
5. `bunx eas-cli build --profile preview --platform android` crea un APK para instalar. Con
   `--profile production` crea el paquete para Google Play.
6. `bunx eas-cli submit --profile production --platform android` lo sube a Google Play como borrador de
   prueba interna. Hace falta una cuenta de desarrollador, la app creada en Play Console y su clave de
   servicio guardada en Expo.

Si cambia solo el servidor, basta con los pasos 2 a 4. La app instalada no se actualiza sola.

## Cambiar la base de datos

1. Edita las tablas en `src/server/db/schema`.
2. `bun run db:generate --name lo_que_cambia` escribe la migración en `drizzle/`. Léela.
3. `bun run db:migrate` la aplica a la base de tu `.env`.

`0000_baseline` describe las tablas que ya existían antes de Drizzle y no las modifica.

## Estructura

```text
src/
├── app/         Servidor: las rutas de api/ y la página vacía que reciben los navegadores
├── navigation/  Arranque de la app, pantallas, pestañas y direcciones
├── pages/       Pantallas por tema
├── widgets/     Bloques compartidos: pestañas, lista de movimientos, bloqueo y widgets de Android
├── features/    Lo que hace el usuario: entrar, guardar, mover dinero, elegir el mes
├── entities/    Sesión, cuenta, categoría, movimiento, cajita, plan de salario: tipos y peticiones a la API
├── shared/      Sin lógica de negocio: api, lib, theme y ui
└── server/      Todo lo que solo corre en el servidor
    ├── auth/          Better Auth y los datos iniciales de cada usuario
    ├── db/            Conexión y tablas de Drizzle
    ├── http/          Sesión, errores y validación de peticiones
    └── repositories/  Consultas y reglas financieras
```

**¿Dónde va cada cosa?**

- Una pantalla: `pages/<tema>/ui`. Un formulario: `features/<acción>/ui`.
- Datos del servidor: TanStack Query en `entities/<entidad>/api`. Estado compartido de la interfaz:
  Zustand en `features/<acción>/model`.
- Una consulta o una regla financiera: `server/repositories`.
- Una regla de validación: el esquema de Zod en `entities/<entidad>/model`. Lo usan el formulario y la
  API, así que se escribe una sola vez.
- Un botón o campo genérico: `shared/ui`. Por dentro usa [gluestack-ui](https://gluestack.io/ui), cuyos
  componentes están copiados y adaptados en `shared/ui/gluestack`. Las pantallas usan solo `shared/ui`.
- Colores: `shared/theme/global.css` (clases) y `shared/theme/theme.ts` (iconos y navegación). Cambia
  los dos a la vez.
- Un ajuste del proyecto de Android que Expo no ofrece: un config plugin en `plugins/`, en TypeScript.
  Una función propia que use APIs de Android: un módulo de Expo en Kotlin. Hoy no hace falta ninguno.

La app sigue [Feature-Sliced Design](https://feature-sliced.design/): cada capa importa solo de las
que tiene debajo y a través del `index.ts` de cada módulo.

`server` queda fuera de esas capas. Solo la importan las rutas de `app/api` (Biome lo comprueba) y
de la app solo usa lo que hay en `model`, para no cargar componentes en el servidor.

## Comprobaciones

```bash
bunx tsc --noEmit
bun run lint
bun run test
bunx steiger ./src
```

`bun run test` prueba las reglas del dinero con una base de datos temporal, sin tocar la de tu `.env`.

Steiger sugiere fusionar con su página los `features` que usa una sola. Se dejan aparte a propósito.
