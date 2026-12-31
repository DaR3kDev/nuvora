# Diseño

[← Volver al README](../README.md)

La app ocurre en **un solo lugar**: un camino entre montañas. Cada sección es un tramo de ese camino, y el conejo va contigo de
uno a otro. Todo se dibuja con código, sin imágenes ni librerías de animación.

## El día y la noche

El paisaje tiene la hora del teléfono: amanecer (5 a 7), día (7 a 17), atardecer (17 a 19) y noche (19 a 5). No es el tema claro
u oscuro: con el tema oscuro el paisaje sigue en su hora, con menos brillo.

![Un día entero](images/catalogo-dia.jpg)

| Archivo | De qué se ocupa |
| ------- | --------------- |
| `DayCycle` | La hora. `DaySchedule` dice cuándo empieza cada parte y `DayClock` avanza cada minuto, solo con la app a la vista |
| `Ambience` | Los colores de cada minuto. `UnderSky` los da a todo lo que tiene dentro |
| `Heavens` | El cielo, el sol, la luna, las estrellas y las sombras |
| `World`, `Nature` | La tierra: montañas, lago, árboles, faroles, flores y animales |

- Para cambiar las horas: `rememberDayClock(DaySchedule(dawn = 6 * 60, day = 8 * 60))`, en minutos desde la medianoche.
- El sol y la luna cruzan el cielo. Las sombras caen al otro lado y son largas cuando están bajos.
- Al oscurecer salen las estrellas una a una, se encienden los faroles y se cierran las flores.
- De día y de noche los colores no cambian, así que nada se vuelve a componer. En los otros dos cambian una vez por minuto.
- Lo que se escribe sobre el cielo va dentro de `OverSky`. Una prueba exige contraste de 4,5 en cada minuto, en los dos temas.
- Las estrellas no aparecen a la altura de los valores: junto a una cifra parecerían otro punto.

## La llegada

`ArrivalScreen` recibe a quien no ha entrado. El paisaje empieza dos horas y media antes y llega a la hora actual mientras el
conejo entra a saltos. La primera vez, «Empezar» abre el recorrido de Rosa; después lleva a crear la cuenta.

![La llegada](images/llegada.jpg)

## El recorrido

`WelcomeScreen` cuenta un día de Rosa, del amanecer a la noche. Cada botón dice lo que ella hace, y con eso cambian el número
grande y la barra que reparte su dinero. Al deslizar, el sol y el paisaje siguen el dedo. `Chapters` tiene los textos, las horas y
los valores.

![El recorrido](images/recorrido.jpg)

## La profundidad

`World` tiene capas: cielo, nubes, montañas, bosque y camino. Al deslizar entre secciones, cada una se mueve según lo lejos que
está; al bajar por la página, las de atrás se quedan atrás. Todas se recortan con la tierra: ninguna asoma tras las tarjetas. Las demás pantallas llevan `Horizon`: otro tramo, quieto, para que
nada se mueva junto a un formulario.

## El conejo

![El conejo](images/catalogo-conejo.jpg)

| Qué pasa | Qué hace |
| -------- | -------- |
| Nada | Respira, parpadea, mueve las orejas y olfatea |
| Cambias de sección | Te sigue a saltos |
| Lo tocas, o tocas el suelo | Salta, o va a mirar |
| Cambia tu dinero | Salta dos veces, y el valor cuenta hasta el nuevo |
| Ocultas los valores | Cierra los ojos |
| El PIN no es, o vas a borrar algo | Se preocupa |

`Walker` decide dónde está y `rabbit` lo dibuja de lado. `RabbitFace` lo dibuja de frente, con cuatro ánimos.

## Los componentes

![Los componentes](images/catalogo-piezas.jpg)

| Para | Usa |
| ---- | --- |
| Pantalla, formulario | `Page`, `FormPage` |
| Acción | `MainButton`, `SecondButton`, `SymbolButton`, `TwoAnswers` |
| Elegir | `Segments` (dos a cuatro), `Choice`, `Tile` y `Grid`, `SwitchRow`, `IconChoices` |
| Escribir | `MoneyField`, `TextField`, `NoteField`, `DateField`, `UserField`, `PasswordField` |
| Agrupar | `CardBox`, `Part`, `Folded`, `MoneyRow`, `Line` |
| Avance | `Bar`, `Stops` (etapas con bandera), `PocketBox` |
| Avisar | `RabbitCard`, `Confirm`, `ErrorText`, el aviso de abajo (`Said`) |
| Esperar o no tener nada | `Loading`, `Skeleton`, `Empty`, `Landscape` |

Todos están en `design`, o en `feature/shared` si saben de dinero. Antes de crear uno, mira si sirve alguno de estos. No hay
carruseles, menú lateral, migas de pan ni deslizadores: ninguna pantalla los necesita.

## El movimiento

- Lo que se toca cede con `Modifier.yields` y vuelve con `settle()`, casi sin rebote.
- Entrar a una pantalla la trae de la derecha; volver la devuelve hacia allá. Duran un tercio de segundo.
- Quien quita las animaciones en su teléfono ve todo quieto, sin perder nada.
- Lo que se mueve despacio se dibuja unas 30 veces por segundo; solo un salto usa todos los cuadros. Fuera de la vista no se
  dibuja.

## Por qué sin librerías

| Librería | Por qué no |
| -------- | ---------- |
| Rive, Lottie | Necesitan archivos hechos en su editor. Los dibujos ya eran código, y así cambian de color con la hora |
| Coil | No hay imágenes que descargar |
| Lucide, Material Symbols | La app ya usa Tabler completa. Mezclar rompería el estilo |
| Material 3 Adaptive | La app ya se acomoda a tabletas con lo que tiene |
| Blender, 3D | Nada lo necesita |

Las imágenes salen de `CatalogTest`, y `MotionTest` graba un viaje entre dos secciones en `app/build/screens`.
