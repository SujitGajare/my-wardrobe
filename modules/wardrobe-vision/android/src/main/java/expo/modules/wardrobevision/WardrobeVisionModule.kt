package expo.modules.wardrobevision

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.ContentValues
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.exifinterface.media.ExifInterface
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class VisionException(message: String, cause: Throwable? = null) : CodedException("ERR_VISION", message, cause)

/** Pixel access and model running. All decisions about what the pixels mean live in src/vision. */
class WardrobeVisionModule : Module() {
  private val env by lazy { OrtEnvironment.getEnvironment() }
  private val sessions = HashMap<String, OrtSession>()

  override fun definition() = ModuleDefinition {
    Name("WardrobeVision")

    // RGB bytes at exactly width x height. crop: keep proportions and cut the middle; otherwise stretch.
    AsyncFunction("readPixels") { uri: String, width: Int, height: Int, crop: Boolean ->
      val full = decode(uri, max(width, height) * 2)
      val scaled = if (crop) {
        val scale = max(width.toFloat() / full.width, height.toFloat() / full.height)
        val w = max(width, (full.width * scale).roundToInt())
        val h = max(height, (full.height * scale).roundToInt())
        Bitmap.createBitmap(shrink(full, w, h), (w - width) / 2, (h - height) / 2, width, height)
      } else {
        shrink(full, width, height)
      }
      val argb = IntArray(width * height)
      scaled.getPixels(argb, 0, width, 0, 0, width, height)
      val out = ByteArray(width * height * 3)
      for (i in argb.indices) {
        val p = argb[i]
        out[i * 3] = (p shr 16).toByte()
        out[i * 3 + 1] = (p shr 8).toByte()
        out[i * 3 + 2] = p.toByte()
      }
      out
    }

    // Little-endian float32 in and out. Returns the first output of the model.
    AsyncFunction("runModel") { modelUri: String, input: ByteArray, shape: List<Int> ->
      val session = synchronized(sessions) {
        sessions.getOrPut(modelUri) {
          val options = OrtSession.SessionOptions()
          options.setIntraOpNumThreads(min(4, Runtime.getRuntime().availableProcessors()))
          options.addConfigEntry("session.intra_op.allow_spinning", "0") // waiting threads sleep, which saves battery
          env.createSession(fileOf(modelUri).path, options)
        }
      }
      val direct = ByteBuffer.allocateDirect(input.size).order(ByteOrder.nativeOrder())
      direct.put(input).rewind()
      val dims = LongArray(shape.size) { shape[it].toLong() }
      OnnxTensor.createTensor(env, direct.asFloatBuffer(), dims).use { tensor ->
        session.run(mapOf(session.inputNames.first() to tensor)).use { result ->
          val floats = (result.get(0) as OnnxTensor).floatBuffer
          val out = ByteBuffer.allocate(floats.remaining() * 4).order(ByteOrder.nativeOrder())
          out.asFloatBuffer().put(floats)
          out.array()
        }
      }
    }

    // Applies an 8-bit mask to a photo, trims the empty edges and saves a see-through WebP.
    AsyncFunction("saveCutout") { uri: String, mask: ByteArray, maskWidth: Int, maskHeight: Int, box: List<Double>, outUri: String, maxSize: Int ->
      val photo = decode(uri, 1600)
      val left = (box[0] * photo.width).toInt().coerceIn(0, photo.width - 1)
      val top = (box[1] * photo.height).toInt().coerceIn(0, photo.height - 1)
      val right = (box[2] * photo.width).roundToInt().coerceIn(left + 1, photo.width)
      val bottom = (box[3] * photo.height).roundToInt().coerceIn(top + 1, photo.height)
      val w = right - left
      val h = bottom - top
      val pixels = IntArray(w * h)
      photo.getPixels(pixels, 0, w, left, top, w, h)
      for (y in 0 until h) {
        val my = ((y + top + 0.5f) * maskHeight / photo.height - 0.5f).coerceIn(0f, maskHeight - 1f)
        val y0 = my.toInt()
        val y1 = min(y0 + 1, maskHeight - 1)
        val fy = my - y0
        for (x in 0 until w) {
          val mx = ((x + left + 0.5f) * maskWidth / photo.width - 0.5f).coerceIn(0f, maskWidth - 1f)
          val x0 = mx.toInt()
          val x1 = min(x0 + 1, maskWidth - 1)
          val fx = mx - x0
          val a = (mask[y0 * maskWidth + x0].toInt() and 255) * (1 - fx) + (mask[y0 * maskWidth + x1].toInt() and 255) * fx
          val b = (mask[y1 * maskWidth + x0].toInt() and 255) * (1 - fx) + (mask[y1 * maskWidth + x1].toInt() and 255) * fx
          val alpha = (a * (1 - fy) + b * fy).roundToInt()
          val i = y * w + x
          pixels[i] = (alpha shl 24) or (pixels[i] and 0xFFFFFF)
        }
      }
      var cut = Bitmap.createBitmap(pixels, w, h, Bitmap.Config.ARGB_8888)
      val scale = min(1f, maxSize.toFloat() / max(w, h))
      if (scale < 1f) cut = shrink(cut, max(1, (w * scale).roundToInt()), max(1, (h * scale).roundToInt()))
      val file = fileOf(outUri)
      file.parentFile?.mkdirs()
      @Suppress("DEPRECATION")
      val format = if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP
      FileOutputStream(file).use { cut.compress(format, 88, it) }
      mapOf("width" to cut.width, "height" to cut.height)
    }

    // Copies a file into the phone's Downloads folder, which needs no permission from Android 10 on.
    // Returns the name it got there, or null on older phones.
    AsyncFunction("saveToDownloads") { uri: String, name: String, mimeType: String ->
      if (Build.VERSION.SDK_INT < 29) return@AsyncFunction null
      val resolver = (appContext.reactContext ?: throw VisionException("The app is closing")).contentResolver
      val values = ContentValues().apply {
        put(MediaStore.Downloads.DISPLAY_NAME, name)
        put(MediaStore.Downloads.MIME_TYPE, mimeType)
        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
        put(MediaStore.Downloads.IS_PENDING, 1)
      }
      val target = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: throw VisionException("Downloads is not available")
      try {
        (resolver.openOutputStream(target) ?: throw VisionException("Downloads is not available")).use { out ->
          fileOf(uri).inputStream().use { it.copyTo(out) }
        }
        resolver.update(target, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
      } catch (e: Exception) {
        resolver.delete(target, null, null) // no half-written backup may stay behind
        throw e
      }
      resolver.query(target, arrayOf(MediaStore.Downloads.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } ?: name
    }

    AsyncFunction("release") {
      synchronized(sessions) {
        sessions.values.forEach { it.close() }
        sessions.clear()
      }
    }

    OnDestroy {
      synchronized(sessions) {
        sessions.values.forEach { it.close() }
        sessions.clear()
      }
    }
  }

  private fun fileOf(uri: String): File =
    if (uri.startsWith("/")) File(uri) else File(Uri.parse(uri).path ?: throw VisionException("Not a file: $uri"))

  /** Opens a photo upright, no smaller than `atLeast` on its short side when the photo allows it. */
  private fun decode(uri: String, atLeast: Int): Bitmap {
    val path = fileOf(uri).path
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(path, bounds)
    var sample = 1
    while (min(bounds.outWidth, bounds.outHeight) / (sample * 2) >= atLeast) sample *= 2
    val options = BitmapFactory.Options().apply {
      inSampleSize = sample
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    val bitmap = BitmapFactory.decodeFile(path, options) ?: throw VisionException("This photo could not be opened")
    val degrees = ExifInterface(path).rotationDegrees
    if (degrees == 0) return bitmap
    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, Matrix().apply { postRotate(degrees.toFloat()) }, true)
  }

  /** Halves until close to the target, so fine patterns average out and do not shimmer. */
  private fun shrink(source: Bitmap, width: Int, height: Int): Bitmap {
    var b = source
    while (b.width >= width * 2 && b.height >= height * 2) {
      b = Bitmap.createScaledBitmap(b, b.width / 2, b.height / 2, true)
    }
    return if (b.width == width && b.height == height) b else Bitmap.createScaledBitmap(b, width, height, true)
  }
}
