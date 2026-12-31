# ADR-0006: Archivos con lo último visto, sin Room

**Fecha:** 2026-12-30
**Estado:** propuesta
**Deciden:** DaR3kDev

## Contexto

El servidor guarda los datos y calcula los saldos. En el teléfono solo queda una copia de lo último visto, los movimientos por
enviar (`Outbox`), los ajustes y la sesión cifrada. Se leen completos y se reemplazan completos: no hay consultas.

## Decisión

Seguimos con archivos JSON (`PhoneFiles`, que escribe todo o nada), `SharedPreferences` para los ajustes y el almacén de claves de
Android para la sesión. No agregamos una base de datos. Se escribe fuera del hilo de la pantalla.

## Alternativas

### Room

- **A favor:** consultas, cambios que se observan con `Flow` y migraciones revisadas.
- **En contra:** tablas y conversiones para cerca de 10 modelos, y mantener dos copias de los datos de acuerdo. Para mostrar
  saldos sin conexión habría que repetir en el teléfono las reglas del servidor.
- **Por qué no:** resuelve buscar entre muchos datos locales, y la app no lo hace. Dos cálculos del saldo pueden no coincidir.

### DataStore para los ajustes

- **A favor:** no bloquea y se observa con `Flow`.
- **En contra:** se lee de forma asíncrona, y el tema debe estar listo antes de dibujar.
- **Por qué no:** los ajustes son un solo texto pequeño.

## Consecuencias

- **Mejora:** el servidor es la única verdad, y no hay migraciones en el teléfono.
- **Cuesta:** sin conexión solo se ve lo que ya se había abierto, y no se puede buscar.
- **Riesgo:** si cambia un modelo, la copia vieja no se puede leer. Ya se descarta sin fallar, pero lo mismo pasaría con los
  movimientos por enviar: sus campos nuevos deben tener un valor por defecto.

## Cuándo revisarla

Si se pide buscar o editar sin conexión, o ver el historial completo sin red.
