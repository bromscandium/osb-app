import { File } from 'expo-file-system';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { useRef, useState } from 'react';

import { readReady } from '@/features/ai/domain/choice';
import { heardSomething } from '@/features/ai/domain/heard';

export type DictationTrouble = 'refused' | 'failed' | 'nothing' | 'noVendor';

export interface Dictation {
  listening: boolean;
  hearing: boolean;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

interface Options {
  onHeard: (said: string) => void;
  onTrouble: (trouble: DictationTrouble) => void;
}

const MIME = 'audio/aac';

const RECORDING = {
  ...RecordingPresets.HIGH_QUALITY,
  extension: '.aac',
  isMeteringEnabled: true,
  android: {
    extension: '.aac',
    outputFormat: 'aac_adts' as const,
    audioEncoder: 'aac' as const,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
  },
};

const LISTEN_EVERY = 150;
const SILENT_DB = -160;

export const useDictation = ({ onHeard, onTrouble }: Options): Dictation => {
  const recorder = useAudioRecorder(RECORDING);
  const [listening, setListening] = useState(false);
  const [hearing, setHearing] = useState(false);
  const loudest = useRef(SILENT_DB);
  const meter = useRef<ReturnType<typeof setInterval> | null>(null);

  const watchLoudness = () => {
    loudest.current = SILENT_DB;

    meter.current = setInterval(() => {
      const level = recorder.getStatus().metering;
      if (typeof level === 'number' && level > loudest.current) {
        loudest.current = level;
      }
    }, LISTEN_EVERY);
  };

  const stopWatching = (): number => {
    if (meter.current !== null) clearInterval(meter.current);
    meter.current = null;

    return recorder.getStatus().durationMillis;
  };

  const start = async (): Promise<void> => {
    const granted = await requestRecordingPermissionsAsync();

    if (!granted.granted) {
      onTrouble('refused');
      return;
    }

    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      watchLoudness();
      setListening(true);
    } catch {
      setListening(false);
      onTrouble('failed');
    }
  };

  const stop = async (): Promise<void> => {
    if (!listening) return;

    setListening(false);

    const spoken = stopWatching();

    try {
      await recorder.stop();
    } catch {
      onTrouble('failed');
      return;
    }

    const uri = recorder.uri;
    if (!uri) {
      onTrouble('nothing');
      return;
    }

    if (!heardSomething(loudest.current, spoken)) {
      new File(uri).delete();
      onTrouble('nothing');
      return;
    }

    setHearing(true);

    try {
      const said = await transcribe(uri);

      if (said === null) return;
      if (said.length === 0) {
        onTrouble('nothing');
        return;
      }

      onHeard(said);
    } finally {
      setHearing(false);
    }
  };

  const transcribe = async (uri: string): Promise<string | null> => {
    const state = await readReady();

    if (state.kind !== 'ready' || !state.choice.vendor.hear) {
      onTrouble('noVendor');
      return null;
    }

    const sound = new File(uri);
    const heard = await state.choice.vendor.hear(
      state.key,
      state.choice.model,
      { base64: await sound.base64(), mime: MIME },
    );

    sound.delete();

    if (!heard.ok) {
      onTrouble('failed');
      return null;
    }

    return heard.value.trim();
  };

  return { listening, hearing, start, stop };
};
