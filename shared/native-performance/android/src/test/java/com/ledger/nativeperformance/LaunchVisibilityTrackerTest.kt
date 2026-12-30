package com.ledger.nativeperformance

import android.app.Application
import com.google.common.truth.Truth.assertThat
import io.mockk.mockk
import io.mockk.verify
import org.junit.Test

class LaunchVisibilityTrackerTest {
    private val application: Application = mockk(relaxed = true)
    private val clock = FakeLaunchClock(elapsedRealtime = 1_000)
    private val tracker = LaunchVisibilityTracker(application, launchRequestedAt = 1_000, clock)

    @Test
    fun `reports when the first screen was shown after the launch request`() {
        clock.elapsedRealtime = 1_600
        tracker.onActivityStarted(fakeActivity())

        assertThat(tracker.stop()).isEqualTo(
            LaunchVisibility(shownAfterMs = 600, backgroundMs = 0, isVisible = true),
        )
    }

    @Test
    fun `counts the time spent in the background after the first screen`() {
        val activity = fakeActivity()
        tracker.onActivityStarted(activity)
        clock.elapsedRealtime = 2_000
        tracker.onActivityStopped(activity)
        clock.elapsedRealtime = 32_000
        tracker.onActivityStarted(activity)

        assertThat(tracker.stop().backgroundMs).isEqualTo(30_000)
    }

    @Test
    fun `counts the ongoing background time when read while hidden`() {
        val activity = fakeActivity()
        tracker.onActivityStarted(activity)
        clock.elapsedRealtime = 2_000
        tracker.onActivityStopped(activity)
        clock.elapsedRealtime = 5_000

        assertThat(tracker.stop()).isEqualTo(
            LaunchVisibility(shownAfterMs = 0, backgroundMs = 3_000, isVisible = false),
        )
    }

    @Test
    fun `does not count a stop caused by a configuration change as background time`() {
        val rotatingActivity = fakeActivity(changingConfigurations = true)
        tracker.onActivityStarted(rotatingActivity)
        clock.elapsedRealtime = 2_000
        tracker.onActivityStopped(rotatingActivity)
        clock.elapsedRealtime = 2_300
        tracker.onActivityStarted(fakeActivity())

        assertThat(tracker.stop().backgroundMs).isEqualTo(0)
    }

    @Test
    fun `keeps the app visible while another activity is still started`() {
        val first = fakeActivity()
        tracker.onActivityStarted(first)
        tracker.onActivityStarted(fakeActivity())
        clock.elapsedRealtime = 2_000
        tracker.onActivityStopped(first)
        clock.elapsedRealtime = 9_000

        assertThat(tracker.stop()).isEqualTo(
            LaunchVisibility(shownAfterMs = 0, backgroundMs = 0, isVisible = true),
        )
    }

    @Test
    fun `reports no first screen when none was shown`() {
        assertThat(tracker.stop()).isEqualTo(
            LaunchVisibility(shownAfterMs = null, backgroundMs = 0, isVisible = false),
        )
    }

    @Test
    fun `ignores the lifecycle events that do not change what is on screen`() {
        val activity = fakeActivity()
        tracker.onActivityCreated(activity, null)
        tracker.onActivityResumed(activity)
        tracker.onActivityPaused(activity)
        tracker.onActivitySaveInstanceState(activity, mockk())
        tracker.onActivityDestroyed(activity)

        assertThat(tracker.stop()).isEqualTo(
            LaunchVisibility(shownAfterMs = null, backgroundMs = 0, isVisible = false),
        )
    }

    @Test
    fun `listens to the activity lifecycle from start to stop`() {
        tracker.start()
        tracker.stop()

        verify { application.registerActivityLifecycleCallbacks(tracker) }
        verify { application.unregisterActivityLifecycleCallbacks(tracker) }
    }
}
