import { readBarcode } from './matching';

export async function lookupBarcode(_uri: string, base64: string) {
  return readBarcode(base64);
}
