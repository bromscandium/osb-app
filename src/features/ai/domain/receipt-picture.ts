import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const WIDTH = 1200;
const QUALITY = 0.7;

export const receiptPicture = async (
  uri: string,
): Promise<{ base64: string; mime: string } | null> => {
  const image = await ImageManipulator.manipulate(uri)
    .resize({ width: WIDTH })
    .renderAsync();
  const saved = await image.saveAsync({
    compress: QUALITY,
    format: SaveFormat.JPEG,
    base64: true,
  });

  return saved.base64 ? { base64: saved.base64, mime: 'image/jpeg' } : null;
};
