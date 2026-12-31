// Nothing of Android here: it can be tested without a phone.
plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
}

kotlin { jvmToolchain(21) }

dependencies {
    api(libs.serialization.json)
    api(libs.coroutines.core)
    implementation(libs.okhttp)
    testImplementation(kotlin("test"))
    testImplementation(libs.mockwebserver)
}

tasks.test {
    useJUnitPlatform()
    // A server to try the real answers with: see LocalServerTest.
    providers.environmentVariable("NUVORA_TEST_SERVER").orNull?.let {
        environment("NUVORA_TEST_SERVER", it)
        // Gradle does not see what changes in the server.
        outputs.upToDateWhen { false }
        outputs.doNotCacheIf("it uses a server") { true }
    }
}
