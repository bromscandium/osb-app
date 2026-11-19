package expo.modules.osbnotices

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.util.Base64
import java.io.ByteArrayOutputStream
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class OsbNoticesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OsbNotices")

    Function("granted") {
      val context = appContext.reactContext ?: return@Function false

      NotificationManagerCompat.getEnabledListenerPackages(context)
        .contains(context.packageName)
    }

    Function("openSettings") {
      val context = appContext.reactContext ?: return@Function false

      context.startActivity(
        Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )

      true
    }

    Function("watch") { packages: List<String> ->
      val context = appContext.reactContext ?: return@Function false

      NoticeStore.watch(context, packages)

      true
    }

    Function("installed") { packages: List<String> ->
      val context = appContext.reactContext ?: return@Function emptyList<String>()
      val manager = context.packageManager

      packages.filter { name ->
        runCatching { manager.getPackageInfo(name, 0) }.isSuccess
      }
    }

    AsyncFunction("launchable") {
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, String>>()
      val manager = context.packageManager
      val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)

      manager.queryIntentActivities(launcher, 0)
        .map { it.activityInfo.applicationInfo }
        .distinctBy { it.packageName }
        .filter { it.packageName != context.packageName }
        .map {
          mapOf(
            "packageName" to it.packageName,
            "label" to manager.getApplicationLabel(it).toString(),
          )
        }
        .sortedBy { it["label"]?.lowercase() }
    }

    AsyncFunction("icon") { packageName: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      val drawable = runCatching {
        context.packageManager.getApplicationIcon(packageName)
      }.getOrNull() ?: return@AsyncFunction null

      val side = 96
      val bitmap = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap)
      drawable.setBounds(0, 0, side, side)
      drawable.draw(canvas)

      val out = ByteArrayOutputStream()
      bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
      Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    Function("watched") {
      val context = appContext.reactContext ?: return@Function emptyList<String>()

      NoticeStore.watched(context)
    }

    Function("learn") { on: Boolean ->
      val context = appContext.reactContext ?: return@Function false

      NoticeStore.learn(context, on)

      on
    }

    Function("learning") {
      val context = appContext.reactContext ?: return@Function false

      NoticeStore.learning(context)
    }

    Function("waiting") {
      val context = appContext.reactContext ?: return@Function 0

      NoticeStore.waiting(context)
    }

    AsyncFunction("drain") {
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any>>()

      NoticeStore.drain(context)
    }
  }
}
