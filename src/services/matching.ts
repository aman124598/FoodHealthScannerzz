import { hash } from 'fast-sha256';
import { toByteArray } from 'base64-js';
import { decode } from 'jpeg-js';
import Reader from '@zxing/library/cjs/core/oned/MultiFormatUPCEANReader';
import BinaryBitmap from '@zxing/library/cjs/core/BinaryBitmap';
import RGBLuminanceSource from '@zxing/library/cjs/core/RGBLuminanceSource';
import HybridBinarizer from '@zxing/library/cjs/core/common/HybridBinarizer';
import DecodeHintType from '@zxing/library/cjs/core/DecodeHintType';
import BarcodeFormat from '@zxing/library/cjs/core/BarcodeFormat';

export const photoKey = (base64: string) =>
  Array.from(hash(toByteArray(base64)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

// Only accept retail codes validated by the local decoder. Do not match by product name.
export function readBarcode(base64: string): string | null {
  try {
    const { width, height, data } = decode(toByteArray(base64), {
      useTArray: true,
      maxResolutionInMP: 5,
      maxMemoryUsageInMB: 128,
    });
    const gray = new Uint8ClampedArray(width * height);
    for (let i = 0; i < gray.length; i++) {
      const j = i * 4;
      gray[i] = (data[j] + 2 * data[j + 1] + data[j + 2]) >> 2;
    }
    const hints = new Map([[DecodeHintType.TRY_HARDER, true]]);
    const reader = new Reader();
    for (const vertical of [false, true]) {
      const pixels = vertical ? new Uint8ClampedArray(gray.length) : gray;
      if (vertical) {
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            pixels[x * height + y] = gray[y * width + x];
      }
      const source = new RGBLuminanceSource(
        pixels,
        vertical ? height : width,
        vertical ? width : height,
      );
      try {
        const result = reader.decode(
          new BinaryBitmap(new HybridBinarizer(source)),
          hints,
        );
        const code = result.getText();
        if (!/^(?:\d{8}|\d{12,13})$/.test(code) || /^0+$/.test(code)) continue;
        if (result.getBarcodeFormat() === BarcodeFormat.UPC_E)
          return 'upce:' + code;
        return 'gtin:' + code.padStart(14, '0');
      } catch {
        /* Also try vertical bars in a rotated photo. */
      }
    }
  } catch {
    /* Unsupported image: continue with the normal analysis. */
  }
  return null;
}
