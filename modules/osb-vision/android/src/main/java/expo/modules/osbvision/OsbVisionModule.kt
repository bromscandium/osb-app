package expo.modules.osbvision

import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.view.View
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class OsbVisionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OsbVision")

    Function("apply") { matrix: List<Double>? ->
      val activity = appContext.currentActivity ?: return@Function false

      activity.runOnUiThread {
        val root = activity.window.decorView

        if (matrix == null || matrix.size != 20) {
          root.setLayerType(View.LAYER_TYPE_NONE, null)
        } else {
          val paint = Paint()
          paint.colorFilter =
            ColorMatrixColorFilter(matrix.map { it.toFloat() }.toFloatArray())
          root.setLayerType(View.LAYER_TYPE_HARDWARE, paint)
        }
      }

      true
    }
  }
}
