package com.ledger.live

import android.app.Application
import android.content.res.Configuration
import android.webkit.WebView
import com.braze.BrazeActivityLifecycleCallbackListener
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory
import cl.json.ShareApplication
import com.ledger.nativeperformance.AppStartupModule

class MainApplication : Application(), ReactApplication, ShareApplication {

  companion object {
    const val FW_UPDATE_NOTIFICATION_PROGRESS = 1
    const val FW_UPDATE_NOTIFICATION_USER = 2
  }


  // Must match the FileProvider declared in AndroidManifest.xml: its filepaths.xml is the only
  // one covering the app's internal files/ directory, where exported files are written.
  override fun getFileProviderAuthority(): String {
          return "$packageName.fileprovider"
  }

  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
          add(NativeModulesPackage())
        },
      jsMainModulePath = "index",
      useDevSupport = BuildConfig.DEBUG,
    )
  }

    override fun onCreate() {
    AppStartupModule.recordLaunch(this)
    super.onCreate()

    loadReactNative(this)

    // Appium/WDIO hybrid tests need devtools sockets on E2E builds.
    if (BuildConfig.BUILD_TYPE.startsWith("e2e")) {
      WebView.setWebContentsDebuggingEnabled(true)
    }

    registerActivityLifecycleCallbacks(BrazeActivityLifecycleCallbackListener())

      ApplicationLifecycleDispatcher.onApplicationCreate(this)

  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
  }

}
