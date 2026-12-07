package expo.modules.livedwallpaper

import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.app.WallpaperManager
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Point
import android.net.Uri
import android.os.Build
import android.util.Log
import android.view.WindowManager
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.util.Calendar
import kotlin.math.max
import kotlin.math.min

/**
 * Lived as an ordinary wallpaper image, which works on every Android phone, MIUI included.
 *
 * Setting: Lived draws today's dots to a PNG and hands it to the phone's own "Set wallpaper"
 * screen, where the person chooses Lock screen, Home screen or both. It stays an ordinary
 * wallpaper, so it can be changed or removed in the phone's wallpaper settings at any time.
 *
 * Tracking: Android gives every wallpaper an id per screen. Lived notes the ids before handing
 * over and compares them after, and claims only the screens whose id changed. It never reports
 * a screen it cannot verify, and stops updating any screen the person has since changed.
 *
 * Updating: at midnight (every hour in Day view) Lived redraws and re-sets only the screens it
 * owns. Phones that keep their own Lock Screen (MIUI) may ignore that; Lived then says so and
 * offers Set wallpaper again rather than pretend.
 *
 * Every step is logged under "LivedWallpaper" for adb logcat.
 */
object Still {
  const val TAG = "LivedWallpaper"
  private const val ACTION_REFRESH = "expo.modules.livedwallpaper.REFRESH"
  private const val HOME = WallpaperManager.FLAG_SYSTEM
  private const val LOCK = WallpaperManager.FLAG_LOCK

  private fun prefs(context: Context) = WallpaperPrefs.prefs(context)
  private fun wm(context: Context) = WallpaperManager.getInstance(context)

  fun authority(context: Context) = "${context.packageName}.lived.files"

  /** Xiaomi's MIUI / HyperOS: keeps its own Lock Screen wallpaper. */
  val isMiui: Boolean by lazy {
    val maker = Build.MANUFACTURER.lowercase()
    maker == "xiaomi" || maker == "redmi" || maker == "poco" || !systemProperty("ro.miui.ui.version.name").isNullOrEmpty()
  }

  private fun systemProperty(name: String): String? = try {
    Class.forName("android.os.SystemProperties").getMethod("get", String::class.java).invoke(null, name) as? String
  } catch (_: Exception) {
    null
  }

  private fun id(context: Context, flag: Int): Int = try { wm(context).getWallpaperId(flag) } catch (_: Exception) { -1 }

  // ---- What Lived owns -------------------------------------------------------------------

  /** Screens Lived set, verified by wallpaper id and still unchanged. */
  fun owned(context: Context): Set<String> {
    val p = prefs(context)
    val out = mutableSetOf<String>()
    val home = p.getInt("stillHomeId", -1)
    val lock = p.getInt("stillLockId", -1)
    if (home > 0 && id(context, HOME) == home) out += "home"
    if (lock > 0 && id(context, LOCK) == lock) out += "lock"
    return out
  }

  fun autoUpdate(context: Context) = prefs(context).getBoolean("stillAuto", true)
  fun appliedAt(context: Context) = prefs(context).getLong("stillAppliedAt", 0L)
  fun nextAt(context: Context) = prefs(context).getLong("stillNextAt", 0L)
  fun lastError(context: Context): String? = prefs(context).getString("stillError", null)

  /** 1.0.5 set the Lock Screen directly and re-applied it by itself; stop that for good. */
  fun migrate(context: Context) {
    val p = prefs(context)
    if (!p.getBoolean("lockEnabled", false) && !p.contains("lockId")) return
    cancel(context)
    p.edit().remove("lockEnabled").remove("lockId").remove("lockNextAt").remove("lockAppliedAt").remove("lockError").apply()
    Log.i(TAG, "Stopped the old automatic Lock Screen updates")
  }

  // ---- Drawing ---------------------------------------------------------------------------

  private fun screenSize(context: Context): Point {
    val w = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val (x, y) = if (Build.VERSION.SDK_INT >= 30) {
      val b = w.maximumWindowMetrics.bounds
      b.width() to b.height()
    } else {
      val p = Point()
      @Suppress("DEPRECATION")
      w.defaultDisplay.getRealSize(p)
      p.x to p.y
    }
    return Point(min(x, y), max(x, y))
  }

  private fun draw(context: Context): Bitmap {
    val s = screenSize(context)
    val bmp = Bitmap.createBitmap(s.x, s.y, Bitmap.Config.ARGB_8888)
    DotsPainter(context).paint(Canvas(bmp))
    return bmp
  }

  /** Today's wallpaper as a PNG in the app's cache, shared through a FileProvider. */
  private fun png(context: Context): File {
    val dir = File(context.cacheDir, "wallpaper").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    val file = File(dir, "lived-${System.currentTimeMillis()}.png")
    val bmp = draw(context)
    try {
      FileOutputStream(file).use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    } finally {
      bmp.recycle()
    }
    return file
  }

  // ---- Setting ---------------------------------------------------------------------------

  /**
   * Opens the phone's own "Set wallpaper" screen with today's dots. Returns false when no
   * wallpaper app could take it.
   */
  fun open(activity: Activity): Boolean {
    val app = activity.applicationContext
    return try {
      val uri = FileProvider.getUriForFile(app, authority(app), png(app))
      // Remember the current ids; settle() compares them when the person comes back.
      prefs(app).edit()
        .putInt("pendingHome", id(app, HOME))
        .putInt("pendingLock", id(app, LOCK))
        .putLong("pendingAt", System.currentTimeMillis())
        .apply()
      val intent = try {
        wm(app).getCropAndSetWallpaperIntent(uri)
      } catch (_: Exception) {
        null
      }
      if (intent != null) {
        activity.grantUriPermission(intent.`package` ?: intent.component?.packageName ?: "android", uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        activity.startActivity(intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
      } else {
        // Fallback: Android's "Set as" chooser for images.
        val attach = Intent(Intent.ACTION_ATTACH_DATA)
          .setDataAndType(uri, "image/png")
          .putExtra("mimeType", "image/png")
          .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        attach.clipData = ClipData.newRawUri("Lived", uri)
        activity.startActivity(Intent.createChooser(attach, "Set as wallpaper").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
      }
      Log.i(TAG, "Opened the system wallpaper screen")
      true
    } catch (e: Exception) {
      prefs(app).edit().putString("stillError", e.message ?: e.javaClass.simpleName).apply()
      Log.w(TAG, "Could not open the system wallpaper screen", e)
      false
    }
  }

  /**
   * Called when the person comes back to Lived: works out which screens now show Lived by
   * comparing wallpaper ids with those noted before. Returns the screens found.
   */
  fun settle(context: Context): Set<String>? {
    val p = prefs(context)
    if (!p.contains("pendingAt")) return null
    // Look for a change for up to ten minutes after handing over; ignore anything older.
    if (System.currentTimeMillis() - p.getLong("pendingAt", 0L) > 10 * 60_000L) {
      p.edit().remove("pendingHome").remove("pendingLock").remove("pendingAt").apply()
      return null
    }
    val home = id(context, HOME)
    val lock = id(context, LOCK)
    val found = mutableSetOf<String>()
    val e = p.edit()
    if (home > 0 && home != p.getInt("pendingHome", -1)) { found += "home"; e.putInt("stillHomeId", home) }
    if (lock > 0 && lock != p.getInt("pendingLock", -1)) { found += "lock"; e.putInt("stillLockId", lock) }
    if (found.isNotEmpty()) {
      e.putLong("stillAppliedAt", System.currentTimeMillis()).remove("stillError")
      e.remove("pendingHome").remove("pendingLock").remove("pendingAt")
    }
    e.apply()
    if (found.isNotEmpty()) {
      Log.i(TAG, "Wallpaper set on: ${found.joinToString()}")
      schedule(context)
    }
    return found
  }

  /** Redraws and re-sets the screens Lived owns. */
  @Synchronized
  fun refresh(context: Context, reason: String): Boolean {
    val app = context.applicationContext
    val screens = owned(app)
    if (screens.isEmpty() || !autoUpdate(app)) {
      cancel(app)
      return false
    }
    var bmp: Bitmap? = null
    return try {
      bmp = draw(app)
      val e = prefs(app).edit()
      if ("home" in screens) e.putInt("stillHomeId", wm(app).setBitmap(bmp, null, true, HOME))
      if ("lock" in screens) e.putInt("stillLockId", wm(app).setBitmap(bmp, null, true, LOCK))
      e.putLong("stillAppliedAt", System.currentTimeMillis()).remove("stillError").apply()
      Log.i(TAG, "Refreshed ($reason): ${screens.joinToString()}")
      schedule(app)
      true
    } catch (e: Exception) {
      prefs(app).edit().putString("stillError", e.message ?: e.javaClass.simpleName).apply()
      Log.w(TAG, "Refresh failed ($reason)", e)
      schedule(app)
      false
    } finally {
      bmp?.recycle()
    }
  }

  fun setAutoUpdate(context: Context, on: Boolean) {
    prefs(context).edit().putBoolean("stillAuto", on).apply()
    if (on) schedule(context) else cancel(context)
  }

  /** Forget everything Lived set. The wallpaper itself stays until the person changes it. */
  fun forget(context: Context) {
    cancel(context)
    prefs(context).edit().remove("stillHomeId").remove("stillLockId").remove("stillAppliedAt").remove("stillNextAt").remove("stillError").apply()
  }

  // ---- Scheduling ------------------------------------------------------------------------

  private fun nextChange(context: Context): Long {
    val mode = WallpaperPrefs.load(context).mode
    val c = Calendar.getInstance()
    if (mode == "day") {
      c.add(Calendar.HOUR_OF_DAY, 1)
      c.set(Calendar.MINUTE, 0)
    } else {
      c.add(Calendar.DAY_OF_YEAR, 1)
      c.set(Calendar.HOUR_OF_DAY, 0)
      c.set(Calendar.MINUTE, 1)
    }
    c.set(Calendar.SECOND, 0)
    c.set(Calendar.MILLISECOND, 0)
    return c.timeInMillis
  }

  private fun intent(context: Context) = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, WallpaperRefreshReceiver::class.java).setAction(ACTION_REFRESH),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
  )

  fun schedule(context: Context) {
    if (!autoUpdate(context) || owned(context).isEmpty()) return
    val at = nextChange(context)
    (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).setAndAllowWhileIdle(AlarmManager.RTC, at, intent(context))
    prefs(context).edit().putLong("stillNextAt", at).apply()
  }

  fun cancel(context: Context) {
    (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(intent(context))
    prefs(context).edit().remove("stillNextAt").apply()
  }

  /** A content URI for a file in the app's cache (wallpaper or update), for other apps to read. */
  fun share(context: Context, file: File): Uri = FileProvider.getUriForFile(context, authority(context), file)
}

/** The scheduled refresh, and re-arming after a restart, an app update or a time change. */
class WallpaperRefreshReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Still.migrate(context)
    if (Still.owned(context).isEmpty()) {
      Still.cancel(context)
      return
    }
    val pending = goAsync()
    Thread {
      try {
        Still.refresh(context, intent.action?.substringAfterLast('.') ?: "refresh")
      } finally {
        pending.finish()
      }
    }.start()
  }
}
