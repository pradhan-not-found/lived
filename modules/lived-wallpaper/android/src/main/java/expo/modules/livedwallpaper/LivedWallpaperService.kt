package expo.modules.livedwallpaper

import android.annotation.TargetApi
import android.app.WallpaperColors
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.graphics.Canvas
import android.graphics.Color
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder

/**
 * Lived as a live wallpaper. It draws only while it is on screen and redraws each minute
 * while visible, so the dots are always current without any background work. It also
 * redraws at once when the app changes what it shows, or when the date, time or time zone
 * changes.
 */
class LivedWallpaperService : WallpaperService() {
  override fun onCreateEngine(): Engine = DotsEngine()

  inner class DotsEngine : Engine() {
    private val handler = Handler(Looper.getMainLooper())
    private val painter by lazy { DotsPainter(applicationContext) }
    private var visible = false
    private val tick = Runnable { draw() }

    private val prefsListener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ ->
      painter.invalidate()
      if (visible) handler.post { draw() }
    }

    private val clockReceiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        if (visible) draw()
      }
    }

    override fun onCreate(surfaceHolder: SurfaceHolder) {
      super.onCreate(surfaceHolder)
      RenderLog.engines++
      // Nothing to touch; skip touch events entirely.
      setTouchEventsEnabled(false)
      WallpaperPrefs.prefs(applicationContext).registerOnSharedPreferenceChangeListener(prefsListener)
      val filter = IntentFilter().apply {
        addAction(Intent.ACTION_TIME_CHANGED)
        addAction(Intent.ACTION_TIMEZONE_CHANGED)
        addAction(Intent.ACTION_DATE_CHANGED)
      }
      try {
        if (Build.VERSION.SDK_INT >= 33) {
          applicationContext.registerReceiver(clockReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
          applicationContext.registerReceiver(clockReceiver, filter)
        }
      } catch (_: Exception) {}
    }

    override fun onVisibilityChanged(visible: Boolean) {
      this.visible = visible
      if (visible) draw() else handler.removeCallbacks(tick)
    }

    override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
      super.onSurfaceChanged(holder, format, width, height)
      draw()
    }

    /**
     * The system asks for this before it shows a new surface, e.g. on the Lock Screen to
     * Home Screen transition. Drawing here, synchronously, avoids a blank or stale frame.
     */
    override fun onSurfaceRedrawNeeded(holder: SurfaceHolder) {
      super.onSurfaceRedrawNeeded(holder)
      draw()
    }

    override fun onSurfaceDestroyed(holder: SurfaceHolder) {
      visible = false
      handler.removeCallbacks(tick)
      super.onSurfaceDestroyed(holder)
    }

    override fun onDestroy() {
      handler.removeCallbacks(tick)
      RenderLog.engines = maxOf(0, RenderLog.engines - 1)
      WallpaperPrefs.prefs(applicationContext).unregisterOnSharedPreferenceChangeListener(prefsListener)
      try { applicationContext.unregisterReceiver(clockReceiver) } catch (_: Exception) {}
      super.onDestroy()
    }

    /**
     * Tells Android the wallpaper is black, so the Lock Screen clock, status bar and
     * system theme use light text over it, the same as on a dark photo.
     */
    @TargetApi(27)
    override fun onComputeColors(): WallpaperColors {
      val black = Color.valueOf(Color.BLACK)
      val grey = Color.valueOf(Color.rgb(38, 38, 40))
      val white = Color.valueOf(Color.WHITE)
      return if (Build.VERSION.SDK_INT >= 31) {
        WallpaperColors(black, grey, white, WallpaperColors.HINT_SUPPORTS_DARK_THEME)
      } else {
        WallpaperColors(black, grey, white)
      }
    }

    private fun lock(holder: SurfaceHolder): Canvas? =
      if (Build.VERSION.SDK_INT >= 26) {
        try { holder.lockHardwareCanvas() } catch (_: Exception) { holder.lockCanvas() }
      } else {
        holder.lockCanvas()
      }

    private fun draw() {
      handler.removeCallbacks(tick)
      val holder = surfaceHolder
      var canvas: Canvas? = null
      try {
        canvas = lock(holder)
        if (canvas != null) {
          val mode = painter.paint(canvas)
          RenderLog.record(RenderLog.Frame(System.currentTimeMillis(), canvas.width, canvas.height, mode, isPreview))
        }
      } catch (_: Exception) {
        // The surface can go away between frames; the next frame draws again.
      } finally {
        if (canvas != null) {
          try { holder.unlockCanvasAndPost(canvas) } catch (_: Exception) {}
        }
      }
      if (visible) {
        val now = System.currentTimeMillis()
        handler.postDelayed(tick, 60_000L - now % 60_000L + 50L)
      }
    }
  }
}
