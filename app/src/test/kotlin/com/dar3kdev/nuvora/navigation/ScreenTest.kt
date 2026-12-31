package com.dar3kdev.nuvora.navigation

import com.dar3kdev.nuvora.domain.PocketMoveType
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.descriptors.elementDescriptors
import kotlinx.serialization.descriptors.elementNames
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Android keeps the open screens as text when the app is left: one that cannot be written closes it. */
class ScreenTest {
    @Test
    @OptIn(ExperimentalSerializationApi::class)
    fun `every screen can be kept`() {
        val screens = Screen.serializer().descriptor.elementDescriptors.last().elementDescriptors.toList()
        assertTrue("${screens.size}", screens.size > 30)
        assertEquals(emptyList<String>(), screens.filter { "type" in it.elementNames }.map { it.serialName })
    }

    @Test
    fun `the one that moves money comes back as it was`() {
        val screen: Screen = Screen.PocketMove("p1", PocketMoveType.Withdrawal)
        assertEquals(screen, Json.decodeFromString<Screen>(Json.encodeToString(screen)))
    }
}
