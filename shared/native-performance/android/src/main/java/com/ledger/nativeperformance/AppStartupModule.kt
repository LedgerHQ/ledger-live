package com.ledger.nativeperformance

import android.app.ActivityManager
import android.app.Application
import android.os.Build
import android.os.Process
import android.os.SystemClock
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap

// A process started in the background (push, broadcast) may show the app much later: no start time then.
class AppStartupModule(
    reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = NAME

    // Only the first JS run of the process gets it: a JS restart (RNRestart) does not start the process.
    @ReactMethod(isBlockingSynchronousMethod = true)
    fun getProcessStartTime(): Double? = consumeProcessStartTime()?.toDouble()

    @ReactMethod(isBlockingSynchronousMethod = true)
    fun getLaunchVisibility(): WritableMap? = consumeLaunchVisibility()?.toWritableMap()

    companion object {
        const val NAME = "AppStartupModule"

        private var processStartTime: Long? = null
        private var launchVisibilityTracker: LaunchVisibilityTracker? = null

        // Call first in Application.onCreate, while the launch reason is still known.
        fun recordLaunch(application: Application) {
            val launchRequestedAt = runCatching { readForegroundLaunchRequestedAt() }.getOrNull()
            val startTime = launchRequestedAt?.let { toUnixTime(it) }
            val tracker = launchRequestedAt?.let { LaunchVisibilityTracker(application, it) }
            tracker?.start()
            synchronized(this) {
                processStartTime = startTime
                launchVisibilityTracker = tracker
            }
        }

        private fun consumeProcessStartTime(): Long? = synchronized(this) {
            processStartTime.also { processStartTime = null }
        }

        private fun consumeLaunchVisibility(): LaunchVisibility? {
            val tracker = synchronized(this) {
                launchVisibilityTracker.also { launchVisibilityTracker = null }
            }
            return tracker?.stop()
        }

        private fun readForegroundLaunchRequestedAt(): Long? {
            val processInfo = ActivityManager.RunningAppProcessInfo()
            ActivityManager.getMyMemoryState(processInfo)
            val launchedInForeground =
                processInfo.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
            if (!launchedInForeground) return null

            // A pre-forked process (USAP) can start long before the launch is requested
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                Process.getStartRequestedElapsedRealtime()
            } else {
                Process.getStartElapsedRealtime()
            }
        }

        private fun toUnixTime(elapsedRealtime: Long): Long =
            System.currentTimeMillis() - (SystemClock.elapsedRealtime() - elapsedRealtime)
    }
}

private fun LaunchVisibility.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        shownAfterMs?.let { putDouble("shownAfterMs", it.toDouble()) }
        putDouble("backgroundMs", backgroundMs.toDouble())
        putBoolean("isVisible", isVisible)
    }
