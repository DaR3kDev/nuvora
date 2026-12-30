package com.dar3kdev.nuvora

import android.app.Application
import com.dar3kdev.nuvora.core.NuvoraApi

open class NuvoraApp : Application() {
    open val api by lazy { NuvoraApi(BuildConfig.SERVER, SecureSessionStore(this)) }
}
