# Desarrollo

[← Volver al README](../README.md)

## Empezar

1. Instala las dependencias con `bun install`.
2. Copia `.env.example` como `.env` y completa los datos.
3. Crea o actualiza las tablas con `bun run db:migrate`.
4. Inicia la app con `bunx expo start --go` para abrirla en Expo Go, y crea tu cuenta.

Los widgets no funcionan en Expo Go: necesitan un [development build](widgets.md#probarlos).

## Comprobar y subir cambios

```bash
bunx tsc --noEmit
bun run lint
bun run test
bunx steiger ./src
```

`bun run test` corre todas las pruebas. Las del servidor usan una base de datos temporal, sin tocar la de tu `.env`.
Para correr solo un grupo, escribe su carpeta: `bun run test entities`.

Cada prueba está en el mismo lugar que lo que comprueba: la de `src/entities/streak` es
`tests/entities/streak.test.ts`. `tests/project/architecture.test.ts` avisa si alguna queda perdida.

| Carpeta de `tests`                                   | Qué comprueba                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| `shared`, `entities`, `features`, `widgets`, `pages` | Los cálculos, los textos y lo que acepta cada formulario, sin base de datos     |
| `server/repositories`                                | Lo que se guarda y lo que se rechaza                                            |
| `server/reports`                                     | Lo que se suma: el mes, el historial y el archivo para Excel                    |
| `server/rules`                                       | Que los saldos cuadren después de cientos de operaciones, y los aportes del mes |
| `server/auth`                                        | Entrar, recuperar el acceso, el límite de intentos y borrar los datos           |
| `server/http`                                        | Que ninguna ruta responda sin sesión ni deje tocar lo de otra persona           |
| `project`                                            | El propio proyecto: capas, archivos de los widgets y página de cada versión     |
| `support`                                            | Lo que comparten las pruebas: un usuario nuevo, una sesión, todas las rutas     |

Una ruta nueva hay que agregarla en `tests/support/routes.ts`: sin eso, las pruebas fallan.

Steiger sugiere fusionar con su página los `features` que usa una sola. Se dejan aparte a propósito.

### Ramas

`rama → developer → main`, siempre con pull request. A `main` solo llega `developer` (o `hotfix/…` en una
urgencia). Una vez por equipo, activa la comprobación que se hace antes de subir: impide subir directo a `main` o
`developer`, y pasa formato, tipos y pruebas si cambió el código.

```sh
git config core.hooksPath .githooks
```

Para que GitHub también lo exija: **Settings → Rules → Rulesets → New ruleset → Import a ruleset** y elige
`.github/rulesets/ramas.json`.

Cada pull request, y cada cambio en `developer` o `main`, pasa por `.github/workflows/ci.yml`: formato, tipos,
pruebas y compilación de la web y Android.

Dependabot (`.github/dependabot.yml`) busca versiones nuevas y abre pull requests hacia `developer`: cada lunes
las de la app y cada mes las de GitHub Actions. No une nada solo. Las que fija el SDK de Expo se actualizan a mano
con `bunx expo install --fix`.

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

## Seguridad

- **Datos de cada persona:** toda ruta de `app/api` pasa por `server/http/route.ts`, que exige sesión y entrega
  el `userId` con el que filtra cada consulta. Leer acepta la cookie firmada (dura cinco minutos); cambiar algo
  o descargar los datos busca la sesión en la base de datos.
- **Intentos de contraseña:** diez cada cinco minutos por dirección, contados en `auth_rate_limits`. Solo en
  producción.
  `server/auth/user-attempts.ts` cuenta además los de cada usuario, veinte por hora desde cualquier dirección, exista o no. No
  frena a quien entra desde una dirección donde ya tiene una sesión.
- **Contraseñas comunes:** `entities/session/model/common-password.ts` las reconoce. Lo usan los formularios y, al crear o
  cambiar una, el servidor. Al entrar no se revisa.
- **Pruebas:** `tests/server/http/routes.test.ts` recorre todas las rutas sin sesión, y con la de otra persona que conoce los
  identificadores.
- **Dispositivos:** `server/auth/devices.ts` lista y cierra las sesiones sin entregar sus claves. La lista de Better Auth sí
  las da, y por eso está apagada en `disabledPaths`.
- **Código de recuperación:** `server/auth/recovery-code.ts` es un complemento de Better Auth. Solo se guarda la
  huella del código, y usarlo lo reemplaza y cierra todas las sesiones. Tiene el mismo límite de intentos.
- **Fallos del servidor:** `server/http/log-failure.ts` los deja en el registro de Expo Hosting. De una consulta que
  falla se anota la causa, no sus valores. La app no envía avisos a ningún otro servicio.
- **Cabeceras de la web:** están en `app.config.js` y solo se aplican al publicar. Si la web necesita cargar algo
  de otro sitio, agrégalo a la política de contenido.
- **Permisos de Android:** `blockedPermissions` en `app.json` quita los que agregan las plantillas y no se usan.

## Navegación y velocidad

Las pantallas usan [React Navigation](https://reactnavigation.org). Expo Router queda solo como servidor
de `src/app/api` y no entra en la app. Para agregar una pantalla: su nombre y parámetros en
`shared/navigation`, su componente en `navigation/detail-screens.tsx` o `navigation/editor-screens.tsx` y su dirección en
`navigation/linking.ts`, que también usan los widgets (`nuvora://…`).

- El código de cada pantalla se ejecuta la primera vez que se abre (`inlineRequires` en Metro).
- En el teléfono, la app abre con la sesión y los últimos datos guardados, y los actualiza después. Esa
  copia está en el almacenamiento privado de la app, fuera de las copias de seguridad, y se borra al
  cerrar sesión. Si cambia la forma de una respuesta, aumenta `VERSION` en `shared/api/queries/data-copy.native.ts`.
- Las animaciones usan [Reanimated](https://docs.swmansion.com/react-native-reanimated/) y están en
  `shared/ui/motion`. Ninguna se repite sin fin, salvo los
  paisajes mientras se ven, y todas respetan la opción de reducir el movimiento.
- Los paisajes se dibujan con las piezas de `shared/ui/art/scenery`: los de la bienvenida en su página, y los de las
  pantallas vacías en `landscape.tsx`. En `Scene`, lo quieto va dentro y lo que se mueve en `back` y `front`, cada cosa en su `Piece`.
  Todas siguen el mismo reloj (`useClock`), que se detiene cuando la pantalla no se ve.
- `LoadStatus` muestra la silueta de una lista. En un formulario, usa `shape="form"`. Si la pantalla espera varias
  consultas, usa `LoadQueries`.
- Los movimientos van directo sobre la pantalla (`List flat`), y lo demás en tarjetas. Una lista que quita y pone sus
  filas al deslizar lleva `still`, para que no se animen otra vez.
- Las cuatro secciones cambian al deslizar la pantalla o al tocar la barra.
- Un mes es `AAAA-MM`, o `AAAA-MM~DD` si el usuario lo empieza otro día. En las pantallas sale de `useCurrentMonth` o
  `monthAt`, y sus fechas de `rangeOf`: nunca de cortar la fecha.
- Los meses vecinos se piden por adelantado (`usePreparedMonths`). Mientras llega uno que no estaba, el
  anterior sigue en pantalla, atenuado.

## Notificaciones

Son locales: las programa el teléfono, sin servidor. `shared/notifications` las muestra y abre la pantalla de cada una.

- Qué dicen y cuándo está en `widgets/reminders/model`, sin nada del teléfono, y lo comprueba `tests/widgets/reminders.test.ts`.
  iOS acepta 64 en espera; Nuvora deja 60.
- `entities/app-update/api/watch-updates.android.ts` busca versiones con la app cerrada. La tarea se define en `index.ts`,
  porque Android puede iniciar el código sin ninguna pantalla.
- Las caras del conejo están en `assets/images/rabbit` y los dibujos del perfil en `assets/images/avatars`, a 256 × 256.
  La cuenta guarda el nombre del dibujo: se puede cambiar la imagen, no el nombre. El logo usa algunos de ellos.

## Cambiar la base de datos

1. Edita las tablas en `src/server/db/schema`.
2. `bun run db:generate --name lo_que_cambia` escribe la migración en `drizzle/`. Léela.
3. `bun run db:migrate` la aplica a la base de tu `.env`.

Los saldos no se guardan: se suman cada vez. El índice `transactions_balance` tiene todo lo que esa suma necesita. Al
publicar una versión, `release.yml` aplica las migraciones a la base real.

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
    ├── repositories/  Leer y guardar cada tipo de dato
    ├── reports/       Resumen, historial y archivo de Excel: solo leen
    └── rules/         Saldos, reparto de ingresos y lo que comparten los demás
```

**¿Dónde va cada cosa?**

- Una pantalla: `pages/<tema>/ui`. Un formulario: `features/<acción>/ui`.
- Datos del servidor: TanStack Query en `entities/<entidad>/api`. Estado compartido de la interfaz:
  Zustand en `features/<acción>/model`.
- Leer o guardar un dato: `server/repositories`. Una regla que usan varios: `server/rules`. Todo registro que
  mueve dinero comprueba sus cuentas con `checkOpenAccounts`.
- Una regla de validación: el esquema de Zod en `entities/<entidad>/model`. Lo usan el formulario y la
  API, así que se escribe una sola vez.
- Un botón o campo genérico: `shared/ui`, en su grupo: `actions`, `form`, `layout`, `feedback`, `text` o `art`. Por dentro usa [gluestack-ui](https://gluestack.io/ui), cuyos
  componentes están copiados y adaptados en `shared/ui/gluestack`. Las pantallas usan solo `shared/ui`.
- Una pantalla para todos los tamaños: `useScreenSize` dice cuánto espacio hay, `Columns` pone dos partes lado a lado si
  caben y `CardGrid` pone las tarjetas en pares. `FormScreen` es angosta para que se lea bien, salvo en las pantallas
  de `isWideScreen`, en `shared/navigation`.
- Antes de escribir algo que quizá ya existe, mira estas piezas:
  - `shared/lib/fields.ts`: valor, nombre, nota y fecha, para los esquemas de Zod.
  - `shared/lib/lists.ts`: contar en singular y plural, quitar y poner en una lista, ordenar por fecha.
  - `shared/api/queries/record-query.ts`: pedir una lista o uno solo de sus registros.
  - `shared/ui`: `Press` (algo que se encoge al tocarlo), `usePending` (esperar y avisar si falla), `toOptions`,
    `convertedResolver` y `useRecordHeader` (título y lápiz de una pantalla).
  - `server/http/validate.ts`: `wasSaved`, para que un registro enviado dos veces se guarde una.
- Colores: `shared/theme/global.css` (clases) y `shared/theme/theme.ts` (iconos y navegación). Cambia
  los dos a la vez.
- Un ajuste del proyecto de Android que Expo no ofrece: un config plugin en `plugins/`, en TypeScript.
  Una función propia que use APIs de Android: un módulo de Expo en Kotlin. Hoy no hace falta ninguno.

La app sigue [Feature-Sliced Design](https://feature-sliced.design/): cada capa importa solo de las
que tiene debajo y a través del `index.ts` de cada módulo. `tests/project/architecture.test.ts` lo comprueba, y
también que ninguna carpeta junte demasiados archivos.

`server` queda fuera de esas capas. Solo la importan las rutas de `app/api` (Biome lo comprueba) y
de la app solo usa lo que hay en `model`, para no cargar componentes en el servidor.
