import type { ImageAttachment } from '../types/chat';

const MAX_DIMENSION = 1280;
const MAX_OUTPUT_BYTES = 3_500_000;

/**
 * Compresses and converts a user-selected image file into a base64 payload suitable for Gemini Vision.
 */
export async function processImageFile(file: File): Promise<ImageAttachment> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, WebP, or GIF).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  // Resize large photos on an offscreen canvas so mobile uploads stay fast
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not available in this browser.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType = file.type === 'image/png' && file.size < 900_000 ? 'image/png' : 'image/jpeg';
  const compressedUrl = canvas.toDataURL(mimeType, mimeType === 'image/jpeg' ? 0.84 : undefined);
  const base64Data = compressedUrl.replace(/^data:[^;]+;base64,/, '');

  if (base64Data.length > MAX_OUTPUT_BYTES) {
    throw new Error('This image is still too large after compression. Please pick a smaller image.');
  }

  return {
    mimeType,
    data: base64Data,
    previewUrl: compressedUrl,
    name: file.name || 'image.jpg',
  };
}
