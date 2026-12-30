package com.ledger.nativeperformance

import android.os.SystemClock

internal interface LaunchClock {
    fun elapsedRealtime(): Long

    fun currentTimeMillis(): Long
}

internal object SystemLaunchClock : LaunchClock {
    override fun elapsedRealtime(): Long = SystemClock.elapsedRealtime()

    override fun currentTimeMillis(): Long = System.currentTimeMillis()
}
