package expo.modules.osbnotices

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class NoticeListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    val posted = sbn ?: return
    val from = posted.packageName ?: return

    val known = NoticeStore.watches(applicationContext, from)

    if (!known && !NoticeStore.learning(applicationContext)) return

    val shown = posted.notification ?: return
    val skipped = Notification.FLAG_GROUP_SUMMARY or Notification.FLAG_ONGOING_EVENT

    if (shown.flags and skipped != 0) return

    val extras = shown.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""

    val text =
      extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
        ?: extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()
        ?: ""

    if (title.isBlank() && text.isBlank()) return

    NoticeStore.keep(
      applicationContext,
      Notice(from, title, text, posted.postTime),
    )
  }
}
