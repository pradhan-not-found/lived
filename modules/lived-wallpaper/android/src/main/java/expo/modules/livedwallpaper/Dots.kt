package expo.modules.livedwallpaper

import android.content.Context
import android.content.SharedPreferences
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import java.util.Calendar
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** What the app last told the wallpaper to show. Written by the app, read by the engines. */
data class WallpaperConfig(val mode: String, val birth: Calendar?, val lifespan: Int)

object WallpaperPrefs {
  const val NAME = "lived_wallpaper"

  fun prefs(context: Context): SharedPreferences = context.getSharedPreferences(NAME, Context.MODE_PRIVATE)

  fun save(context: Context, mode: String, birth: String?, lifespan: Int) {
    prefs(context).edit()
      .putString("mode", mode)
      .putString("birth", birth)
      .putInt("lifespan", lifespan)
      .putLong("configuredAt", System.currentTimeMillis())
      .apply()
  }

  fun configuredAt(context: Context): Long = prefs(context).getLong("configuredAt", 0L)

  fun load(context: Context): WallpaperConfig {
    val prefs = prefs(context)
    val birth = prefs.getString("birth", null)?.let { iso ->
      val parts = iso.split("-").mapNotNull { it.toIntOrNull() }
      if (parts.size == 3) Calendar.getInstance().apply { clear(); set(parts[0], parts[1] - 1, parts[2]) } else null
    }
    return WallpaperConfig(prefs.getString("mode", "year") ?: "year", birth, prefs.getInt("lifespan", 80))
  }
}

/**
 * The last frame each running engine drew. It lives in memory: the wallpaper service runs
 * in the app's process, so the app can read it without disk writes on every minute tick.
 */
object RenderLog {
  data class Frame(val at: Long, val width: Int, val height: Int, val mode: String, val preview: Boolean)

  @Volatile var last: Frame? = null
    private set
  @Volatile var engines: Int = 0

  fun record(frame: Frame) {
    // Previews (the system picker) are not where the wallpaper actually lives.
    if (!frame.preview || last == null) last = frame
  }
}

/** The same numbers the app shows (src/lib/time.ts), computed natively. */
data class Progress(val mode: String, val total: Int, val passed: Int, val fraction: Double, val left: Int, val unit: String)

object ProgressMath {
  private fun plural(n: Int, word: String) = if (n == 1) word else "${word}s"

  fun of(config: WallpaperConfig, now: Calendar): Progress {
    val minutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
    // Life needs a birthday; without one the wallpaper shows the year.
    val mode = if (config.mode == "life" && config.birth == null) "year" else config.mode
    return when (mode) {
      "day" -> {
        val h = now.get(Calendar.HOUR_OF_DAY)
        Progress(mode, 24, h, minutes / 1440.0, 24 - h, plural(24 - h, "hour"))
      }
      "month" -> {
        val total = now.getActualMaximum(Calendar.DAY_OF_MONTH)
        val passed = now.get(Calendar.DAY_OF_MONTH) - 1
        Progress(mode, total, passed, (passed + minutes / 1440.0) / total, total - passed, plural(total - passed, "day"))
      }
      "life" -> {
        val b = config.birth!!
        val total = max(12, config.lifespan * 12)
        var months = (now.get(Calendar.YEAR) - b.get(Calendar.YEAR)) * 12 + (now.get(Calendar.MONTH) - b.get(Calendar.MONTH))
        if (now.get(Calendar.DAY_OF_MONTH) < b.get(Calendar.DAY_OF_MONTH)) months--
        val passed = min(total, max(0, months))
        var age = now.get(Calendar.YEAR) - b.get(Calendar.YEAR)
        val beforeBirthday = now.get(Calendar.MONTH) < b.get(Calendar.MONTH) ||
          (now.get(Calendar.MONTH) == b.get(Calendar.MONTH) && now.get(Calendar.DAY_OF_MONTH) < b.get(Calendar.DAY_OF_MONTH))
        if (beforeBirthday) age--
        val left = max(0, config.lifespan - max(0, age))
        Progress(mode, total, passed, passed.toDouble() / total, left, plural(left, "year"))
      }
      else -> {
        val total = now.getActualMaximum(Calendar.DAY_OF_YEAR)
        val passed = now.get(Calendar.DAY_OF_YEAR) - 1
        Progress("year", total, passed, (passed + minutes / 1440.0) / total, total - passed, plural(total - passed, "day"))
      }
    }
  }
}

/**
 * Where everything goes, for a surface of any size. Mirrors src/lib/wallpaperLayout.ts,
 * which the in-app preview uses: change both together.
 *
 * All sizes are in "units" of 1/360 of the surface's short side, never dp, so the
 * wallpaper looks identical full screen, in the Lock Screen, and in a picker thumbnail.
 * The top and bottom of the screen are kept clear for the lock-screen clock and the
 * shortcuts, and Home and Lock Screens use the exact same composition, so nothing jumps
 * when the phone unlocks.
 */
data class Layout(
  val cols: Int,
  val pitch: Float,
  val radius: Float,
  val originX: Float,
  val originY: Float,
  val gridHeight: Float,
  val captionY: Float,
  val textSize: Float,
  val unit: Float,
)

object WallpaperLayout {
  const val TOP_CLEAR = 0.30f      // status bar, clock, date
  const val BOTTOM_CLEAR = 0.15f   // shortcuts, fingerprint, navigation
  const val SIDE_MARGIN = 0.14f    // per side
  const val CAPTION_GAP = 22f      // units between grid and caption baseline box
  const val CAPTION_SIZE = 13.5f   // units

  private fun maxPitch(mode: String) = when (mode) { "day" -> 46f; "month" -> 40f; else -> 30f }

  private fun columns(mode: String, total: Int): IntProgression = when (mode) {
    "day" -> 6..6
    "month" -> 7..7
    // Whole years per row reads as a life; 24 is two years a row.
    "life" -> 12..48 step 12
    else -> 10..min(total, 40)
  }

  fun of(mode: String, total: Int, w: Float, h: Float): Layout {
    val unit = min(w, h) / 360f
    val textSize = CAPTION_SIZE * unit
    val captionBlock = CAPTION_GAP * unit + textSize
    val top = h * TOP_CLEAR
    val bottom = h * (1f - BOTTOM_CLEAR)
    val boxW = w * (1f - SIDE_MARGIN * 2)
    val boxH = max(1f, bottom - top - captionBlock)

    var cols = 1
    var pitch = 0f
    for (c in columns(mode, total)) {
      val r = (total + c - 1) / c
      val p = min(min(boxW / c, boxH / r), maxPitch(mode) * unit)
      if (p > pitch + 0.01f) { cols = c; pitch = p }
    }
    // Whole pixels keep every dot crisp and identical from frame to frame.
    if (pitch >= 4f) pitch = floor(pitch)
    val rows = (total + cols - 1) / cols
    val gridW = cols * pitch
    val gridH = rows * pitch
    val blockH = gridH + captionBlock
    val originX = ((w - gridW) / 2f).roundToInt().toFloat()
    val originY = (top + (bottom - top - blockH) / 2f).roundToInt().toFloat()
    val radius = pitch * (if (total <= 31) 0.34f else 0.31f)
    return Layout(cols, pitch, radius, originX, originY, gridH, originY + gridH + CAPTION_GAP * unit + textSize * 0.75f, textSize, unit)
  }
}

/** Draws the wallpaper: black, the dots, and "26 days left · 93%" below them. */
class DotsPainter(private val context: Context) {
  private val dot = Paint(Paint.ANTI_ALIAS_FLAG)
  private val muted = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
    color = Color.argb(128, 255, 255, 255)
    typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
  }
  private val strong = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
    color = Color.WHITE
    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
  }
  private val rest = Color.rgb(38, 38, 40)
  private val sepColor = Color.argb(77, 255, 255, 255)

  private var config: WallpaperConfig? = null

  /** Forget the cached config; the next paint reads it again. */
  fun invalidate() { config = null }

  /** Paints a frame and returns the mode it showed. */
  fun paint(canvas: Canvas): String {
    val w = canvas.width.toFloat()
    val h = canvas.height.toFloat()
    canvas.drawColor(Color.BLACK)

    val cfg = config ?: WallpaperPrefs.load(context).also { config = it }
    val p = ProgressMath.of(cfg, Calendar.getInstance())
    val l = WallpaperLayout.of(p.mode, p.total, w, h)

    for (i in 0 until p.total) {
      dot.color = if (i <= p.passed) Color.WHITE else rest
      canvas.drawCircle(
        l.originX + (i % l.cols) * l.pitch + l.pitch / 2f,
        l.originY + (i / l.cols) * l.pitch + l.pitch / 2f,
        l.radius,
        dot,
      )
    }

    // Caption: "26 days left · 93%", centred under the grid.
    muted.textSize = l.textSize
    strong.textSize = l.textSize
    val left = "${p.left} ${p.unit} left"
    val pct = "${floor(p.fraction * 100).toInt()}%"
    val gap = 8f * l.unit
    val sep = 1.5f * l.unit
    val lw = muted.measureText(left)
    val pw = strong.measureText(pct)
    val x = (w - (lw + gap * 2 + sep * 2 + pw)) / 2f
    val y = l.captionY
    canvas.drawText(left, x, y, muted)
    dot.color = sepColor
    canvas.drawCircle(x + lw + gap + sep, y - l.textSize * 0.33f, sep, dot)
    canvas.drawText(pct, x + lw + gap * 2 + sep * 2, y, strong)
    return p.mode
  }
}
