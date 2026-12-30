package com.ledger.nativeperformance

import android.app.Application
import android.os.SystemClock

internal interface LaunchClock {
    fun elapsedRealtime(): Long

    fun currentTimeMillis(): Long
}

internal object SystemLaunchClock : LaunchClock {
    override fun elapsedRealtime(): Long = SystemClock.elapsedRealtime()

    override fun currentTimeMillis(): Long = System.currentTimeMillis()
}

// Only the first JS run of the process reads it: a JS restart (RNRestart) does not start the process.
internal object LaunchRecord {
    private var processStartTime: Long? = null
    private var launchVisibilityTracker: LaunchVisibilityTracker? = null

    fun record(
        application: Application,
        launchRequestedAt: Long?,
        clock: LaunchClock = SystemLaunchClock,
    ) {
        val startTime = launchRequestedAt?.let { clock.currentTimeMillis() - (clock.elapsedRealtime() - it) }
        val tracker = launchRequestedAt?.let { LaunchVisibilityTracker(application, it, clock) }
        tracker?.start()
        synchronized(this) {
            processStartTime = startTime
            launchVisibilityTracker = tracker
        }
    }

    fun consumeProcessStartTime(): Long? = synchronized(this) {
        processStartTime.also { processStartTime = null }
    }

    fun consumeLaunchVisibility(): LaunchVisibility? {
        val tracker = synchronized(this) {
            launchVisibilityTracker.also { launchVisibilityTracker = null }
        }
        return tracker?.stop()
    }
}
