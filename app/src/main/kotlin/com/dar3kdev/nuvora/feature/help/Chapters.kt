package com.dar3kdev.nuvora.feature.help

import com.dar3kdev.nuvora.domain.rules.formatMoney

/** What is told of a limit or a goal: how much of `whole` there is. */
internal class Reach(val label: String, val amount: Long, val whole: Long, val detail: String)

/** One moment of the day of Rosa, with what she has decided until then. */
internal class Chapter(
    val title: String,
    val detail: String,
    /** What the large number is. */
    val label: String,
    /** What she does next. In the last one there is nothing left to do. */
    val next: String?,
    /** Minutes since midnight. */
    val minute: Int,
    val hour: String,
    /** Where the camera is in the land, in places, and where the rabbit waits in what is seen. */
    val place: Float,
    val spot: Float,
    val spent: Long = Story.GROCERIES,
    val aside: Long = Story.SET_ASIDE,
    val reach: Reach? = null,
) {
    val left get() = Story.START - spent - aside
}

private const val HOUR = 60

internal val chapters = listOf(
    Chapter(
        "Un cuaderno para tus cuentas",
        "Nuvora hace las sumas por ti. No se conecta con tu banco ni mueve tu dinero. Acompaña a ${Story.NAME} un día y mira cómo la usa.",
        "${Story.NAME} tiene en su banco", "Anotar su mercado",
        6 * HOUR + 15, "6 de la mañana", place = 0f, spot = 0.6f, spent = 0, aside = 0,
    ),
    Chapter(
        "Anotas lo que gastas",
        "${Story.NAME} hizo mercado. Tocó el botón +, escribió cuánto pagó y Nuvora hizo la resta. Lo que te entra se anota igual.",
        "Le quedan", "Guardar para su viaje", 10 * HOUR, "10 de la mañana", place = 1f, spot = 0.32f, aside = 0,
    ),
    Chapter(
        "Guardas para lo importante",
        "Quiere visitar a su hermana. Guarda en una cajita, como en un sobre con nombre. El dinero sigue en su banco.",
        "Libre para gastar", "Poner un tope", 15 * HOUR, "3 de la tarde", place = 2f, spot = 0.6f,
        reach = Reach("Cajita del viaje", Story.SET_ASIDE, Story.GOAL, "El pasaje cuesta ${formatMoney(Story.GOAL)}"),
    ),
    Chapter(
        "Te avisa antes de pasarte",
        "Decidió cuánto gastar en mercado al mes. También puedes anotar tus deudas y lo que pagas cada mes.",
        "Libre para gastar", "Terminar el día", 18 * HOUR, "6 de la tarde", place = 2.5f, spot = 0.3f,
        reach = Reach(
            "Mercado de este mes", Story.GROCERIES, Story.LIMIT,
            "Le quedan ${formatMoney(Story.LIMIT - Story.GROCERIES)} de ${formatMoney(Story.LIMIT)}",
        ),
    ),
    Chapter(
        "Y sabes cuánto puedes gastar",
        "${Story.NAME} puede gastar esto sin tocar lo del viaje. Es el número grande que verás al abrir Nuvora.",
        "Libre para gastar", null, 21 * HOUR + 30, "9 de la noche", place = 3f, spot = 0.3f,
    ),
)

/** Halfway between two chapters too, for the finger that goes from one to the other. */
internal fun between(at: Float, value: (Chapter) -> Float): Float {
    val from = at.toInt().coerceIn(chapters.indices)
    val to = (from + 1).coerceAtMost(chapters.lastIndex)
    return value(chapters[from]) + (value(chapters[to]) - value(chapters[from])) * (at - from).coerceIn(0f, 1f)
}
