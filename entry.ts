import 'expo-router/entry';

const registerWidgets = async () => {
  try {
    const { registerWidgetTaskHandler } =
      await import('react-native-android-widget');
    const { widgetTaskHandler } =
      await import('./src/features/widgets/task-handler');

    registerWidgetTaskHandler(widgetTaskHandler);
  } catch {
    // Widgets are native; a build without them simply has none.
  }
};

void registerWidgets();
