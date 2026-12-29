package com.ledger.nativeperformance

import android.app.Activity
import android.app.Application
import android.os.Bundle
import android.os.SystemClock

internal data class LaunchVisibility(
    val shownAfterMs: Long?,
    val backgroundMs: Long,
    val isVisible: Boolean,
)

internal class LaunchVisibilityTracker(
    private val application: Application,
    private val launchRequestedAt: Long,
) : Application.ActivityLifecycleCallbacks {

    private var startedActivities = 0
    private var firstShownAt: Long? = null
    private var hiddenSince: Long? = null
    private var completedBackgroundMs = 0L

    fun start() = application.registerActivityLifecycleCallbacks(this)

    @Synchronized
    fun stop(): LaunchVisibility {
        application.unregisterActivityLifecycleCallbacks(this)
        val ongoingBackgroundMs = hiddenSince?.let { SystemClock.elapsedRealtime() - it } ?: 0L
        return LaunchVisibility(
            shownAfterMs = firstShownAt?.let { it - launchRequestedAt },
            backgroundMs = completedBackgroundMs + ongoingBackgroundMs,
            isVisible = startedActivities > 0,
        )
    }

    @Synchronized
    override fun onActivityStarted(activity: Activity) {
        startedActivities += 1
        val appBecameVisible = startedActivities == 1
        if (!appBecameVisible) return

        val now = SystemClock.elapsedRealtime()
        if (firstShownAt == null) firstShownAt = now
        hiddenSince?.let { completedBackgroundMs += now - it }
        hiddenSince = null
    }

    @Synchronized
    override fun onActivityStopped(activity: Activity) {
        startedActivities = (startedActivities - 1).coerceAtLeast(0)
        val appWentToBackground = startedActivities == 0 && !activity.isChangingConfigurations
        if (appWentToBackground) hiddenSince = SystemClock.elapsedRealtime()
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityResumed(activity: Activity) = Unit

    override fun onActivityPaused(activity: Activity) = Unit

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

    override fun onActivityDestroyed(activity: Activity) = Unit
}
