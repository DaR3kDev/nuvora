/// How the words of a name start, without accents. The first match wins.
const WORDS: &[(&str, &[&str])] = &[
    ("pets", &["mascota", "perr", "gat", "veterinari"]),
    ("clothes", &["ropa", "zapat", "vestido"]),
    ("fuel", &["gasolin", "combustible", "tanque"]),
    ("parking", &["parque", "peaje"]),
    ("motorbike", &["moto", "motos"]),
    ("bike", &["bici"]),
    ("car", &["carro", "auto", "vehiculo"]),
    (
        "transport",
        &["transporte", "bus", "taxi", "metro", "pasaje"],
    ),
    ("gym", &["gimnasio", "gym"]),
    ("sports", &["deporte", "futbol", "cancha"]),
    (
        "beauty",
        &[
            "peluqueria",
            "barber",
            "belleza",
            "uñas",
            "maquillaje",
            "cosmetic",
        ],
    ),
    ("subscriptions", &["suscripcion", "membresia"]),
    ("streaming", &["netflix", "television", "streaming", "tv"]),
    ("movies", &["cine", "pelicula"]),
    ("music", &["musica", "spotify", "concierto"]),
    ("books", &["libro", "papeleria"]),
    (
        "medicine",
        &["medicina", "medicamento", "farmacia", "drogueria"],
    ),
    ("dentist", &["odontolog", "dentista", "ortodoncia"]),
    ("glasses", &["gafas", "lentes", "optica"]),
    ("health", &["salud", "medic", "eps"]),
    ("internet", &["internet", "wifi"]),
    ("phone", &["celular", "telefono", "recarga"]),
    ("power", &["luz", "energia", "electricidad"]),
    ("water", &["agua", "acueducto"]),
    ("bills", &["servicios", "factura", "recibo", "gas"]),
    ("rent", &["arriendo", "alquiler", "renta"]),
    (
        "repairs",
        &["arreglo", "reparacion", "herramienta", "mantenimiento"],
    ),
    ("furniture", &["mueble", "decoracion"]),
    ("laundry", &["lavanderia", "aseo", "limpieza"]),
    ("plants", &["planta", "jardin", "flores"]),
    ("home", &["casa", "hogar", "vivienda", "apartamento"]),
    ("coffee", &["cafe", "tinto"]),
    ("bread", &["pan", "panaderia", "desayuno"]),
    ("sweets", &["dulce", "helado", "postre"]),
    ("drinks", &["cerveza", "trago", "licor", "bebida", "rumba"]),
    ("snacks", &["antojo", "domicilio", "pizza", "mecato"]),
    ("food", &["comida", "restaurante", "almuerzo", "cena"]),
    ("cart", &["mercado", "compra", "supermercado", "tienda"]),
    ("travel", &["viaje", "vuelo", "tiquete"]),
    ("hotel", &["hotel", "hospedaje"]),
    ("beach", &["vacacion", "playa", "paseo"]),
    ("baby", &["bebe", "pañal", "hij", "niñ"]),
    ("love", &["pareja", "novi", "espos"]),
    ("friends", &["familia", "amig", "papa", "mama"]),
    ("party", &["fiesta", "cumpleaños", "navidad"]),
    ("gift", &["regalo", "detalle"]),
    ("donations", &["donacion", "diezmo", "ofrenda", "iglesia"]),
    ("photos", &["foto"]),
    (
        "education",
        &[
            "educacion",
            "estudio",
            "colegio",
            "universidad",
            "curso",
            "matricula",
        ],
    ),
    (
        "tech",
        &["tecnologia", "computador", "portatil", "electronic"],
    ),
    ("jewelry", &["joya", "reloj", "anillo"]),
    ("shipping", &["envio", "paquete", "encomienda"]),
    (
        "investments",
        &["inversion", "acciones", "interes", "cdt", "cripto"],
    ),
    ("sales", &["venta", "negocio", "emprendimiento"]),
    (
        "work",
        &[
            "trabajo",
            "salario",
            "sueldo",
            "nomina",
            "prima",
            "honorarios",
            "freelance",
        ],
    ),
    ("card", &["tarjeta", "cuota"]),
    ("bank", &["banco", "credito", "prestamo"]),
    ("taxes", &["impuesto", "predial", "declaracion", "multa"]),
    ("insurance", &["seguro", "poliza", "soat"]),
    ("savings", &["ahorro", "dinero"]),
    ("cash", &["efectivo", "propina"]),
    (
        "fun",
        &["ocio", "juego", "entretenimiento", "diversion", "salida"],
    ),
];

/// Short ones have to be the whole word, except these: "gas" is not "gastos".
const STEMS: [&str; 9] = [
    "perr", "gat", "bici", "hij", "niñ", "novi", "amig", "foto", "joya",
];

/// The accents of the vowels go, and the tilde of the ñ stays: "año" is not "ano".
fn plain(one: char) -> char {
    match one {
        'á' | 'à' | 'â' | 'ä' => 'a',
        'é' | 'è' | 'ê' | 'ë' => 'e',
        'í' | 'ì' | 'î' | 'ï' => 'i',
        'ó' | 'ò' | 'ô' | 'ö' => 'o',
        'ú' | 'ù' | 'û' | 'ü' => 'u',
        _ => one,
    }
}

fn matches(word: &str, start: &str) -> bool {
    if start.chars().count() <= 4 && !STEMS.contains(&start) {
        word.strip_prefix(start)
            .is_some_and(|rest| matches!(rest, "" | "s"))
    } else {
        word.starts_with(start)
    }
}

/// The icon that goes with the name of a category, or nothing when no word says it.
#[uniffi::export]
pub fn suggest_icon(name: String) -> Option<String> {
    let name: String = name.to_lowercase().chars().map(plain).collect();
    let said: Vec<&str> = name
        .split(|one: char| !one.is_ascii_lowercase() && one != 'ñ')
        .collect();
    WORDS
        .iter()
        .find(|(_, starts)| {
            starts
                .iter()
                .any(|start| said.iter().any(|word| matches(word, start)))
        })
        .map(|(icon, _)| (*icon).to_owned())
}
