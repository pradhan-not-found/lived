package expo.modules.livedwallpaper

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import java.util.Calendar
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** What the app last told the wallpaper to show. Written by the app, read on every draw. */
data class WallpaperConfig(val mode: String, val birth: Calendar?, val lifespan: Int)

object WallpaperPrefs {
  private const val NAME = "lived_wallpaper"

  fun save(context: Context, mode: String, birth: String?, lifespan: Int) {
    context.getSharedPreferences(NAME, Context.MODE_PRIVATE)
      .edit()
      .putString("mode", mode)
      .putString("birth", birth)
      .putInt("lifespan", lifespan)
      .apply()
  }

  fun load(context: Context): WallpaperConfig {
    val prefs = context.getSharedPreferences(NAME, Context.MODE_PRIVATE)
    val birth = prefs.getString("birth", null)?.let { iso ->
      val parts = iso.split("-").mapNotNull { it.toIntOrNull() }
      if (parts.size == 3) Calendar.getInstance().apply { clear(); set(parts[0], parts[1] - 1, parts[2]) } else null
    }
    return WallpaperConfig(prefs.getString("mode", "year") ?: "year", birth, prefs.getInt("lifespan", 80))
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

/** Draws the wallpaper: black, the dots in the middle, "26 days left · 93%" below. */
class DotsPainter(private val context: Context) {
  private val dot = Paint(Paint.ANTI_ALIAS_FLAG)
  private val muted = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.argb(128, 255, 255, 255)
    typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
  }
  private val strong = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.WHITE
    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
  }
  private val rest = Color.rgb(38, 38, 40)

  fun paint(canvas: Canvas) {
    val w = canvas.width.toFloat()
    val h = canvas.height.toFloat()
    canvas.drawColor(Color.BLACK)

    val p = ProgressMath.of(WallpaperPrefs.load(context), Calendar.getInstance())
    val density = context.resources.displayMetrics.density

    // Pick the column count that gives the largest dots, as the app does.
    val boxW = w * 0.62f
    val boxH = h * 0.40f
    val maxPitch = density * when (p.mode) { "day" -> 62f; "month" -> 54f; else -> 40f }
    val range = when (p.mode) { "day" -> 6..6; "month" -> 7..7; else -> 1..min(p.total, 80) }
    var cols = 1
    var rows = p.total
    var pitch = 0f
    for (c in range) {
      val r = (p.total + c - 1) / c
      val pt = min(min(boxW / c, boxH / r), maxPitch)
      if (pt > pitch + 0.01f) { cols = c; rows = r; pitch = pt }
    }
    val radius = pitch * (if (p.mode == "day" || p.mode == "month") 0.33f else 0.31f)
    val gridW = cols * pitch
    val gridH = rows * pitch
    val ox = (w - gridW) / 2f
    val oy = h * 0.54f - gridH / 2f

    for (i in 0 until p.total) {
      dot.color = if (i <= p.passed) Color.WHITE else rest
      canvas.drawCircle(ox + (i % cols) * pitch + pitch / 2f, oy + (i / cols) * pitch + pitch / 2f, radius, dot)
    }

    // Caption: "26 days left · 93%"
    val size = 14f * density
    muted.textSize = size
    strong.textSize = size
    val left = "${p.left} ${p.unit} left"
    val pct = "${floor(p.fraction * 100).toInt()}%"
    val gap = 9f * density
    val sep = 1.6f * density
    val lw = muted.measureText(left)
    val pw = strong.measureText(pct)
    val total = lw + gap * 2 + sep * 2 + pw
    val x = (w - total) / 2f
    val y = oy + gridH + 30f * density
    canvas.drawText(left, x, y, muted)
    dot.color = Color.argb(77, 255, 255, 255)
    canvas.drawCircle(x + lw + gap + sep, y - size * 0.32f, sep, dot)
    canvas.drawText(pct, x + lw + gap * 2 + sep * 2, y, strong)
  }
}
