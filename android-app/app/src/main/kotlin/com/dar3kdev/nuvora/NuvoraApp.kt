package com.dar3kdev.nuvora

import android.app.Application
import androidx.work.Configuration
import com.dar3kdev.nuvora.core.NuvoraApi
import com.dar3kdev.nuvora.core.PhoneFiles
import com.dar3kdev.nuvora.notices.Notifier
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.widgets.WidgetBoard
import com.dar3kdev.nuvora.widgets.WidgetSettings
import java.io.File

open class NuvoraApp : Application(), Configuration.Provider {
    /** The works in the background start when they are first needed, not with the app. */
    override val workManagerConfiguration get() = Configuration.Builder().build()

    open val api by lazy { NuvoraApi(BuildConfig.SERVER, SecureSessionStore(this)) }
    val preferences by lazy { PreferenceStore(this) }
    val files by lazy { PhoneFiles(File(filesDir, "nuvora")) }
    val lock by lazy { AppLock(this) }
    val answers by lazy { Answers(api, PhoneFiles(File(filesDir, "nuvora-answers"))) }

    // What is seen of it out of it.
    val reminders by lazy { saved<ReminderSettings?>("reminders", null) }
    val widgets by lazy { saved<WidgetSettings?>("widgets", null) }

    /** When each budget that is nearly spent was told. */
    val toldBudgets by lazy { saved<Map<String, Long>>("told-budgets", emptyMap()) }
    val notifier by lazy { Notifier(this) }
    val board by lazy { WidgetBoard(this) }
    val outside by lazy { Outside(this) }
    val updater by lazy { Updater(this) }

    override fun onCreate() {
        super.onCreate()
        OldApp(this).bring()
        if (CAN_UPDATE) updater.watch(preferences.now.announceUpdates)
    }
}
