package com.ledger.nativeperformance

import android.app.ActivityManager
import android.app.ActivityManager.RunningAppProcessInfo
import android.app.Application
import android.os.Process
import android.os.SystemClock
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.JavaOnlyMap
import com.google.common.truth.Truth.assertThat
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.mockkStatic
import io.mockk.runs
import io.mockk.slot
import io.mockk.unmockkAll
import org.junit.After
import org.junit.Before
import org.junit.Test

class AppStartupModuleTest {
    private val lifecycleCallbacks = slot<Application.ActivityLifecycleCallbacks>()
    private val application: Application = mockk(relaxed = true) {
        every { registerActivityLifecycleCallbacks(capture(lifecycleCallbacks)) } just runs
    }
    private val clock = FakeLaunchClock(elapsedRealtime = 1_000)
    private val module = AppStartupModule(mockk(relaxed = true))

    @Before
    fun mockTheSystem() {
        mockkStatic(Arguments::class, ActivityManager::class, Process::class, SystemClock::class)
        every { Arguments.createMap() } answers { JavaOnlyMap() }
    }

    @After
    fun forgetTheLaunch() {
        LaunchRecord.consumeProcessStartTime()
        LaunchRecord.consumeLaunchVisibility()
        unmockkAll()
    }

    private fun launchWithImportance(importance: Int) {
        every { ActivityManager.getMyMemoryState(any()) } answers {
            firstArg<RunningAppProcessInfo>().importance = importance
        }
        every { Process.getStartElapsedRealtime() } returns 1_000
        every { SystemClock.elapsedRealtime() } returns 3_000
        AppStartupModule.recordLaunch(application)
    }

    @Test
    fun `is registered under the name the JS side looks up`() {
        assertThat(module.name).isEqualTo("AppStartupModule")
    }

    @Test
    fun `records when a foreground launch was requested`() {
        launchWithImportance(RunningAppProcessInfo.IMPORTANCE_FOREGROUND)

        val twoSecondsAgo = (System.currentTimeMillis() - 2_000).toDouble()
        assertThat(module.getProcessStartTime()).isWithin(1_000.0).of(twoSecondsAgo)
    }

    @Test
    fun `records no launch when the process did not start in the foreground`() {
        launchWithImportance(RunningAppProcessInfo.IMPORTANCE_SERVICE)

        assertThat(module.getProcessStartTime()).isNull()
        assertThat(module.getLaunchVisibility()).isNull()
    }

    @Test
    fun `records no launch when the system cannot tell how the process started`() {
        every { ActivityManager.getMyMemoryState(any()) } throws SecurityException()

        AppStartupModule.recordLaunch(application)

        assertThat(module.getProcessStartTime()).isNull()
    }

    @Test
    fun `gives JS the process start time once`() {
        LaunchRecord.record(application, launchRequestedAt = 400, clock)

        assertThat(module.getProcessStartTime()).isEqualTo(1_700_000_000_400.0)
        assertThat(module.getProcessStartTime()).isNull()
    }

    @Test
    fun `gives JS the launch visibility once`() {
        LaunchRecord.record(application, launchRequestedAt = 400, clock)
        lifecycleCallbacks.captured.onActivityStarted(fakeActivity())

        val visibility = module.getLaunchVisibility()

        assertThat(visibility?.getDouble("shownAfterMs")).isEqualTo(600.0)
        assertThat(visibility?.getDouble("backgroundMs")).isEqualTo(0.0)
        assertThat(visibility?.getBoolean("isVisible")).isTrue()
        assertThat(module.getLaunchVisibility()).isNull()
    }

    @Test
    fun `leaves shownAfterMs out while no screen was shown`() {
        LaunchRecord.record(application, launchRequestedAt = 400, clock)

        val visibility = module.getLaunchVisibility()

        assertThat(visibility?.hasKey("shownAfterMs")).isFalse()
        assertThat(visibility?.getBoolean("isVisible")).isFalse()
    }
}
