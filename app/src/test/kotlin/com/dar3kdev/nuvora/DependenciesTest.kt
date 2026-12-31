package com.dar3kdev.nuvora

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

private const val APP = "com.dar3kdev.nuvora"

/** What each folder may use, besides itself. The app itself, which puts everything together, is not here. */
private val allowed = mapOf(
    "domain" to emptySet(),
    "data" to setOf("domain"),
    "design" to setOf("domain"),
    "navigation" to setOf("domain"),
    "platform" to setOf("design", "domain", "data"),
)

/** Who may use whom, as `docs/arquitectura.md` says. The compiler does not look at it inside a module. */
class DependenciesTest {
    private class Import(val file: String, val used: String) {
        val from = file.substringBefore('/', "")
        val to = used.substringBefore('.', "")
        override fun toString() = "$file -> $used"
    }

    private val imports = listOf("src/main", "../core/src/main").flatMap { module ->
        val folder = File("$module/kotlin/${APP.replace('.', '/')}")
        folder.walk().filter { it.extension == "kt" }.flatMap { file ->
            file.readLines().filter { it.startsWith("import $APP.") && it != "import $APP.R" }
                .map { Import(file.relativeTo(folder).invariantSeparatorsPath, it.removePrefix("import $APP.")) }
        }
    }

    private fun check(what: String, isWrong: (Import) -> Boolean) =
        assertEquals(what, emptyList<Import>(), imports.filter(isWrong))

    @Test
    fun `each folder only uses the ones below`() {
        assertTrue("${allowed.keys}", imports.map(Import::from).containsAll(allowed.keys))
        check("See the order in docs/arquitectura.md") { it.to != it.from && it.to !in (allowed[it.from] ?: return@check false) }
    }

    @Test
    fun `only the activity knows the screens`() = check("Move what they share out of feature") {
        it.to == "feature" && it.from != "feature" && it.file != "MainActivity.kt"
    }

    /** `App` and `Sections`, which are over all of them, do. */
    @Test
    fun `a feature does not know another`() = check("Move what they share to feature/shared or to design") {
        val (own, other) = listOf(it.file.split('/'), it.used.split('.'))
        it.from == "feature" && own.size > 2 && it.to == "feature" && other[1] != own[1] && other[1] != "shared"
    }

    @Test
    fun `the notices and the widgets do not know each other`() = check("Join them in Outside") {
        setOf(it.from, it.to) == setOf("notices", "widgets")
    }
}
