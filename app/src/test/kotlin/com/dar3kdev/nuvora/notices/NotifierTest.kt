package com.dar3kdev.nuvora.notices

import android.Manifest
import android.app.AlarmManager
import android.app.Application
import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Intent
import android.os.Looper
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.MainActivity
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.place
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

private const val HOUR = 3_600_000L

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = Application::class)
class NotifierTest {
    private val app = RuntimeEnvironment.getApplication()
    private val manager = shadowOf(app.getSystemService(NotificationManager::class.java))
    private val alarms = shadowOf(app.getSystemService(AlarmManager::class.java))
    private val now = System.currentTimeMillis()
    private fun notice(title: String, at: Long) = Notice(title, "", Face.Hello, Place(screen = Screen.Debts), at)

    @Test
    fun `tells each one in its time, and wakes the phone up for the next`() = runBlocking {
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        val notifier = Notifier(app)
        notifier.schedule(listOf(notice("old", now - 13 * HOUR), notice("due", now), notice("next", now + HOUR)))
        assertEquals(now - 13 * HOUR, alarms.nextScheduledAlarm?.triggerAtMs)
        // As after the phone turns on: another one that reads what was saved.
        Notifier(app).tellDue(now)
        val shown = manager.allNotifications.single()
        assertEquals("due", shown.extras.getString(Notification.EXTRA_TITLE))
        val opens = shadowOf(shown.contentIntent).savedIntent
        assertEquals(Place(screen = Screen.Debts), opens.place())
        assertEquals(ComponentName(app, MainActivity::class.java), opens.component)
        assertEquals(listOf("next"), notifier.waiting().map(Notice::title))
        assertEquals(now + HOUR, alarms.scheduledAlarms.last().triggerAtMs)

        notifier.schedule(emptyList())
        assertNull(alarms.peekNextScheduledAlarm())
        assertEquals(emptyList<Notice>(), Notifier(app).waiting())
    }

    @Test
    @Config(application = FakeServerApp::class)
    fun `the alarm tells them without the app open`() = runBlocking {
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        val notifier = (app as FakeServerApp).notifier
        notifier.schedule(listOf(notice("due", now)))
        app.sendBroadcast(Intent(app, NoticeReceiver::class.java))
        withTimeout(10_000) {
            while (manager.size() == 0) {
                shadowOf(Looper.getMainLooper()).idle()
                delay(2)
            }
        }
        assertEquals("due", manager.allNotifications.single().extras.getString(Notification.EXTRA_TITLE))
    }

    @Test
    fun `says nothing without permission`() {
        shadowOf(app).denyPermissions(Manifest.permission.POST_NOTIFICATIONS)
        manager.setNotificationsEnabled(false)
        Notifier(app).show(notice("hidden", now))
        assertEquals(0, manager.size())
    }
}
