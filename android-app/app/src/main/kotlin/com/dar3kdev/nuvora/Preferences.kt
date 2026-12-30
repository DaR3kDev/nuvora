package com.dar3kdev.nuvora

import android.content.Context
import androidx.annotation.DrawableRes
import kotlinx.serialization.Serializable

enum class ThemeMode(val label: String) { System("Automático"), Light("Claro"), Dark("Oscuro") }

enum class Accent(val label: String) {
    Violet("Violeta"), Blue("Azul"), Teal("Turquesa"), Olive("Oliva"),
    Amber("Ámbar"), Orange("Naranja"), Pink("Fucsia"), Graphite("Grafito"),
}

/** How thick the lines of the icons are. */
enum class IconLine(val label: String) { Thin("Finos"), Normal("Normales"), Thick("Gruesos") }

/** What the mark of the app looks like inside of it. The one on the phone's screen is always the same. */
enum class LogoLook(val label: String, @DrawableRes val image: Int) {
    Rabbit("Conejo", R.drawable.logo), Fox("Zorro", R.drawable.avatar_fox), Owl("Búho", R.drawable.avatar_owl),
    Mountain("Montaña", R.drawable.avatar_mountain), Sunset("Atardecer", R.drawable.avatar_sunset),
    Forest("Bosque", R.drawable.avatar_forest), Balloon("Globo", R.drawable.avatar_balloon),
    Plant("Planta", R.drawable.avatar_plant),
}

/** Parts of the first screen that can be left out. The balance and the month always show. */
enum class HomePart(val label: String) {
    Streak("Racha de días"), Shortcuts("Accesos directos"), Salary("Reparto del salario"),
    Budgets("Presupuestos"), Categories("En qué gastaste"), Recent("Últimos movimientos"),
}

/** Where the first screen can take to in one touch. */
enum class Shortcut(val label: String) {
    Budgets("Presupuestos"), Debts("Deudas"), Recurring("Se repiten"), Transfer("Transferir"),
    Salary("Salario"), Compare("Comparar"), Categories("Categorías"), Search("Buscar"),
}

/** What a pocket looks like here. */
@Serializable
data class PocketLook(val color: Accent? = null, val icon: String? = null)

/** A part of the id is enough to tell pockets apart. */
fun lookKey(pocketId: String) = pocketId.take(8)

/** How this phone shows the app. It stays on it, also after signing out. */
@Serializable
data class Preferences(
    val mode: ThemeMode = ThemeMode.System,
    val accent: Accent = Accent.Violet,
    /** Black instead of dark gray, for screens that turn off their black dots. */
    val pureBlack: Boolean = false,
    val logo: LogoLook = LogoLook.Rabbit,
    val iconLine: IconLine = IconLine.Normal,
    val hideAmounts: Boolean = false,
    val hiddenParts: Set<HomePart> = emptySet(),
    /** From top to bottom. */
    val partOrder: List<HomePart> = emptyList(),
    /** In the order they were chosen. */
    val shortcuts: List<Shortcut> = listOf(Shortcut.Budgets, Shortcut.Debts, Shortcut.Recurring),
    /** Over the first screen. Empty for the name of the person. */
    val homeTitle: String = "",
    /** The section that opens first, by its place. */
    val startSection: Int = 0,
    val welcomeSeen: Boolean = false,
    /** The first steps, which the person hid or finished. */
    val guideHidden: Boolean = false,
    /** The offer to turn on the reminders, answered. */
    val remindersOffered: Boolean = false,
    /** Whether to look for new versions with the app closed. */
    val announceUpdates: Boolean = true,
    /** The last month whose summary was seen or left aside. */
    val summarySeen: String = "",
    /** Of the last movement, to offer it in the next one. */
    val lastAccountId: String = "",
    /** The one a new movement starts with. Empty for the last one used. */
    val usualAccountId: String = "",
    val categoriesByName: Boolean = false,
    /** Saving a new movement leaves its form ready for another. */
    val keepAdding: Boolean = false,
    val pocketLooks: Map<String, PocketLook> = emptyMap(),
) {
    fun lookOf(pocketId: String) = pocketLooks[lookKey(pocketId)] ?: PocketLook()

    /** The ones that are newer than the saved order go at the end. */
    val homeParts: List<HomePart> get() = (partOrder + HomePart.entries).distinct()

    /** As the app came. Hiding the amounts is privacy, and what was already seen stays seen. */
    fun original() = Preferences(
        hideAmounts = hideAmounts, welcomeSeen = welcomeSeen, guideHidden = guideHidden,
        remindersOffered = remindersOffered, announceUpdates = announceUpdates,
        summarySeen = summarySeen, lastAccountId = lastAccountId,
    )
}

class PreferenceStore(context: Context) {
    private val saved = context.saved("all", Preferences())
    val now: Preferences get() = saved.now

    fun change(update: Preferences.() -> Preferences) = saved.set(now.update())
}
