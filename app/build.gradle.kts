import groovy.json.JsonSlurper

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
}

/**
 * The key of the published app, as Expo gave it, in its `credentials.json`. With it this builds the app that
 * takes its place; without it, another one that is installed next to it.
 */
val credentials = providers.gradleProperty("credentials").orNull?.let(rootDir::resolve)

/** In `gradle.properties`: the CI compares it with the tag. */
val version = providers.gradleProperty("nuvora.version").get()

android {
    namespace = "com.dar3kdev.nuvora"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }

    defaultConfig {
        applicationId = if (credentials == null) "com.dar3kdev.nuvora.next" else "com.dar3kdev.nuvora"
        minSdk = 26
        targetSdk = 36
        // Expo counted the versions before the third one by one: these are always higher.
        versionCode = version.split(".").fold(0) { code, part -> code * 100 + part.toInt() }
        versionName = if (credentials == null) "$version-prueba" else version
        // Another server only to try things: ./gradlew assembleDebug -Pserver=http://10.0.2.2:8787
        val server = providers.gradleProperty("server").getOrElse("https://nuvora-api.villegasdeveloper.workers.dev")
        require(credentials == null || server.startsWith("https://")) { "The published app only talks to a server with HTTPS" }
        buildConfigField("String", "SERVER", "\"$server\"")
        manifestPlaceholders["label"] = if (credentials == null) "Nuvora 3" else "Nuvora"
        manifestPlaceholders["cleartext"] = server.startsWith("http://")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    if (credentials != null) signingConfigs.create("published") {
        val text = providers.fileContents(layout.projectDirectory.file(credentials.path)).asText.get()
        val key = ((JsonSlurper().parseText(text) as Map<*, *>)["android"] as Map<*, *>)["keystore"] as Map<*, *>
        storeFile = credentials.resolveSibling(key["keystorePath"] as String)
        storePassword = key["keystorePassword"] as String
        keyAlias = key["keyAlias"] as String
        keyPassword = key["keyPassword"] as String
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName(if (credentials == null) "debug" else "published")
        }
    }

    // The screens are drawn and used on the computer, without a phone.
    testOptions.unitTests {
        isIncludeAndroidResources = true
        all { test ->
            test.maxParallelForks = 2
            // The whole app with a server of this computer: see WholeAppTest.
            providers.environmentVariable("NUVORA_TEST_SERVER").orNull?.let {
                test.environment("NUVORA_TEST_SERVER", it)
                // Gradle does not see what changes in the server.
                test.outputs.upToDateWhen { false }
                test.outputs.doNotCacheIf("it uses a server") { true }
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
}

dependencies {
    implementation(project(":core"))
    implementation(platform(libs.compose.bom))
    implementation(libs.activity.compose)
    implementation(libs.compose.material3)
    implementation(libs.compose.tooling.preview)
    implementation(libs.coroutines.android)
    implementation(libs.glance)
    implementation(libs.lifecycle.runtime)
    implementation(libs.lifecycle.viewmodel)
    implementation(libs.work)
    debugImplementation(libs.compose.tooling)
    debugImplementation(libs.compose.ui.test.manifest)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test)
    testImplementation(libs.mockwebserver)
    testImplementation(libs.okhttp)
    testImplementation(libs.robolectric)
}
