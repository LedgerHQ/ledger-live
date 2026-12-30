package com.ledger.nativeperformance

import android.app.Activity
import io.mockk.every
import io.mockk.mockk

internal class FakeLaunchClock(
    var elapsedRealtime: Long = 0,
    private val unixTimeAtBoot: Long = 1_700_000_000_000,
) : LaunchClock {
    override fun elapsedRealtime(): Long = elapsedRealtime

    override fun currentTimeMillis(): Long = unixTimeAtBoot + elapsedRealtime
}

internal fun fakeActivity(changingConfigurations: Boolean = false): Activity =
    mockk(relaxed = true) { every { isChangingConfigurations } returns changingConfigurations }
