# AGP 9 rejects proguard-android.txt: no optimization, RN packages kept for Detox labels
-dontoptimize
-keeppackagenames com.facebook.react,com.facebook.react.**

-keep class com.facebook.react.turbomodule.** { *; }

# Hermes config, cf. https://reactnative.dev/docs/hermes#android
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

-keep class com.google.android.gms.common.ConnectionResult {
    int SUCCESS;
}
-keep class com.google.android.gms.ads.identifier.AdvertisingIdClient {
    com.google.android.gms.ads.identifier.AdvertisingIdClient$Info getAdvertisingIdInfo(android.content.Context);
}
-keep class com.google.android.gms.ads.identifier.AdvertisingIdClient$Info {
    java.lang.String getId();
    boolean isLimitAdTrackingEnabled();
}
-keep public class com.android.installreferrer.** { *; }

-keep class com.brentvatne.** { *; }
-keep class com.yqritc.** { *; }
-keep class com.google.android.exoplayer2.** { *; }

-keep class com.ledger.live.BuildConfig { *; }

# LIVE-37010: the HID transport passes a `cont::resume` callable reference inside a data
# class that gets interpolated into a log string. FunctionReference.toString() asks
# kotlin-reflect to render it, which resolves `resume` against ContinuationKt. The
# reference's JVM signature is a compile-time constant R8 never rewrites, so both the
# member and the Continuation type name must survive shrinking for the lookup to match.
-keep class kotlin.coroutines.ContinuationKt { *; }
-keepnames class kotlin.coroutines.Continuation

# Datadog Error Tracking groups ANRs by this class name
-keepnames class com.datadog.android.rum.internal.anr.ANRException
