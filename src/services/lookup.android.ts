import { scanFromURLAsync } from 'expo-camera';
import { readBarcode } from './matching';

// On Android use the native decoder to keep image decoding off the JS thread.
export async function lookupBarcode(uri: string, base64: string) {
  try {
    const results = await scanFromURLAsync(uri, [
      'ean13',
      'ean8',
      'upc_a',
      'upc_e',
    ]);
    if (results.length !== 1) return null;
    const { type, data } = results[0];
    if (!/^(?:\d{8}|\d{12,13})$/.test(data) || /^0+$/.test(data)) return null;
    return type === 'upc_e' ? 'upce:' + data : 'gtin:' + data.padStart(14, '0');
  } catch {
    return readBarcode(base64);
  }
}
