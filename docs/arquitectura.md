# Arquitectura

[← Volver al README](../README.md)

Cómo está hecha la app hoy, qué conviene mejorar y las reglas para el código nuevo. El porqué de cada decisión está en los
[ADR](adr/README.md). Análisis del 30 de diciembre de 2026, sobre la versión 3.0.0. La organización de carpetas
ya está aplicada; el resto avanza por los pasos del final.

## Diagnóstico

Una app de Android con un servidor aparte, [nuvora-api](https://github.com/DaR3kDev/nuvora-api), que guarda los datos y calcula
los saldos. La app muestra, valida antes de enviar y guarda lo último visto para abrir sin conexión. Son unas 12.000 líneas en
dos módulos.

| Módulo | Qué tiene | Depende de |
| ------ | --------- | ---------- |
| `core` | Modelos y reglas del dinero y las fechas (`domain`); `NuvoraApi`, movimientos por enviar y archivos (`data`) | Nada de Android |
| `app`  | Pantallas (`feature`), un `NuvoraViewModel`, avisos (`notices`), widgets (`widgets`), bloqueo y actualización | `core` |

**Tecnologías:** Kotlin 2.5, Compose con Material 3, Glance, WorkManager, coroutines, OkHttp 5, kotlinx.serialization, JUnit,
Robolectric y MockWebServer. Sin Hilt, Room, Retrofit ni MockK.

### Lo que ya está bien

- `core` no conoce Android: el compilador impide mezclarlo, y se prueba en segundos.
- Las reglas (`domain.rules`) son funciones puras y no dependen de nada más del proyecto.
- Casi todas las pantallas reciben datos y funciones, no el ViewModel. Por eso se prueban y se dibujan sin teléfono.
- El id de cada registro se elige en la app: reintentar no duplica dinero.

### Lo que conviene mejorar

| # | Problema | Dónde | Consecuencia |
| - | -------- | ----- | ------------ |
| 1 | **Resuelto.** Se escribía en disco, con `fsync`, en el hilo de la pantalla | `Answers`, `Outbox`, `Notifier`, `WidgetBoard` | La app podía trabarse un momento |
| 2 | **Resuelto.** `NuvoraViewModel` no tenía pruebas en GitHub | `NuvoraViewModelTest`, `AnswersTest` | Un error al entrar, cargar o enviar podía pasar sin verse |
| 3 | Un solo ViewModel de 475 líneas lleva la sesión, la carga, lo pendiente, la conexión, el CSV y los avisos | `NuvoraViewModel.kt` | Todo cambio pasa por él |
| 4 | Las pantallas llamaban a la red (resuelto): `Write` recibía un `suspend NuvoraApi.() -> Unit` | `feature` | La interfaz conocía las rutas del servidor. Ahora solo los ViewModel |
| 5 | **Resuelto.** Los avisos, los widgets y el ViewModel importaban `ui`, y `ui` los importaba a ellos | `navigation`, `design` | No se podía mover ni probar una parte sola |
| 6 | **Resuelto.** Había dos formas de guardar estado: `StateFlow` y el estado de Compose fuera de la interfaz | `Saved`, `Answers`, `AppLock`, `Updater` | Los datos dependían de Compose |
| 7 | **Resuelto.** `ui` tenía unos 35 archivos sin agrupar | `feature`, `design` | Costaba encontrar lo de cada tema |

## Las decisiones propuestas

| Propuesta | ¿Encaja? | Decisión |
| --------- | -------- | -------- |
| Clean Architecture | Sí, sin capas vacías | [Adoptar, con dos módulos](adr/0001-clean-architecture-pragmatica.md) |
| Feature-First | Sí | [Adoptar, con paquetes](adr/0002-organizacion-por-funcionalidad.md) |
| MVVM, StateFlow, Coroutines y Flow | Sí, ya están a medias | [Adoptar, un ViewModel por funcionalidad](adr/0003-mvvm-con-stateflow.md) |
| Jetpack Compose | Ya está | [Mantener](adr/0004-jetpack-compose.md) |
| Hilt | Todavía no | [Inyección a mano](adr/0005-inyeccion-a-mano.md) |
| Room | No | [Archivos con lo último visto](adr/0006-archivos-en-vez-de-room.md) |
| Retrofit + Kotlinx Serialization | Solo la segunda | [OkHttp con Kotlinx Serialization](adr/0007-okhttp-sin-retrofit.md) |
| JUnit + MockK | Solo el primero | [JUnit con dobles escritos a mano](adr/0008-pruebas-sin-mockk.md) |

## Cómo está organizada

```text
core/
  domain/       Modelos, reglas (rules/) y lectura de CSV. Kotlin puro
  data/         NuvoraApi, Outbox, archivos y sesión
app/
  design/       Colores, iconos, dibujos, campos y botones. No conoce las pantallas ni los ajustes
  navigation/   Screen, Section, Place y Navigator
  feature/      App y Sections, que juntan las pantallas, y una carpeta por funcionalidad:
    accounts/ budgets/ categories/ debts/ help/ home/ importing/ movements/ pockets/
    profile/ recurring/ reports/ salary/ session/ settings/ update/
    shared/     Lo que usan varias y sabe de dinero o de los ajustes: el tema, una fila de movimiento
  notices/      Los avisos
  widgets/      Los widgets de la pantalla de inicio
  platform/     Lo que toca Android: preferencias, bloqueo y claves
  (raíz)        Lo que une todo: MainActivity, NuvoraApp, NuvoraViewModel, FeatureViewModel, Answers, Outside,
                Updater
```

Todas esas carpetas salen de pantallas que ya existen.

### Quién depende de quién

```text
feature ──► design, navigation, platform, data, domain
notices, widgets ──► design, navigation, data, domain
platform ──► design, data, domain
design, navigation ──► domain
data ──► domain
domain ──► nada
```

- Una funcionalidad no importa a otra. Lo que comparten baja a `feature/shared`, `design` o `domain`.
- `domain` y `data` no importan Android ni Compose.
- Solo `MainActivity` importa las pantallas.
- `DependenciesTest` cuida estas reglas: falla si un archivo importa lo que no debe.
- `NuvoraApp` crea los objetos y los entrega. Nadie más los busca.

### Qué hace cada parte

| Parte | Hace | No hace |
| ----- | ---- | ------- |
| Pantalla | Dibuja un estado y avisa lo que tocó la persona | Llamar a la red, leer archivos |
| ViewModel | Guarda el estado, llama a los datos y convierte los errores en textos | Conocer `Context` o Compose |
| Datos (`data`) | Pide, guarda y reintenta. Cambia de hilo por su cuenta | Decidir qué se muestra |
| Reglas (`domain`) | Calcula y valida, siempre igual con los mismos datos | Guardar estado |

### Convenciones

- **Nombres:** `DebtsScreen`, `DebtsViewModel`, `DebtsState`. Las funciones, por lo que hacen: `checkDebt`, `formatMoney`.
- **Estado:** una `data class` que no cambia. El ViewModel tiene un `MutableStateFlow` privado y expone un `StateFlow`.
- **Cuánto dura:** el ViewModel de una funcionalidad vive mientras su pantalla está abierta. Lo crea su `Route`, como `DebtsRoute`.
- **Leer y guardar:** lo común está en `FeatureViewModel`. Cada una solo dice qué pregunta, qué guarda y qué avisa.
- **Leer un `StateFlow` en una pantalla:** con `collectAsState`. Con `.value` se dibuja una vez y no cambia más: solo sirve dentro de
  una acción, como tocar un botón.
- **Girar el teléfono:** la navegación es la misma después, para que lo que se estaba guardando cierre su formulario.
- **Lo que se escribe en un formulario** se queda en la pantalla, con `rememberSaveable`.
- **Suspender:** lo que tarda es `suspend` y se puede llamar desde el hilo de la pantalla.
- **Escribir en disco:** de a una por archivo (`Mutex`) y hasta el final (`NonCancellable`): cerrar sesión o salir no la deja a medias.
- **Interfaces:** solo con dos implementaciones reales, contando la de las pruebas. Una clase no lleva su interfaz por costumbre.
- **Casos de uso:** una función de `domain` cuando dos ViewModels necesitan lo mismo. No una clase por cada acción.
- **Repositorios:** una clase cuando junta varias fuentes, como `Answers`. Si solo repite a `NuvoraApi`, sobra.
- **Modelos:** uno solo por dato, el que llega del servidor. Se separa cuando la pantalla necesite algo distinto.
- **Compartir:** algo sale de su funcionalidad cuando lo usan dos, no antes.
- **Tamaño:** un archivo que pasa de unas 300 líneas suele tener dos temas.

## En qué orden

Cada paso se publica solo y deja la app funcionando.

1. **Red de seguridad (hecho):** escribir en disco fuera del hilo de la pantalla y probar `NuvoraViewModel` con MockWebServer.
2. **Romper los círculos (hecho):** `Screen`, `Section` y `Place` están en `navigation`, y lo compartido fuera de `ui`.
3. **Mover carpetas (hecho)** a `domain`, `data`, `design` y `feature`, sin cambiar código.
4. **Una funcionalidad de prueba (hecho):** Deudas, con su ViewModel y sin `NuvoraApi` en la pantalla. El resultado está en el
   [ADR 0003](adr/0003-mvvm-con-stateflow.md#resultado-con-deudas).
5. **Sacar el estado de Compose (hecho)** de `Saved`, `Answers`, `AppLock` y `Updater`. Quedan `ImportDraft` y `ExportDraft`, los
   archivos que entran y salen, y `arriving`, en `NuvoraViewModel`: solo los usa la pantalla.
6. **Las demás funcionalidades (hecho):** todas las que guardan algo suyo usan `FeatureViewModel`, igual que Deudas. Lo que sigue
   en `NuvoraViewModel`, y por qué, está en el [ADR 0003](adr/0003-mvvm-con-stateflow.md#resultado-con-las-demás).
