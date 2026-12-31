// Convert browser uploads and camera data URLs to the JPEG format sent to Gemini.
export async function processImageForAnalysis(uri: string) {
  const image = new Image();
  image.src = uri;
  await image.decode();
  const canvas = document.createElement('canvas');
  const scale = Math.min(
    1,
    1920 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser image conversion unavailable');
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const base64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
  return { base64, compressedUri: uri };
}

// The SQLite row owns the image on web, so deleting it also removes the photo.
export async function saveImageLocallyFromBase64(_uri: string, base64: string) {
  return 'data:image/jpeg;base64,' + base64;
}

export async function deleteLocalImage() {}

export async function imageToBase64(uri: string) {
  const prefix = 'data:image/jpeg;base64,';
  if (!uri.startsWith(prefix)) throw new Error('Saved photo unavailable');
  return uri.slice(prefix.length);
}

export async function discardPrepared(_uri: string) {}

export async function discardSource(uri: string) {
  if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
}
