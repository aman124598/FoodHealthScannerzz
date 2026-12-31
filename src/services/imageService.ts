import { Image } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';

const maxEdge = 1600;
const uploadLimit = 1024 * 1024; // Target 1 MiB of binary JPEG before base64 transport.

export async function imageToBase64(uri: string): Promise<string> {
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

function scanDirectory() {
  if (!FileSystem.documentDirectory)
    throw new Error('Device storage unavailable');
  return FileSystem.documentDirectory + 'scans/';
}

export async function saveImageLocallyFromBase64(
  originalUri: string,
  base64: string,
) {
  const dir = scanDirectory();
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  const to = dir + 'scan_' + Date.now() + '.jpg';
  try {
    await FileSystem.copyAsync({ from: originalUri, to });
  } catch {
    // Android can expire a cache URI while the Gemini request is in flight.
    await FileSystem.writeAsStringAsync(to, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }
  return to;
}

export async function deleteLocalImage(uri: string) {
  const dir = scanDirectory();
  if (uri.startsWith(dir) && /^scan_\d+\.jpg$/.test(uri.slice(dir.length))) {
    await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
  }
}

async function encode(
  uri: string,
  width: number,
  height: number,
  limit: number,
  quality: number,
) {
  const context = ImageManipulator.manipulate(uri);
  try {
    if (Math.max(width, height) > limit) {
      context.resize(width > height ? { width: limit } : { height: limit });
    }
    const image = await context.renderAsync();
    try {
      return await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: quality,
        base64: true,
      });
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export async function processImageForAnalysis(
  uri: string,
  size?: { width?: number; height?: number },
) {
  const { width, height } =
    size?.width && size.height ? size : await Image.getSize(uri);
  if (!width || !height || width <= 0 || height <= 0)
    throw new Error('Invalid image size');
  let jpeg = await encode(uri, width, height, maxEdge, 0.82);
  if (jpeg.base64 && jpeg.base64.length * 0.75 > uploadLimit) {
    // Reuse the smaller JPEG for the second pass instead of decoding the original again.
    const first = jpeg;
    try {
      jpeg = await encode(first.uri, first.width, first.height, 1280, 0.74);
    } catch {
      // The first pass is already bounded by maxEdge.
    }
    if (jpeg.uri !== first.uri) await discardPrepared(first.uri);
  }
  const base64 = jpeg.base64 || (await imageToBase64(jpeg.uri));
  if (!base64) throw new Error('Empty image');
  return { base64, compressedUri: jpeg.uri };
}

async function discardCacheImage(uri: string, directories: string[]) {
  const cache = FileSystem.cacheDirectory;
  if (!cache || !uri.startsWith(cache)) return;
  const parts = uri.slice(cache.length).split('/');
  if (
    parts.length !== 2 ||
    !directories.includes(parts[0]) ||
    !/^[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|heic|heif|avif)$/i.test(parts[1])
  )
    return;
  await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
}

export function discardPrepared(uri: string) {
  return discardCacheImage(uri, ['ImageManipulator']);
}

export function discardSource(uri: string) {
  // Never touch gallery originals or content provider URIs.
  return discardCacheImage(uri, ['Camera', 'ImagePicker']);
}
