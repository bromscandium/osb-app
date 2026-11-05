import 'expo-router/entry';
import { logger } from './src/lib/log';
import { startLogSink } from './src/lib/log/sink';
import './src/features/background/register';

import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { widgetTaskHandler } from './src/features/widgets/components/WidgetTaskHandler';

startLogSink();
logger('app').info('start');

registerWidgetTaskHandler(widgetTaskHandler);
