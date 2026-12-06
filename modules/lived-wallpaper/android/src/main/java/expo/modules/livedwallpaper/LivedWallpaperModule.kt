package expo.modules.livedwallpaper

import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Lets the app tell the wallpaper what to show, open the system wallpaper picker on it,
 * and find out exactly where it is applied (Home Screen, Lock Screen) and when it last drew.
 */
class LivedWallpaperModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  private fun supported() = context.packageManager.hasSystemFeature(PackageManager.FEATURE_LIVE_WALLPAPER)

  private fun ours(info: android.app.WallpaperInfo?) =
    info != null && info.packageName == context.packageName && info.serviceName == LivedWallpaperService::class.java.name

  /** Is Lived on the Home Screen? */
  private fun onHome(wm: WallpaperManager) = try { ours(wm.wallpaperInfo) } catch (_: Exception) { false }

  /**
   * Is Lived on the Lock Screen? With no separate lock wallpaper, the Lock Screen shows the
   * Home Screen's. A separate live lock wallpaper exists only from Android 14.
   */
  private fun onLock(wm: WallpaperManager, home: Boolean): Boolean = try {
    if (Build.VERSION.SDK_INT >= 34 && ours(wm.getWallpaperInfo(WallpaperManager.FLAG_LOCK))) {
      true
    } else {
      // Negative id: no lock wallpaper of its own, so it mirrors the Home Screen.
      val separate = wm.getWallpaperId(WallpaperManager.FLAG_LOCK) >= 0
      if (separate) false else home
    }
  } catch (_: Exception) {
    home
  }

  override fun definition() = ModuleDefinition {
    Name("LivedWallpaper")

    Function("configure") { mode: String, birth: String?, lifespan: Int ->
      WallpaperPrefs.save(context, mode, birth, lifespan)
      // The Lock Screen image is a still picture: redraw it now, off the JS thread.
      if (LockScreen.enabled(context)) {
        val app = context.applicationContext
        Thread { LockScreen.apply(app, "settings") }.start()
      }
    }

    /** Draws the dots and sets them as the Lock Screen wallpaper, on any Android phone. */
    AsyncFunction("setLockScreen") {
      LockScreen.apply(context, "app")
    }

    /** Stops updating the Lock Screen and restores the phone's own Lock Screen wallpaper. */
    AsyncFunction("removeLockScreen") {
      LockScreen.remove(context)
    }

    Function("isSupported") { supported() }

    Function("isActive") {
      val wm = WallpaperManager.getInstance(context)
      val home = onHome(wm)
      home || onLock(wm, home) || LockScreen.isOurs(context)
    }

    Function("status") {
      val wm = WallpaperManager.getInstance(context)
      val home = onHome(wm)
      val frame = RenderLog.last
      mapOf(
        "supported" to supported(),
        "home" to home,
        "lock" to (onLock(wm, home) || LockScreen.isOurs(context)),
        "lockStill" to LockScreen.isOurs(context),
        "lockAppliedAt" to LockScreen.appliedAt(context).toDouble(),
        "lockNextAt" to LockScreen.nextAt(context).toDouble(),
        "lockError" to LockScreen.lastError(context),
        "separateLock" to (Build.VERSION.SDK_INT >= 34),
        "configuredAt" to WallpaperPrefs.configuredAt(context).toDouble(),
        "engines" to RenderLog.engines,
        "lastFrame" to frame?.let {
          mapOf(
            "at" to it.at.toDouble(),
            "width" to it.width,
            "height" to it.height,
            "mode" to it.mode,
            "preview" to it.preview,
          )
        },
      )
    }

    Function("open") {
      val launcher = appContext.currentActivity ?: context
      val flags = if (launcher === context) Intent.FLAG_ACTIVITY_NEW_TASK else 0
      val direct = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
        .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(context, LivedWallpaperService::class.java))
        .addFlags(flags)
      try {
        launcher.startActivity(direct)
        true
      } catch (_: Exception) {
        try {
          launcher.startActivity(Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER).addFlags(flags))
          true
        } catch (_: Exception) {
          false
        }
      }
    }
  }
}
