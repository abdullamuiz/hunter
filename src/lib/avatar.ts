/** Username rules: 3–20 chars, lowercase letters, numbers, underscore, dot. */
export const cleanUsername = (v: string) => v.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 20);
export const validUsername = (v: string) => /^[a-z0-9_.]{3,20}$/.test(v);

/** Square-crop and shrink a photo to a small JPEG data URL (keeps storage tiny). */
export async function resizeImage(file: Blob, size = 256): Promise<string> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d')!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close();
  return c.toDataURL('image/jpeg', 0.85);
}
