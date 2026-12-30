# The rules in Rust are called by their name, and their structures are read with annotations.
-keepattributes RuntimeVisibleAnnotations,RuntimeInvisibleAnnotations,AnnotationDefault,Signature,InnerClasses,EnclosingMethod
-keep class com.sun.jna.** { *; }
-keep class * implements com.sun.jna.** { *; }
-keep class com.dar3kdev.nuvora.rules.** { *; }
-dontwarn java.awt.**
