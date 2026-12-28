# Usar Nuvora

[← Volver al README](../README.md)

## Primeros pasos

Con una cuenta nueva, Inicio muestra tres pasos: crear una cuenta, registrar un movimiento y crear una cajita.
Cada uno se marca solo al hacerlo, y la guía se va al terminar o al tocar «Ocultar».

«Cómo funciona», en Perfil, explica qué es lo libre para gastar y para qué sirve cada parte.

## Transferencias

Pasan dinero de una cuenta a otra, como un retiro del cajero. No cuentan como gasto ni como ingreso, y no
pueden sacar de una cuenta lo que apartan sus cajitas.

## Movimientos que se repiten

Arriendo, servicios, suscripciones o tu salario: se crean una vez y Nuvora los anota en su fecha, cada
semana, quincena (el 15 y el último día), mes o año. Se anotan al abrir la app. En pausa no se anota nada, ni
se pone al día después.

## Cajitas

Apartan dinero dentro de una cuenta, sin sacarlo de ella. Cada una puede tener una meta, un aporte cada mes y
un porcentaje de cada ingreso.

Cada una se dibuja como una caja que se llena hacia su meta y se cierra al cumplirla. Si no tiene meta, solo
muestra que guarda algo.

Su color y su icono se eligen en «Aspecto», dentro de cada una, o en Personalizar › Cajitas.

## Personalizar

Está en Perfil › Personalizar, en tres partes:

- **Colores:** el color, el tema claro u oscuro y el negro puro.
- **Inicio:** el título, qué secciones muestra y en qué orden, la pantalla con la que abre la app en el teléfono
  y si los valores se ocultan.
- **Cajitas:** el color y el icono de cada una.

Una vista previa del Inicio cambia al momento. Todo se guarda solo en ese dispositivo. «Restablecer el aspecto» lo
deja como al principio, menos los valores ocultos, y el aviso permite deshacerlo.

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

## Recordatorios

Se activan en Perfil › Recordatorios, solo en Android y iOS: uno el día antes de cada pago que se repite
y otro diario para anotar los gastos. Los programa el propio teléfono, sin servidor, y nunca muestran
valores porque pueden aparecer en la pantalla bloqueada. Se cancelan al cerrar sesión.

## Bloqueo de la app

Se activa en Perfil, solo en Android y iOS. Es independiente del desbloqueo del teléfono: acepta la
huella o el rostro, o un PIN propio de Nuvora, pero no el PIN del teléfono.

- Android o iOS comprueban la huella o el rostro. Nuvora solo recibe si coincidió.
- El PIN se guarda como hash en el almacenamiento seguro del teléfono y no se envía al servidor.
- Desde el quinto PIN incorrecto hay que esperar, cada vez más. Con diez, el PIN deja de servir: se entra con
  la huella o el rostro, o cerrando la sesión y usando la contraseña.
- Quien olvida el PIN cierra la sesión y entra con su contraseña.
- Con el bloqueo activo, Android no permite capturas de pantalla: es la forma de ocultar el contenido
  en la lista de apps recientes.
- En iPhone, Face ID no funciona en Expo Go. Necesita un development build.

## Descargar tus datos y eliminar la cuenta

Las dos opciones están en Perfil. La descarga es un archivo que abre Excel, con todos tus movimientos y sin
contraseña. Eliminar la cuenta pide tu contraseña y borra todo lo que registraste; no se puede deshacer.
