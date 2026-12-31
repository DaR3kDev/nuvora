package com.dar3kdev.nuvora

import android.app.Application
import android.content.pm.PackageInfo
import java.io.File
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = Application::class)
class UpdaterTest {
    private val app = RuntimeEnvironment.getApplication()

    private fun file(name: String, version: String): File {
        val file = File(app.cacheDir, "$name-$version.apk").apply { writeText("") }
        val info = PackageInfo().apply {
            packageName = name
            versionName = version
        }
        shadowOf(app.packageManager).setPackageArchiveInfo(file.path, info)
        return file
    }

    @Test
    fun `only installs the version of this app that it offered`() {
        assertTrue(isUpdate(app, file(app.packageName, "9.0.0"), "9.0.0"))
        assertFalse(isUpdate(app, file("com.other.app", "9.0.0"), "9.0.0"))
        assertFalse(isUpdate(app, file(app.packageName, "2.0.0"), "9.0.0"))
        assertFalse(isUpdate(app, File(app.cacheDir, "nothing.apk"), "9.0.0"))
    }
}
