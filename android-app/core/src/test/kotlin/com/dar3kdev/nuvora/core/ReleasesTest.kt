package com.dar3kdev.nuvora.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ReleasesTest {
    private val page = "https://github.com/DaR3kDev/nuvora/releases/download"

    private fun answer(url: String = "$page/v2.1.0/Nuvora.apk", tag: String = "v2.1.0", name: String = "Nuvora.apk") = """{"tag_name":"$tag",
        "body":"Hola\n\n## Novedades\n\n- Una cosa\n  en dos líneas.\n- Otra - con guion.\n\n---\n\n- Fuera","other":1,
        "assets":[{"name":"$name","size":116774843,"browser_download_url":"$url"}]}"""

    @Test
    fun `reads a version and what it brings`() {
        val notes = listOf("Una cosa en dos líneas.", "Otra - con guion.")
        assertEquals(Release("2.1.0", 116_774_843, "$page/v2.1.0/Nuvora.apk", notes), toRelease(answer()))
        assertEquals("117 MB", formatSize(116_774_843))
    }

    @Test
    fun `never offers something that is not an app of Nuvora`() {
        assertNull(toRelease(answer("https://example.com/Nuvora.apk")))
        assertNull(toRelease(answer("$page/v1.0.0/Nuvora.apk")))
        assertNull(toRelease(answer(name = "Otra.apk")))
        assertNull(toRelease(answer(tag = "v2.1.0-beta")))
        assertNull(toRelease("""{"message":"API rate limit exceeded"}"""))
    }

    @Test
    fun `compares versions by number`() {
        assertTrue(isNewer("2.10.0", "2.9.9"))
        assertTrue(isNewer("3.0.0", "2.9.9"))
        assertFalse(isNewer("2.1.0", "2.1.0"))
        assertFalse(isNewer("2.0.9", "2.1.0"))
        // The one to try is told from the published one by its end.
        assertFalse(isNewer("2.2.0", "3.0.0-prueba.3"))
    }
}
