package expo.modules.osbicons

import android.content.ComponentName
import android.content.pm.PackageManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val MAIN_ACTIVITY = "MainActivity"

class OsbIconsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OsbIcons")

    Function("wear") { alias: String ->
      val packageName = context().packageName
      val manager = context().packageManager
      val aliases = known()

      val wanted =
        aliases.firstOrNull { it.substringAfterLast('.') == alias }
          ?: aliases.firstOrNull { it.substringAfterLast('.') == MAIN_ACTIVITY }
          ?: return@Function null

      for (one in aliases) {
        val state =
          if (one == wanted) {
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED
          } else {
            PackageManager.COMPONENT_ENABLED_STATE_DISABLED
          }

        manager.setComponentEnabledSetting(
          ComponentName(packageName, one),
          state,
          PackageManager.DONT_KILL_APP,
        )
      }

      wanted.substringAfterLast('.')
    }
  }

  private fun context() =
    appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun known(): List<String> {
    val manager = context().packageManager

    val activities =
      manager
        .getPackageInfo(
          context().packageName,
          PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS,
        )
        .activities
        ?: return emptyList()

    return activities
      .map { it.name }
      .filter { it.substringAfterLast('.').startsWith(MAIN_ACTIVITY) }
  }
}
