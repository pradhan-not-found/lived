package expo.modules.livedwallpaper

import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * The app's handle on Lived's wallpaper and in-app updates.
 *
 * Wallpaper: Lived hands today's dots to the phone's own "Set wallpaper" screen, reports only
 * the screens it can verify, and keeps them up to date. See Still.kt.
 * Updates: download inside the app and open Android's installer. See Updater.kt.
 */
class LivedWallpaperModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  private fun wallpaperStatus(): Map<String, Any?> {
    val ctx = context
    Still.settle(ctx)
    val owned = Still.owned(ctx)
    val wm = WallpaperManager.getInstance(ctx)
    val live = try {
      wm.wallpaperInfo?.let { it.packageName == ctx.packageName } ?: false
    } catch (_: Exception) {
      false
    }
    return mapOf(
      "supported" to wm.isWallpaperSupported,
      "home" to ("home" in owned || live),
      "lock" to ("lock" in owned),
      "autoUpdate" to Still.autoUpdate(ctx),
      "appliedAt" to Still.appliedAt(ctx).toDouble(),
      "nextAt" to Still.nextAt(ctx).toDouble(),
      "error" to Still.lastError(ctx),
      "keepsOwnLockScreen" to Still.isMiui,
      "android" to Build.VERSION.SDK_INT,
      "maker" to Build.MANUFACTURER,
    )
  }

  override fun definition() = ModuleDefinition {
    Name("LivedWallpaper")

    Events("onUpdateProgress")

    OnCreate {
      appContext.reactContext?.let { Still.migrate(it) }
    }

    // ---- Wallpaper ------------------------------------------------------------------------

    /** What the wallpaper shows. Screens Lived owns are redrawn at once, off the JS thread. */
    Function("configure") { mode: String, birth: String?, lifespan: Int ->
      WallpaperPrefs.save(context, mode, birth, lifespan)
      val app = context.applicationContext
      if (Still.owned(app).isNotEmpty()) Thread { Still.refresh(app, "settings") }.start()
    }

    Function("status") { wallpaperStatus() }

    /** Opens the phone's own "Set wallpaper" screen with today's dots. */
    Function("setWallpaper") {
      val activity = appContext.currentActivity ?: return@Function false
      Still.open(activity)
    }

    /** Redraw now, for the screens Lived owns. */
    AsyncFunction("refreshWallpaper") {
      Still.refresh(context, "app")
    }

    Function("setAutoUpdate") { on: Boolean ->
      Still.setAutoUpdate(context, on)
    }

    /** Stop updating; the wallpaper stays until changed in the phone's settings. */
    Function("forgetWallpaper") {
      Still.forget(context)
    }

    /** The phone's own wallpaper settings, to change or remove any wallpaper. */
    Function("openWallpaperSettings") {
      val launcher = appContext.currentActivity ?: context
      val flags = if (launcher === context) Intent.FLAG_ACTIVITY_NEW_TASK else 0
      try {
        launcher.startActivity(Intent.createChooser(Intent(Intent.ACTION_SET_WALLPAPER), "Wallpaper").addFlags(flags))
        true
      } catch (_: Exception) {
        false
      }
    }

    /** The live wallpaper, for phones whose launcher supports it (kept for older installs). */
    Function("openLive") {
      val launcher = appContext.currentActivity ?: context
      val flags = if (launcher === context) Intent.FLAG_ACTIVITY_NEW_TASK else 0
      try {
        launcher.startActivity(
          Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
            .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(context, LivedWallpaperService::class.java))
            .addFlags(flags),
        )
        true
      } catch (_: Exception) {
        false
      }
    }

    // ---- Updates --------------------------------------------------------------------------

    Function("canInstallUpdates") { Updater.canInstall(context) }

    Function("openInstallSettings") { Updater.openInstallSettings(context) }

    /** Downloads the APK at [url]; emits onUpdateProgress { progress: 0..1 }. Resolves the path. */
    AsyncFunction("downloadUpdate") { url: String ->
      Updater.download(context, url) { p ->
        this@LivedWallpaperModule.sendEvent("onUpdateProgress", mapOf("progress" to p))
      }
    }

    AsyncFunction("installUpdate") { path: String ->
      Updater.install(context, path)
    }
  }
}
