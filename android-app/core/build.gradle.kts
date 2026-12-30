// Nothing of Android here: it can be tested without a phone.
plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
}

kotlin { jvmToolchain(21) }

val rust = rootDir.resolveSibling("rust")
val built = rust.resolve("target/debug")

// For this computer: to write the Kotlin that calls the rules, and to test with them.
val buildRules by tasks.registering(Exec::class) {
    workingDir = rust
    commandLine("cargo", "build", "--package", "nuvora-rules", "--features", "bindgen")
    inputs.files(fileTree(rust) { include("Cargo.*", "rules/src/**", "rules/*.toml") })
    outputs.file(built.resolve(System.mapLibraryName("nuvora_rules")))
}

val writeBindings by tasks.registering(Exec::class) {
    val library = buildRules.map { it.outputs.files.singleFile }
    val folder = layout.buildDirectory.dir("generated/rules")
    inputs.files(library)
    outputs.dir(folder)
    workingDir = rust
    commandLine(
        built.resolve("uniffi-bindgen").path, "generate", built.resolve(System.mapLibraryName("nuvora_rules")).path,
        "--language", "kotlin", "--no-format", "--out-dir", folder.get().asFile.path,
    )
    dependsOn(buildRules)
}

sourceSets.main { kotlin.srcDir(writeBindings) }

dependencies {
    api(libs.serialization.json)
    api(libs.coroutines.core)
    implementation(libs.okhttp)
    // The app brings the one for Android.
    compileOnly(libs.jna)
    testImplementation(libs.jna)
    testImplementation(kotlin("test"))
    testImplementation(libs.mockwebserver)
}

tasks.test {
    useJUnitPlatform()
    systemProperty("jna.library.path", built.path)
    // A server to try the real answers with: see LocalServerTest.
    providers.environmentVariable("NUVORA_TEST_SERVER").orNull?.let {
        environment("NUVORA_TEST_SERVER", it)
        // Gradle does not see what changes in the server.
        outputs.upToDateWhen { false }
        outputs.doNotCacheIf("it uses a server") { true }
    }
}
