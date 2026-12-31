package com.dar3kdev.nuvora

import com.dar3kdev.nuvora.data.PhoneFiles
import java.io.File
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = FakeServerApp::class)
class AnswersTest {
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val writing = CountDownLatch(1)
    private val disk = CountDownLatch(1)
    private var writer: Thread? = null

    /** A disk that takes as long as the test says. */
    private val folder = object : File(app.filesDir, "answers") {
        override fun mkdirs(): Boolean {
            writer = Thread.currentThread()
            writing.countDown()
            disk.await()
            return super.mkdirs()
        }
    }
    private val answers = Answers(app.api, PhoneFiles(folder))

    @After fun stop() = app.server.close()

    @Test
    fun `writes in another thread`() = runBlocking {
        disk.countDown()
        answers.get(Questions.recurring)
        assertTrue(File(folder, "recurring.json").exists())
        assertFalse(writer === Thread.currentThread())
    }

    @Test
    fun `what was being written when they signed out is deleted too`() = runBlocking {
        val asking = launch { answers.get(Questions.recurring) }
        while (writing.count > 0) delay(2)
        // This one waits for the disk, but forgets at once.
        val clearing = launch(start = CoroutineStart.UNDISPATCHED) { answers.clear() }
        assertNull(answers.known(Questions.recurring.key))
        disk.countDown()
        asking.join()
        clearing.join()
        assertFalse(folder.exists())
    }
}
