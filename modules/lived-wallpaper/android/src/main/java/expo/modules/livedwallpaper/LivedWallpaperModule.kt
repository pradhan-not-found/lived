package expo.modules.livedwallpaper

import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Lets the app tell the wallpaper what to show, and open the system wallpaper picker on it. */
class LivedWallpaperModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("LivedWallpaper")

    Function("configure") { mode: String, birth: String?, lifespan: Int ->
      WallpaperPrefs.save(context, mode, birth, lifespan)
    }

    Function("isSupported") {
      context.packageManager.hasSystemFeature(PackageManager.FEATURE_LIVE_WALLPAPER)
    }

    Function("isActive") {
      try {
        WallpaperManager.getInstance(context).wallpaperInfo?.packageName == context.packageName
      } catch (_: Exception) {
        false
      }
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
