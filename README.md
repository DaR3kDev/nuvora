<h1 align="center">
  <img src="assets/images/icon.png" width="144" alt=""><br>
  Nuvora
</h1>

<p align="center"><strong>Lleva tus cuentas, gastos y ahorros en pesos colombianos, sin hojas de cálculo.</strong></p>

<p align="center">
  <a href="https://github.com/DaR3kDev/nuvora/releases/latest"><strong>Descargar</strong></a> ·
  <a href="#instalar-y-empezar">Instalar y empezar</a> ·
  <a href="#dentro-de-nuvora">Dentro de Nuvora</a> ·
  <a href="#actualizaciones-y-datos">Actualizaciones y datos</a> ·
  <a href="#desarrollo">Desarrollo</a> ·
  <a href="CHANGELOG.md">Cambios</a>
</p>

<p align="center">
  <img src="docs/images/inicio.jpg" width="250" alt="Inicio: el dinero libre para gastar, lo apartado en cajitas y el resumen del mes">
  <img src="docs/images/anotar.jpg" width="250" alt="Anotar un gasto: «Lo de siempre» llena el formulario con un toque">
  <img src="docs/images/movimientos.jpg" width="250" alt="Movimientos: ingresos, gastos y transferencias por día">
  <img src="docs/images/resumen.jpg" width="250" alt="Resumen del mes: cuánto te quedó y en qué se fue, en frases cortas">
  <img src="docs/images/comparar.jpg" width="250" alt="Comparar meses: los gastos de los últimos seis meses">
  <img src="docs/images/personalizar.jpg" width="250" alt="Personalizar: el tema, ocho logos y el grosor de los iconos">
</p>

Nuvora te dice cuánto tienes, en qué se va y cuánto puedes apartar. Anotas un gasto en segundos, separas dinero en
cajitas para tus metas y repartes tu salario como quieras. Es gratis y no se conecta con tu banco.

## Instalar y empezar

| Android                                                                                                            | Navegador                                           |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| [Descarga el APK](https://github.com/DaR3kDev/nuvora/releases/latest/download/Nuvora.apk) y ábrelo en tu teléfono. | Entra a [nuvora.expo.app](https://nuvora.expo.app). |

Todavía no está en Google Play, así que Android pide permiso para instalarla. En iPhone se usa en Safari: con Compartir ›
Agregar a inicio queda con su icono. [Qué cambia en iPhone](docs/uso.md#en-iphone)

1. Crea tu usuario con un nombre y una contraseña. No hace falta un correo. Guarda el código que te da Nuvora: es la
   única forma de entrar si olvidas la contraseña.
2. Agrega tus cuentas, como el banco o el efectivo, con lo que tienen hoy.
3. Pulsa **+** para anotar un gasto, un ingreso o una transferencia.

La misma cuenta funciona en el teléfono y en el navegador.

## Dentro de Nuvora

| Dónde                          | Qué puedes hacer                                                                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Inicio**                     | Ver cuánto tienes disponible, lo que entró y salió en el mes y en qué gastaste.                                                               |
| **Movimientos**                | Revisar cada mes y buscar por texto, tipo, fechas o valor.                                                                                    |
| **Lo de siempre**              | Anotar con un toque el gasto que repites por el mismo valor. [Lo de siempre](docs/uso.md#lo-de-siempre)                                       |
| **Cajitas**                    | Apartar dinero para una meta, con un aporte cada mes o un porcentaje de cada ingreso. [Cajitas](docs/uso.md#cajitas)                          |
| **Cuentas**                    | Llevar el saldo de cada una y pasar dinero entre ellas. [Transferencias](docs/uso.md#transferencias)                                          |
| **Tarjetas de crédito**        | Saber cuánto pagar, cuándo y cuánto cupo queda. [Tarjetas](docs/uso.md#tarjetas-de-crédito)                                                   |
| **Presupuestos**               | Poner un tope al mes a cada categoría. [Presupuestos](docs/uso.md#presupuestos)                                                               |
| **Deudas y préstamos**         | Llevar lo que debes y lo que te deben, con cada abono. [Deudas](docs/uso.md#deudas-y-préstamos)                                               |
| **Reparto del salario**        | Dividirlo en las partes que quieras y ver cuánto queda en cada una. [Cómo se calcula](docs/uso.md#reparto-del-salario)                        |
| **Movimientos que se repiten** | Anotar una sola vez el arriendo, los servicios o tu salario. [Cómo funcionan](docs/uso.md#movimientos-que-se-repiten)                         |
| **Comparar meses**             | Ver tus últimos seis meses y qué categorías cambiaron.                                                                                        |
| **Resumen del mes**            | Leer en frases cortas cuánto te quedó y en qué se fue.                                                                                        |
| **Racha de días**              | Ver cuántos días seguidos llevas anotando. Los días sin gastos también cuentan. [Racha](docs/uso.md#racha-de-días)                            |
| **Recordatorios**              | Recibir los avisos de un conejo: anotar tus gastos, tus pagos y tus presupuestos. Solo en Android. [Recordatorios](docs/uso.md#recordatorios) |
| **Widgets de Android**         | Tener en la pantalla de inicio tu saldo, tus metas o un acceso para anotar. [Widgets](docs/widgets.md)                                        |
| **Personalizar**               | Elegir el color, el tema, el logo, los iconos y qué se ve en Inicio. [Personalizar](docs/uso.md#personalizar)                                 |
| **Perfil**                     | Elegir tu dibujo entre 24 animales, paisajes y objetos, cambiar tu contraseña y ver tus dispositivos.                                         |

### Privacidad

La app no habla directamente con la base de datos: todo pasa por un servidor que solo te entrega lo tuyo. Puedes
bloquear la app con tu huella, tu rostro o un PIN, y ni la huella ni el PIN salen del teléfono. Los recordatorios nunca muestran
valores, y las contraseñas más usadas, como `12345678`, no se aceptan. [Cómo funciona el bloqueo](docs/uso.md#bloqueo-de-la-app)

## Actualizaciones y datos

La versión del navegador siempre es la última. En Android, la app avisa cuando sale una y la instala ella misma: no pierdes nada,
porque tus datos están en tu cuenta y no en el teléfono.

Desde **Perfil** puedes descargar todos tus movimientos en un archivo para Excel, o eliminar tu cuenta con todo lo que
registraste.

## Desarrollo

Nuvora está hecha en [Kotlin](https://kotlinlang.org) con Jetpack Compose. El servidor está en [nuvora-api](https://github.com/DaR3kDev/nuvora-api).

```sh
git clone https://github.com/DaR3kDev/nuvora.git
cd nuvora
./gradlew :app:assembleRelease
```

- [Preparar, compilar y probar](docs/desarrollo.md), con la estructura del proyecto.
- [Arquitectura](docs/arquitectura.md) y sus [decisiones](docs/adr/README.md).
- [Diseño](docs/diseno.md): los paisajes, el conejo y los componentes.
- [Publicar una versión](docs/publicar.md).
- [Widgets de Android](docs/widgets.md).

## Licencia

[MIT](LICENSE): cualquiera puede usar, copiar, cambiar y vender el código, siempre que conserve el aviso de autoría.
