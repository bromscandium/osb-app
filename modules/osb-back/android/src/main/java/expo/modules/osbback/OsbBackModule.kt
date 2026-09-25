package expo.modules.osbback

import android.app.Activity
import android.os.Build
import android.window.BackEvent
import android.window.OnBackAnimationCallback
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.annotation.RequiresApi
import androidx.core.os.bundleOf
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val ANIMATED_FROM = 34

class OsbBackModule : Module() {
  private var held: OnBackInvokedCallback? = null
  private var wanted = false

  override fun definition() = ModuleDefinition {
    Name("OsbBack")

    Events("onBackStarted", "onBackProgressed", "onBackCancelled", "onBackInvoked")

    Function("supported") { Build.VERSION.SDK_INT >= ANIMATED_FROM }

    Function("finish") {
      val activity = appContext.currentActivity ?: return@Function false

      activity.runOnUiThread { activity.finish() }

      true
    }

    Function("listen") { on: Boolean ->
      if (Build.VERSION.SDK_INT < ANIMATED_FROM) return@Function false

      wanted = on

      val activity = appContext.currentActivity ?: return@Function false

      activity.runOnUiThread { if (on) attach(activity) else detach(activity) }

      true
    }

    OnActivityEntersForeground {
      if (Build.VERSION.SDK_INT < ANIMATED_FROM) return@OnActivityEntersForeground

      if (!wanted) return@OnActivityEntersForeground

      appContext.currentActivity?.let { activity ->
        activity.runOnUiThread { attach(activity) }
      }
    }

    OnActivityEntersBackground {
      if (Build.VERSION.SDK_INT < ANIMATED_FROM) return@OnActivityEntersBackground

      appContext.currentActivity?.let { activity ->
        activity.runOnUiThread { detach(activity) }
      }
    }

    OnDestroy {
      if (Build.VERSION.SDK_INT < ANIMATED_FROM) return@OnDestroy

      appContext.currentActivity?.let { detach(it) }
    }
  }

  @RequiresApi(ANIMATED_FROM)
  private fun moved(event: BackEvent) = bundleOf(
    "progress" to event.progress,
    "edge" to event.swipeEdge,
    "touchX" to event.touchX,
    "touchY" to event.touchY,
  )

  @RequiresApi(ANIMATED_FROM)
  private fun attach(activity: Activity) {
    if (held != null) return

    val made = object : OnBackAnimationCallback {
      override fun onBackStarted(backEvent: BackEvent) {
        sendEvent("onBackStarted", moved(backEvent))
      }

      override fun onBackProgressed(backEvent: BackEvent) {
        sendEvent("onBackProgressed", moved(backEvent))
      }

      override fun onBackCancelled() {
        sendEvent("onBackCancelled", bundleOf())
      }

      override fun onBackInvoked() {
        sendEvent("onBackInvoked", bundleOf())
      }
    }

    activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(
      OnBackInvokedDispatcher.PRIORITY_OVERLAY,
      made,
    )

    held = made
  }

  @RequiresApi(ANIMATED_FROM)
  private fun detach(activity: Activity) {
    val made = held ?: return

    activity.onBackInvokedDispatcher.unregisterOnBackInvokedCallback(made)
    held = null
  }
}
