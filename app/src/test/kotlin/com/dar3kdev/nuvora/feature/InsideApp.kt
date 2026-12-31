package com.dar3kdev.nuvora.feature

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.core.app.ActivityScenario
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.MainActivity
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.opening
import org.junit.After
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

/** To test a feature inside the whole app, with a server that answers what the test says. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = FakeServerApp::class)
abstract class InsideApp {
    @get:Rule val screen = createEmptyComposeRule()
    protected val app = RuntimeEnvironment.getApplication() as FakeServerApp
    protected val server = app.server

    @After
    fun stop() = server.close()

    protected fun open(place: Screen, test: (ActivityScenario<MainActivity>) -> Unit) =
        ActivityScenario.launch<MainActivity>(app.opening(Place(screen = place))).use(test)

    protected fun until(what: String, done: () -> Boolean) = try {
        screen.waitUntil(10_000, done)
    } catch (_: ComposeTimeoutException) {
        val texts = screen.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.Text)).fetchSemanticsNodes()
        throw AssertionError("«$what» is not in ${texts.map { it.config[SemanticsProperties.Text] }}")
    }

    protected fun isSeen(text: String) = screen.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()
    protected fun see(text: String) = until(text) { isSeen(text) }
    protected fun gone(text: String) = until("gone: $text") { !isSeen(text) }

    protected fun touch(text: String) {
        see(text)
        screen.onAllNodesWithText(text).onLast().performClick()
        screen.waitForIdle()
    }

    protected fun reach(text: String) {
        see(text)
        screen.onNodeWithText(text).performScrollTo().performClick()
        screen.waitForIdle()
    }

    /** What the only one of these had inside. */
    protected fun sent(route: String) = server.bodies.single { it.startsWith("$route ") }
}
