package expo.modules.osbnotices

import android.content.Intent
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
