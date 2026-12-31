# ADR-0003: MVVM con StateFlow y coroutines

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

Había un solo `NuvoraViewModel`, de unas 500 líneas, que lleva la sesión, la carga, lo pendiente, la conexión, el CSV y los avisos. Expone un `StateFlow`, pero `Answers`, `Saved`,
`AppLock` y `Updater` guardaban su estado con el de Compose, fuera de la interfaz. Los datos ya usan `suspend` y `Flow`.

## Decisión

- Cada funcionalidad que carga o guarda tiene su ViewModel, con un solo `StateFlow` de estado. Las que solo muestran, no.
- Queda un ViewModel general para la sesión y los datos comunes (`Book`), que varias pantallas usan.
- Fuera de la interfaz, el estado es `StateFlow`. El de Compose queda para lo que vive en la pantalla.
- Lo que se hace una vez es `suspend`; lo que cambia con el tiempo es `Flow`. Cada clase de `data` elige su hilo.

## Alternativas

### MVI, con acciones y un reductor

- **A favor:** un solo camino para cada cambio, fácil de rastrear.
- **En contra:** una clase por cada acción y más pasos para guardar un formulario.
- **Por qué no:** los formularios de la app son simples: validar, enviar y volver.

### Seguir con un solo ViewModel

- **A favor:** al guardar algo, todo se vuelve a leer desde un sitio.
- **En contra:** crece con cada función, y mezcla temas que no cambian juntos.
- **Por qué no:** es el archivo más difícil de cambiar con seguridad.

## Consecuencias

- **Mejora:** ViewModels pequeños que se prueban solos, y pantallas sin `NuvoraApi`.
- **Cuesta:** guardar en una funcionalidad debe avisar a las demás. Ese aviso queda en `data`, como hoy lo hace
  `Answers.version`.
- **Riesgo:** partirlo de una vez puede dañar el envío sin conexión. Lo cuida `NuvoraViewModelTest`, y se empieza solo con Deudas.

## Resultado con Deudas

`DebtsViewModel` carga y guarda; `DebtsRoute` lo une con las cuatro pantallas, que ya no conocen `NuvoraApi`.

- **Mejor:** cargar, guardar y fallar se prueban sin dibujar pantallas. El error de un formulario no pasa a otro, y salir
  mientras guarda no cierra una pantalla de más.
- **Peor:** son unas 150 líneas más. De ellas, unas 45 (volver a pedir, guardar una sola vez) repiten lo que ya hacen `ask` y
  `NuvoraViewModel`.

Conviene dejar Deudas así y no cambiar las demás de una vez. La segunda que lo necesite saca primero esas 45 líneas a un
sitio común.

## Resultado con Cajitas

Lo común salió a `FeatureViewModel`: leer una respuesta, volver a pedirla y guardar una sola vez. Lo que cada funcionalidad
necesita del resto de la app va junto en `AppLink`.

- **Más corto que repetirlo:** el ViewModel de Deudas bajó de unas 120 líneas a 29, y el de Cajitas tiene 37.
- **Las cajitas siguen en el `Book`**, porque Inicio, Cuentas y los widgets también las usan. `PocketsViewModel` solo lee el
  historial y guarda los cambios.

## Resultado con Cuentas

Una cuenta muestra dos respuestas: qué pagar de la tarjeta y las deudas. `AccountsViewModel` (20 líneas) lee la primera, que
solo usa Cuentas. Las deudas son de otra funcionalidad: `AccountsRoute` las toma de `Answers` con `ask`, como lo ya leído.

## Resultado con Movimientos

Un movimiento nuevo sin conexión espera en el teléfono. Eso sigue en `NuvoraViewModel.sendOrKeep`, junto a lo pendiente:
`MovementsViewModel` solo lo llama y dice si se guardó en el servidor o en el teléfono. Buscar no guarda nada, así que no tiene
ViewModel.

## Resultado con las demás

Categorías, Presupuestos, lo que se repite, Salario y Perfil siguen el mismo patrón, y `Write` ya no existe: ninguna pantalla
recibe a `NuvoraApi`. Lo que cambia al usuario usa `NuvoraViewModel.userLink`, que además vuelve a leer quién es.

Siguen en `NuvoraViewModel` las acciones que tocan la sesión o lo que está guardado en el teléfono: entrar y salir, el código de
recuperación, eliminar la cuenta, importar y descargar, y lo pendiente por enviar. También «Hoy no gasté», que es de Inicio.

## Cuándo revisarla

Si una funcionalidad necesita leer dos respuestas suyas a la vez: `FeatureViewModel` solo lleva una.
