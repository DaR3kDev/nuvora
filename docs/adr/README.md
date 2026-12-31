# Decisiones de arquitectura (ADR)

[← Volver a Arquitectura](../arquitectura.md)

Cada archivo cuenta una decisión: el problema, lo que se eligió, lo que se descartó y qué cuesta. Una decisión no se borra: si
cambia, se escribe otra que la reemplaza. Para una nueva, copia [template.md](template.md).

| ADR | Decisión | Estado | Fecha |
| --- | -------- | ------ | ----- |
| [0001](0001-clean-architecture-pragmatica.md) | Clean Architecture con dos módulos | propuesta | 2026-12-30 |
| [0002](0002-organizacion-por-funcionalidad.md) | Organizar por funcionalidad, con paquetes | propuesta | 2026-12-30 |
| [0003](0003-mvvm-con-stateflow.md) | MVVM con StateFlow y coroutines | propuesta | 2026-12-30 |
| [0004](0004-jetpack-compose.md) | Jetpack Compose para las pantallas | propuesta | 2026-12-30 |
| [0005](0005-inyeccion-a-mano.md) | Inyección a mano, sin Hilt por ahora | propuesta | 2026-12-30 |
| [0006](0006-archivos-en-vez-de-room.md) | Archivos con lo último visto, sin Room | propuesta | 2026-12-30 |
| [0007](0007-okhttp-sin-retrofit.md) | OkHttp con Kotlinx Serialization, sin Retrofit | propuesta | 2026-12-30 |
| [0008](0008-pruebas-sin-mockk.md) | JUnit con dobles escritos a mano, sin MockK | propuesta | 2026-12-30 |

Estados: propuesta → aceptada → reemplazada por otra, o retirada.
