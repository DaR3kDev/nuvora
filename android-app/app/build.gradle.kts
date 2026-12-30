import javax.inject.Inject
import org.gradle.process.ExecOperations

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
}

val rust = rootDir.resolveSibling("rust")
val processors = listOf("arm64-v8a", "armeabi-v7a", "x86_64")

/** The rules in Rust, for the processor of each phone. */
abstract class BuildRules @Inject constructor(private val exec: ExecOperations) : DefaultTask() {
    @get:InputFiles @get:PathSensitive(PathSensitivity.RELATIVE) abstract val sources: ConfigurableFileCollection
    @get:Input abstract val abis: ListProperty<String>
    @get:Internal abstract val folderOfRust: DirectoryProperty
    @get:Internal abstract val ndk: DirectoryProperty
    @get:OutputDirectory abstract val folder: DirectoryProperty

    @TaskAction
    fun build() {
        exec.exec {
            workingDir(folderOfRust)
            environment("ANDROID_NDK_HOME", ndk.get().asFile.path)
            commandLine("cargo", "ndk", "--platform", "26", "--output-dir", folder.get().asFile.path)
            abis.get().forEach { args("--target", it) }
            args("build", "--release", "--package", "nuvora-rules")
        }
    }
}

val buildRules by tasks.registering(BuildRules::class) {
    sources.from(fileTree(rust) { include("Cargo.*", "rules/src/**", "rules/*.toml") })
    abis = processors
    folderOfRust = rust
    ndk = androidComponents.sdkComponents.ndkDirectory
}

android {
    namespace = "com.dar3kdev.nuvora"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }

    ndkVersion = "30.0.16248370"

    defaultConfig {
        // Another app next to the current one, to compare them. It takes its place when it is ready.
        applicationId = "com.dar3kdev.nuvora.next"
        minSdk = 26
        targetSdk = 36
        versionCode = 3
        versionName = "3.0.0-prueba.3"
        // Another server only to try things: ./gradlew assembleDebug -Pserver=http://10.0.2.2:8124
        val server = providers.gradleProperty("server").getOrElse("https://nuvora.expo.app")
        buildConfigField("String", "SERVER", "\"$server\"")
        // Phones, and the emulator of a computer.
        ndk.abiFilters += processors
        manifestPlaceholders["cleartext"] = server.startsWith("http://")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Signed to be tried on a phone. The one to publish needs the key of the current app.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    // The screens are drawn and used on the computer, without a phone.
    testOptions.unitTests {
        isIncludeAndroidResources = true
        all { test ->
            test.maxParallelForks = 2
            test.systemProperty("jna.library.path", rust.resolve("target/debug").path)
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

androidComponents.onVariants { variant ->
    variant.sources.jniLibs?.addGeneratedSourceDirectory(buildRules, BuildRules::folder)
}

dependencies {
    implementation(project(":core"))
    implementation(platform(libs.compose.bom))
    implementation(libs.activity.compose)
    implementation(libs.compose.material3)
    implementation(libs.compose.tooling.preview)
    implementation(libs.coroutines.android)
    implementation(libs.glance)
    implementation(variantOf(libs.jna) { artifactType("aar") })
    implementation(libs.lifecycle.runtime)
    implementation(libs.lifecycle.viewmodel)
    implementation(libs.work)
    debugImplementation(libs.compose.tooling)
    debugImplementation(libs.compose.ui.test.manifest)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test)
    testImplementation(libs.jna)
    testImplementation(libs.robolectric)
}
