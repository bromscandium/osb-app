package expo.modules.osbbuild

import android.content.pm.ApplicationInfo
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.zip.ZipFile

class OsbBuildModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OsbBuild")

    Function("read") {
      val info = appContext.reactContext?.applicationInfo ?: return@Function null

      val abis = runCatching {
        ZipFile(info.sourceDir).use { zip ->
          zip.entries().asSequence()
            .map { it.name }
            .filter { it.startsWith("lib/") && it.endsWith(".so") }
            .map { it.split("/")[1] }
            .toSortedSet()
            .toList()
        }
      }.getOrDefault(emptyList())

      val version = runCatching {
        appContext.reactContext?.packageManager
          ?.getPackageInfo(info.packageName, 0)
          ?.versionName
      }.getOrNull()

      mapOf(
        "version" to version,
        "debuggable" to ((info.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0),
        "abis" to abis,
        "split" to (info.splitSourceDirs?.isNotEmpty() == true),
      )
    }
  }
}
