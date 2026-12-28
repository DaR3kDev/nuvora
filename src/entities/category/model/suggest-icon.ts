import type { CategoryIcon } from './category';

/** How the words of a name start, without accents. The first match wins. */
const words: [CategoryIcon, string[]][] = [
  ['pets', ['mascota', 'perr', 'gat', 'veterinari']],
  ['clothes', ['ropa', 'zapat', 'vestido']],
  ['fuel', ['gasolin', 'combustible', 'tanque']],
  ['parking', ['parque', 'peaje']],
  ['motorbike', ['moto', 'motos']],
  ['bike', ['bici']],
  ['car', ['carro', 'auto', 'vehiculo']],
  ['transport', ['transporte', 'bus', 'taxi', 'metro', 'pasaje']],
  ['gym', ['gimnasio', 'gym']],
  ['sports', ['deporte', 'futbol', 'cancha']],
  ['beauty', ['peluqueria', 'barber', 'belleza', 'uñas', 'maquillaje', 'cosmetic']],
  ['subscriptions', ['suscripcion', 'membresia']],
  ['streaming', ['netflix', 'television', 'streaming', 'tv']],
  ['movies', ['cine', 'pelicula']],
  ['music', ['musica', 'spotify', 'concierto']],
  ['books', ['libro', 'papeleria']],
  ['medicine', ['medicina', 'medicamento', 'farmacia', 'drogueria']],
  ['dentist', ['odontolog', 'dentista', 'ortodoncia']],
  ['glasses', ['gafas', 'lentes', 'optica']],
  ['health', ['salud', 'medic', 'eps']],
  ['internet', ['internet', 'wifi']],
  ['phone', ['celular', 'telefono', 'recarga']],
  ['power', ['luz', 'energia', 'electricidad']],
  ['water', ['agua', 'acueducto']],
  ['bills', ['servicios', 'factura', 'recibo', 'gas']],
  ['rent', ['arriendo', 'alquiler', 'renta']],
  ['repairs', ['arreglo', 'reparacion', 'herramienta', 'mantenimiento']],
  ['furniture', ['mueble', 'decoracion']],
  ['laundry', ['lavanderia', 'aseo', 'limpieza']],
  ['plants', ['planta', 'jardin', 'flores']],
  ['home', ['casa', 'hogar', 'vivienda', 'apartamento']],
  ['coffee', ['cafe', 'tinto']],
  ['bread', ['pan', 'panaderia', 'desayuno']],
  ['sweets', ['dulce', 'helado', 'postre']],
  ['drinks', ['cerveza', 'trago', 'licor', 'bebida', 'rumba']],
  ['snacks', ['antojo', 'domicilio', 'pizza', 'mecato']],
  ['food', ['comida', 'restaurante', 'almuerzo', 'cena']],
  ['cart', ['mercado', 'compra', 'supermercado', 'tienda']],
  ['travel', ['viaje', 'vuelo', 'tiquete']],
  ['hotel', ['hotel', 'hospedaje']],
  ['beach', ['vacacion', 'playa', 'paseo']],
  ['baby', ['bebe', 'pañal', 'hij', 'niñ']],
  ['love', ['pareja', 'novi', 'espos']],
  ['friends', ['familia', 'amig', 'papa', 'mama']],
  ['party', ['fiesta', 'cumpleaños', 'navidad']],
  ['gift', ['regalo', 'detalle']],
  ['donations', ['donacion', 'diezmo', 'ofrenda', 'iglesia']],
  ['photos', ['foto']],
  ['education', ['educacion', 'estudio', 'colegio', 'universidad', 'curso', 'matricula']],
  ['tech', ['tecnologia', 'computador', 'portatil', 'electronic']],
  ['jewelry', ['joya', 'reloj', 'anillo']],
  ['shipping', ['envio', 'paquete', 'encomienda']],
  ['investments', ['inversion', 'acciones', 'interes', 'cdt', 'cripto']],
  ['sales', ['venta', 'negocio', 'emprendimiento']],
  ['work', ['trabajo', 'salario', 'sueldo', 'nomina', 'prima', 'honorarios', 'freelance']],
  ['card', ['tarjeta', 'cuota']],
  ['bank', ['banco', 'credito', 'prestamo']],
  ['taxes', ['impuesto', 'predial', 'declaracion', 'multa']],
  ['insurance', ['seguro', 'poliza', 'soat']],
  ['savings', ['ahorro', 'dinero']],
  ['cash', ['efectivo', 'propina']],
  ['fun', ['ocio', 'juego', 'entretenimiento', 'diversion', 'salida']],
];

/** The accents of the vowels go, and the tilde of the ñ stays: "año" is not "ano". */
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u0302\u0308]/g, '')
    .normalize('NFC');

/** Short ones have to be the whole word: "gas" is not "gastos", nor "pan" the start of "pantalla". */
const matches = (word: string, start: string) =>
  start.length <= 4 && !stems.has(start)
    ? word === start || word === `${start}s`
    : word.startsWith(start);
const stems = new Set(['perr', 'gat', 'bici', 'hij', 'niñ', 'novi', 'amig', 'foto', 'joya']);

/** The icon that goes with a name, or nothing when no word says it. */
export function suggestIcon(name: string): CategoryIcon | undefined {
  const said = plain(name).split(/[^a-zñ]+/);
  return words.find(([, starts]) =>
    starts.some((start) => said.some((word) => matches(word, start))),
  )?.[0];
}
