package expo.modules.livedwallpaper

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * In-app updates for the APK: download inside the app, check it, then hand it to Android's
 * installer. Android itself confirms the new APK is signed with the same key, so an update can
 * never replace Lived with something else.
 */
object Updater {
  private const val TAG = "LivedUpdate"

  private fun dir(context: Context) = File(context.cacheDir, "updates").apply { mkdirs() }

  /** Android 8+: the person must allow Lived to install apps, once. */
  fun canInstall(context: Context): Boolean =
    Build.VERSION.SDK_INT < 26 || context.packageManager.canRequestPackageInstalls()

  /** Opens "Install unknown apps" for Lived. */
  fun openInstallSettings(context: Context) {
    val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(intent)
    } catch (_: Exception) {
      context.startActivity(Intent(Settings.ACTION_SECURITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }

  private fun installedVersionCode(context: Context): Long {
    val info = context.packageManager.getPackageInfo(context.packageName, 0)
    @Suppress("DEPRECATION")
    return if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
  }

  /**
   * Downloads [url] to the cache, reporting progress (0..1), and checks it is Lived and newer
   * than what is installed. Returns the file path.
   */
  fun download(context: Context, url: String, onProgress: (Double) -> Unit): String {
    dir(context).listFiles()?.forEach { it.delete() }
    val part = File(dir(context), "lived.apk.part")
    val apk = File(dir(context), "lived.apk")
    var conn: HttpURLConnection? = null
    try {
      var target = URL(url)
      // Follow GitHub's redirect to its download host by hand, so it works on every Android.
      for (hop in 0 until 5) {
        conn = (target.openConnection() as HttpURLConnection).apply {
          instanceFollowRedirects = false
          connectTimeout = 20_000
          readTimeout = 30_000
          setRequestProperty("User-Agent", "Lived")
        }
        val code = conn.responseCode
        if (code in 300..399) {
          val next = conn.getHeaderField("Location") ?: throw IllegalStateException("Redirect without a location")
          conn.disconnect()
          target = URL(target, next)
          continue
        }
        if (code != 200) throw IllegalStateException("Download failed ($code)")
        break
      }
      val c = conn ?: throw IllegalStateException("No connection")
      val total = c.contentLengthLong
      var received = 0L
      var lastTick = 0L
      c.inputStream.use { input ->
        part.outputStream().use { out ->
          val buf = ByteArray(64 * 1024)
          while (true) {
            val n = input.read(buf)
            if (n < 0) break
            out.write(buf, 0, n)
            received += n
            val now = System.currentTimeMillis()
            if (total > 0 && now - lastTick > 120) {
              lastTick = now
              onProgress(received.toDouble() / total)
            }
          }
        }
      }
      if (total > 0 && received != total) throw IllegalStateException("The download was cut short")
      onProgress(1.0)
      if (!part.renameTo(apk)) throw IllegalStateException("Could not save the update")

      // It must be Lived, and newer than this install.
      val info = context.packageManager.getPackageArchiveInfo(apk.path, 0) ?: throw IllegalStateException("The update file is damaged")
      @Suppress("DEPRECATION")
      val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
      if (info.packageName != context.packageName) throw IllegalStateException("The update is not Lived")
      if (code <= installedVersionCode(context)) throw IllegalStateException("This version is already installed")
      Log.i(TAG, "Downloaded ${info.versionName} ($code), ${received / 1024} KB")
      return apk.path
    } catch (e: Exception) {
      part.delete()
      apk.delete()
      Log.w(TAG, "Download failed", e)
      throw e
    } finally {
      conn?.disconnect()
    }
  }

  /** Opens Android's installer on the downloaded update. */
  fun install(context: Context, path: String) {
    val file = File(path)
    if (!file.exists()) throw IllegalStateException("The update file is missing; download it again")
    val uri = Still.share(context, file)
    val intent = Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
    Log.i(TAG, "Opened the installer")
  }
}
