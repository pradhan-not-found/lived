package expo.modules.livedwallpaper

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.WallpaperManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Point
import android.os.Build
import android.util.Log
import android.view.WindowManager
import java.util.Calendar
import kotlin.math.max
import kotlin.math.min

/**
 * Lived on the Lock Screen, on every Android phone.
 *
 * Many phones (Samsung, Xiaomi, OnePlus and others) do not keep a third-party live wallpaper
 * on the Lock Screen. So the Lock Screen gets a still image, drawn by the same painter as the
 * live wallpaper and set with WallpaperManager.FLAG_LOCK, which every Android phone since 7.0
 * supports. An alarm redraws it at the next change: midnight, or the next hour in Day view.
 *
 * Every attempt is recorded (when, the system's wallpaper id, any error) so the app can show
 * exactly what happened, and it is logged under the "LivedWallpaper" tag for adb logcat.
 */
object LockScreen {
  const val TAG = "LivedWallpaper"
  private const val ACTION_REFRESH = "expo.modules.livedwallpaper.REFRESH_LOCK"

  private fun prefs(context: Context) = WallpaperPrefs.prefs(context)

  fun enabled(context: Context) = prefs(context).getBoolean("lockEnabled", false)

  /** Lived set the Lock Screen and it has not been replaced since. */
  fun isOurs(context: Context): Boolean {
    if (!enabled(context)) return false
    val saved = prefs(context).getInt("lockId", -1)
    if (saved < 0) return false
    return try {
      WallpaperManager.getInstance(context).getWallpaperId(WallpaperManager.FLAG_LOCK) == saved
    } catch (_: Exception) {
      true
    }
  }

  fun appliedAt(context: Context) = prefs(context).getLong("lockAppliedAt", 0L)
  fun nextAt(context: Context) = prefs(context).getLong("lockNextAt", 0L)
  fun lastError(context: Context): String? = prefs(context).getString("lockError", null)

  /** The phone's full screen size in pixels, portrait. */
  private fun screenSize(context: Context): Point {
    val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val (w, h) = if (Build.VERSION.SDK_INT >= 30) {
      val b = wm.maximumWindowMetrics.bounds
      b.width() to b.height()
    } else {
      val p = Point()
      @Suppress("DEPRECATION")
      wm.defaultDisplay.getRealSize(p)
      p.x to p.y
    }
    return Point(min(w, h), max(w, h))
  }

  /**
   * Draws the current dots and sets them as the Lock Screen wallpaper, then schedules the
   * next refresh. Safe to call from any thread; returns true when the system accepted it.
   */
  @Synchronized
  fun apply(context: Context, reason: String): Boolean {
    val app = context.applicationContext
    val started = System.currentTimeMillis()
    var bitmap: Bitmap? = null
    return try {
      val size = screenSize(app)
      bitmap = Bitmap.createBitmap(size.x, size.y, Bitmap.Config.ARGB_8888)
      val mode = DotsPainter(app).paint(Canvas(bitmap))
      val id = WallpaperManager.getInstance(app).setBitmap(bitmap, null, true, WallpaperManager.FLAG_LOCK)
      if (id <= 0) throw IllegalStateException("The system did not accept the Lock Screen wallpaper")
      prefs(app).edit()
        .putBoolean("lockEnabled", true)
        .putInt("lockId", id)
        .putLong("lockAppliedAt", System.currentTimeMillis())
        .putString("lockMode", mode)
        .remove("lockError")
        .apply()
      schedule(app)
      Log.i(TAG, "Lock Screen set ($reason): ${size.x}x${size.y}, $mode, id $id, ${System.currentTimeMillis() - started} ms")
      true
    } catch (e: Exception) {
      prefs(app).edit().putString("lockError", e.message ?: e.javaClass.simpleName).apply()
      Log.w(TAG, "Lock Screen not set ($reason)", e)
      // Try again later rather than give up: the next alarm retries.
      if (enabled(app)) schedule(app)
      false
    } finally {
      bitmap?.recycle()
    }
  }

  /** Stops updating the Lock Screen and gives it back to the system's own wallpaper. */
  fun remove(context: Context) {
    val app = context.applicationContext
    cancel(app)
    val ours = isOurs(app)
    prefs(app).edit().putBoolean("lockEnabled", false).remove("lockId").remove("lockNextAt").apply()
    if (ours) {
      try {
        WallpaperManager.getInstance(app).clear(WallpaperManager.FLAG_LOCK)
      } catch (e: Exception) {
        Log.w(TAG, "Could not clear the Lock Screen wallpaper", e)
      }
    }
    Log.i(TAG, "Lock Screen updates stopped")
  }

  /** When the picture next changes: the next hour in Day view, otherwise just after midnight. */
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
    Intent(context, LockRefreshReceiver::class.java).setAction(ACTION_REFRESH),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
  )

  /** An inexact alarm: no special permission, survives Doze, a few minutes late at worst. */
  fun schedule(context: Context) {
    if (!enabled(context)) return
    val at = nextChange(context)
    val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    am.setAndAllowWhileIdle(AlarmManager.RTC, at, intent(context))
    prefs(context).edit().putLong("lockNextAt", at).apply()
  }

  private fun cancel(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    am.cancel(intent(context))
  }
}

/**
 * Wakes for the scheduled refresh, and after a restart, an app update, or a change of time or
 * time zone (all of which clear or shift alarms).
 */
class LockRefreshReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (!LockScreen.enabled(context)) return
    // Someone chose another Lock Screen wallpaper: respect it and stop.
    if (intent.action != null && !LockScreen.isOurs(context)) {
      Log.i(LockScreen.TAG, "Lock Screen was changed elsewhere; Lived stops updating it")
      LockScreen.remove(context)
      return
    }
    val pending = goAsync()
    Thread {
      try {
        LockScreen.apply(context, intent.action?.substringAfterLast('.') ?: "refresh")
      } finally {
        pending.finish()
      }
    }.start()
  }
}
