package com.dar3kdev.nuvora.domain.rules

/** How the words of a name start, without accents. The first match wins. */
private val words = listOf(
    "pets" to listOf("mascota", "perr", "gat", "veterinari"),
    "clothes" to listOf("ropa", "zapat", "vestido"),
    "fuel" to listOf("gasolin", "combustible", "tanque"),
    "parking" to listOf("parque", "peaje"),
    "motorbike" to listOf("moto", "motos"),
    "bike" to listOf("bici"),
    "car" to listOf("carro", "auto", "vehiculo"),
    "transport" to listOf("transporte", "bus", "taxi", "metro", "pasaje"),
    "gym" to listOf("gimnasio", "gym"),
    "sports" to listOf("deporte", "futbol", "cancha"),
    "beauty" to listOf("peluqueria", "barber", "belleza", "uñas", "maquillaje", "cosmetic"),
    "subscriptions" to listOf("suscripcion", "membresia"),
    "streaming" to listOf("netflix", "television", "streaming", "tv"),
    "movies" to listOf("cine", "pelicula"),
    "music" to listOf("musica", "spotify", "concierto"),
    "books" to listOf("libro", "papeleria"),
    "medicine" to listOf("medicina", "medicamento", "farmacia", "drogueria"),
    "dentist" to listOf("odontolog", "dentista", "ortodoncia"),
    "glasses" to listOf("gafas", "lentes", "optica"),
    "health" to listOf("salud", "medic", "eps"),
    "internet" to listOf("internet", "wifi"),
    "phone" to listOf("celular", "telefono", "recarga"),
    "power" to listOf("luz", "energia", "electricidad"),
    "water" to listOf("agua", "acueducto"),
    "bills" to listOf("servicios", "factura", "recibo", "gas"),
    "rent" to listOf("arriendo", "alquiler", "renta"),
    "repairs" to listOf("arreglo", "reparacion", "herramienta", "mantenimiento"),
    "furniture" to listOf("mueble", "decoracion"),
    "laundry" to listOf("lavanderia", "aseo", "limpieza"),
    "plants" to listOf("planta", "jardin", "flores"),
    "home" to listOf("casa", "hogar", "vivienda", "apartamento"),
    "coffee" to listOf("cafe", "tinto"),
    "bread" to listOf("pan", "panaderia", "desayuno"),
    "sweets" to listOf("dulce", "helado", "postre"),
    "drinks" to listOf("cerveza", "trago", "licor", "bebida", "rumba"),
    "snacks" to listOf("antojo", "domicilio", "pizza", "mecato"),
    "food" to listOf("comida", "restaurante", "almuerzo", "cena"),
    "cart" to listOf("mercado", "compra", "supermercado", "tienda"),
    "travel" to listOf("viaje", "vuelo", "tiquete"),
    "hotel" to listOf("hotel", "hospedaje"),
    "beach" to listOf("vacacion", "playa", "paseo"),
    "baby" to listOf("bebe", "pañal", "hij", "niñ"),
    "love" to listOf("pareja", "novi", "espos"),
    "friends" to listOf("familia", "amig", "papa", "mama"),
    "party" to listOf("fiesta", "cumpleaños", "navidad"),
    "gift" to listOf("regalo", "detalle"),
    "donations" to listOf("donacion", "diezmo", "ofrenda", "iglesia"),
    "photos" to listOf("foto"),
    "education" to listOf("educacion", "estudio", "colegio", "universidad", "curso", "matricula"),
    "tech" to listOf("tecnologia", "computador", "portatil", "electronic"),
    "jewelry" to listOf("joya", "reloj", "anillo"),
    "shipping" to listOf("envio", "paquete", "encomienda"),
    "investments" to listOf("inversion", "acciones", "interes", "cdt", "cripto"),
    "sales" to listOf("venta", "negocio", "emprendimiento"),
    "work" to listOf("trabajo", "salario", "sueldo", "nomina", "prima", "honorarios", "freelance"),
    "card" to listOf("tarjeta", "cuota"),
    "bank" to listOf("banco", "credito", "prestamo"),
    "taxes" to listOf("impuesto", "predial", "declaracion", "multa"),
    "insurance" to listOf("seguro", "poliza", "soat"),
    "savings" to listOf("ahorro", "dinero"),
    "cash" to listOf("efectivo", "propina"),
    "fun" to listOf("ocio", "juego", "entretenimiento", "diversion", "salida"),
)

/** Short ones have to be the whole word, except these: "gas" is not "gastos". */
private val stems = setOf("perr", "gat", "bici", "hij", "niñ", "novi", "amig", "foto", "joya")

/** The accents of the vowels go, and the tilde of the ñ stays: "año" is not "ano". */
private fun plain(one: Char) = when (one) {
    'á', 'à', 'â', 'ä' -> 'a'
    'é', 'è', 'ê', 'ë' -> 'e'
    'í', 'ì', 'î', 'ï' -> 'i'
    'ó', 'ò', 'ô', 'ö' -> 'o'
    'ú', 'ù', 'û', 'ü' -> 'u'
    else -> one
}

private val between = Regex("[^a-zñ]+")

private fun matches(word: String, start: String) =
    if (start.length <= 4 && start !in stems) word == start || word == "${start}s" else word.startsWith(start)

/** The icon that goes with the name of a category, or null when no word says it. */
fun suggestIcon(name: String): String? {
    val said = name.lowercase().map(::plain).joinToString("").split(between)
    return words.firstOrNull { (_, starts) -> starts.any { start -> said.any { matches(it, start) } } }?.first
}
