package expo.modules.livedwallpaper

import android.graphics.Canvas
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder

/**
 * Lived as a live wallpaper. It draws only while it is on screen, and redraws each minute
 * while visible, so the dots are always current without any background work.
 */
class LivedWallpaperService : WallpaperService() {
  override fun onCreateEngine(): Engine = DotsEngine()

  inner class DotsEngine : Engine() {
    private val handler = Handler(Looper.getMainLooper())
    private val painter by lazy { DotsPainter(applicationContext) }
    private var visible = false
    private val tick = Runnable { draw() }

    override fun onVisibilityChanged(visible: Boolean) {
      this.visible = visible
      if (visible) draw() else handler.removeCallbacks(tick)
    }

    override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
      super.onSurfaceChanged(holder, format, width, height)
      draw()
    }

    override fun onSurfaceDestroyed(holder: SurfaceHolder) {
      visible = false
      handler.removeCallbacks(tick)
      super.onSurfaceDestroyed(holder)
    }

    override fun onDestroy() {
      handler.removeCallbacks(tick)
      super.onDestroy()
    }

    private fun draw() {
      handler.removeCallbacks(tick)
      val holder = surfaceHolder
      var canvas: Canvas? = null
      try {
        canvas = holder.lockCanvas()
        if (canvas != null) painter.paint(canvas)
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
