package com.ledger.live

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.ReactApplication
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.modules.i18nmanager.I18nUtil
import expo.modules.ReactActivityDelegateWrapper
import java.util.Locale
import expo.modules.splashscreen.SplashScreenManager

class MainActivity : ReactActivity() {

    override fun getMainComponentName(): String = "ledgerlivemobile"

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
    }

    override fun createReactActivityDelegate(): ReactActivityDelegate =
            ReactActivityDelegateWrapper(
                    this,
                    BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
                    DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
            )

    private var isJsRuntimeStarting = false

    override fun onCreate(savedInstanceState: Bundle?) {
        SplashScreenManager.registerOnActivity(this)
        isJsRuntimeStarting = (application as ReactApplication).reactHost?.currentReactContext == null
        super.onCreate(null)

        val sharedI18nUtilInstance = I18nUtil.getInstance()
        sharedI18nUtilInstance.allowRTL(applicationContext, true)
    }

    // See shared/system-bars/README.md "Edge-to-edge".
    override fun onPause() {
        super.onPause()
        lastNavigationBarStyle = currentNavigationBarStyle()
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (isJsRuntimeStarting) {
            hideStatusBarUntilSplashHides()
        } else {
            lastNavigationBarStyle?.let(::applyNavigationBarStyle)
        }
    }

    @Suppress("DEPRECATION")
    private fun currentNavigationBarStyle() =
            NavigationBarStyle(
                    hasLightBackground = insetsController().isAppearanceLightNavigationBars,
                    color = window.navigationBarColor
            )

    @Suppress("DEPRECATION")
    private fun applyNavigationBarStyle(style: NavigationBarStyle) {
        window.navigationBarColor = style.color
        insetsController().isAppearanceLightNavigationBars = style.hasLightBackground
    }

    private fun hideStatusBarUntilSplashHides() {
        insetsController().run {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.statusBars())
        }
    }

    private fun insetsController() = WindowCompat.getInsetsController(window, window.decorView)

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus && !BuildConfig.DEBUG) {
            window.setFlags(
                    WindowManager.LayoutParams.FLAG_SECURE,
                    WindowManager.LayoutParams.FLAG_SECURE
            )
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        }
    }

    override fun onResume() {
        super.onResume()
        /*
         * Override the detected language to english if it's a RTL language. TODO if we
         * ever support a RTL language we'd have to take it into account here.
         */
        val config = baseContext.resources.configuration
        if (config.layoutDirection == View.LAYOUT_DIRECTION_RTL) {
            val locale = Locale("en")
            Locale.setDefault(locale)
            config.setLocale(locale)
            baseContext.resources.updateConfiguration(config, baseContext.resources.displayMetrics)
        }
    }

    private data class NavigationBarStyle(val hasLightBackground: Boolean, val color: Int)

    companion object {
        private var lastNavigationBarStyle: NavigationBarStyle? = null
    }
}
