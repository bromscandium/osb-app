package expo.modules.osbnotices

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class Notice(
  val packageName: String,
  val title: String,
  val text: String,
  val postedAt: Long,
)

object NoticeStore {
  private const val STORE = "osb-notices"
  private const val WATCHED = "watched"
  private const val QUEUE = "queue"
  private const val LEARNING = "learning"
  private const val MOST = 500

  private fun prefs(context: Context) =
    context.getSharedPreferences(STORE, Context.MODE_PRIVATE)

  fun learn(context: Context, on: Boolean) {
    prefs(context).edit().putBoolean(LEARNING, on).apply()
  }

  fun learning(context: Context): Boolean =
    prefs(context).getBoolean(LEARNING, false)

  fun watch(context: Context, packages: List<String>) {
    prefs(context).edit().putStringSet(WATCHED, packages.toSet()).apply()
  }

  fun watched(context: Context): List<String> =
    prefs(context).getStringSet(WATCHED, emptySet())?.toList() ?: emptyList()

  fun watches(context: Context, packageName: String): Boolean =
    prefs(context).getStringSet(WATCHED, emptySet())?.contains(packageName) ?: false

  fun keep(context: Context, notice: Notice) {
    val queue = read(context)

    for (at in 0 until queue.length()) {
      val held = queue.optJSONObject(at) ?: continue

      if (
        held.optString("packageName") == notice.packageName &&
        held.optString("title") == notice.title &&
        held.optString("text") == notice.text
      ) return
    }

    queue.put(
      JSONObject()
        .put("packageName", notice.packageName)
        .put("title", notice.title)
        .put("text", notice.text)
        .put("postedAt", notice.postedAt),
    )

    val trimmed = JSONArray()
    val from = maxOf(0, queue.length() - MOST)
    for (at in from until queue.length()) trimmed.put(queue.get(at))

    prefs(context).edit().putString(QUEUE, trimmed.toString()).apply()
  }

  fun waiting(context: Context): Int = read(context).length()

  fun drain(context: Context): List<Map<String, Any>> {
    val queue = read(context)
    val rows = mutableListOf<Map<String, Any>>()

    for (at in 0 until queue.length()) {
      val row = queue.optJSONObject(at) ?: continue

      rows.add(
        mapOf(
          "packageName" to row.optString("packageName"),
          "title" to row.optString("title"),
          "text" to row.optString("text"),
          "postedAt" to row.optLong("postedAt"),
        ),
      )
    }

    prefs(context).edit().remove(QUEUE).apply()

    return rows
  }

  private fun read(context: Context): JSONArray {
    val stored = prefs(context).getString(QUEUE, null) ?: return JSONArray()

    return runCatching { JSONArray(stored) }.getOrElse { JSONArray() }
  }
}
