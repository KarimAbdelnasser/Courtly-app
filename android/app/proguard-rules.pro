# Courtly ProGuard/R8 rules.
# The app uses only framework classes and org.json (no reflection-based
# serialization), so no keep rules are required for correctness.
# Keep BuildConfig readable in stack traces / diagnostics.
-keep class app.courtly.BuildConfig { *; }
# Preserve line numbers for Play Console crash reports.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
