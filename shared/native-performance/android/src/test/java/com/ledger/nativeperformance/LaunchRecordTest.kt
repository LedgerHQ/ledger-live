package com.ledger.nativeperformance

import android.app.Application
import com.google.common.truth.Truth.assertThat
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.runs
import io.mockk.verify
import org.junit.After
import org.junit.Test

class LaunchRecordTest {
    private val application: Application = mockk(relaxed = true)
    private val clock = FakeLaunchClock(elapsedRealtime = 5_000)

    @After
    fun forgetTheLaunch() {
        LaunchRecord.consumeProcessStartTime()
        LaunchRecord.consumeLaunchVisibility()
    }

    @Test
    fun `turns the launch request time into a Unix time`() {
        LaunchRecord.record(application, launchRequestedAt = 1_000, clock)

        assertThat(LaunchRecord.consumeProcessStartTime()).isEqualTo(1_700_000_001_000)
    }

    @Test
    fun `gives the process start time to the first read only`() {
        LaunchRecord.record(application, launchRequestedAt = 1_000, clock)
        LaunchRecord.consumeProcessStartTime()

        assertThat(LaunchRecord.consumeProcessStartTime()).isNull()
    }

    @Test
    fun `tracks the launch visibility until the first read`() {
        LaunchRecord.record(application, launchRequestedAt = 1_000, clock)

        assertThat(LaunchRecord.consumeLaunchVisibility()).isNotNull()
        assertThat(LaunchRecord.consumeLaunchVisibility()).isNull()
        verify { application.unregisterActivityLifecycleCallbacks(any()) }
    }

    @Test
    fun `stops tracking the previous launch when a launch is recorded again`() {
        val trackers = mutableListOf<Application.ActivityLifecycleCallbacks>()
        every { application.registerActivityLifecycleCallbacks(capture(trackers)) } just runs

        LaunchRecord.record(application, launchRequestedAt = 1_000, clock)
        LaunchRecord.record(application, launchRequestedAt = 2_000, clock)

        verify { application.unregisterActivityLifecycleCallbacks(trackers.first()) }
        verify(exactly = 0) { application.unregisterActivityLifecycleCallbacks(trackers.last()) }
    }

    @Test
    fun `records nothing for a launch that was not in the foreground`() {
        LaunchRecord.record(application, launchRequestedAt = null, clock)

        assertThat(LaunchRecord.consumeProcessStartTime()).isNull()
        assertThat(LaunchRecord.consumeLaunchVisibility()).isNull()
        verify(exactly = 0) { application.registerActivityLifecycleCallbacks(any()) }
    }
}
