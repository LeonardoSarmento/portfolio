/**
 * The geometry of the portrait cropper, kept apart from the screen so it can be tested. The picture is
 * shown inside a square window of `view` px; `zoom` is how many times it is magnified over the smallest
 * size that still covers the window (1 = the picture just fills it), and `x`/`y` move it from the centre.
 */
export type Size = { width: number; height: number };
export type Crop = { zoom: number; x: number; y: number };

export const MAX_ZOOM = 4;

/** Scale (window px per image px) at which the picture just covers the window. */
export const coverScale = (image: Size, view: number) => view / Math.min(image.width, image.height);

/** Keeps the window inside the picture: the offset can only go as far as the picture's edge. */
export function clampCrop(crop: Crop, image: Size, view: number): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom));
  const scale = coverScale(image, view) * zoom;
  const maxX = Math.max(0, (image.width * scale - view) / 2);
  const maxY = Math.max(0, (image.height * scale - view) / 2);
  return { zoom, x: Math.min(maxX, Math.max(-maxX, crop.x)), y: Math.min(maxY, Math.max(-maxY, crop.y)) };
}

/** The square of the original picture, in its own pixels, that the window shows. */
export function sourceRect(crop: Crop, image: Size, view: number) {
  const scale = coverScale(image, view) * crop.zoom;
  const side = view / scale;
  return {
    sx: image.width / 2 - crop.x / scale - side / 2,
    sy: image.height / 2 - crop.y / scale - side / 2,
    side,
  };
}

/** A new zoom that keeps the point under the window's centre where it is. */
export function zoomTo(crop: Crop, nextZoom: number, image: Size, view: number): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
  const ratio = zoom / crop.zoom;
  return clampCrop({ zoom, x: crop.x * ratio, y: crop.y * ratio }, image, view);
}
