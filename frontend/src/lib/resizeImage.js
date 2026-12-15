// Shrinks a photo in the browser before upload: phone photos are often 4–8 MB,
// and the school only needs them screen-sized. Returns a JPEG Blob plus its size.
const MAX_SIDE = 1600;
const QUALITY = 0.82;

export async function resizeImage(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    throw new Error('Choose a photo (JPEG, PNG or WebP).');
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error("This photo couldn't be opened. Try a JPEG or PNG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
  if (!blob) throw new Error("This photo couldn't be prepared for upload.");
  return { blob: new File([blob], 'photo.jpg', { type: 'image/jpeg' }), width, height };
}
