// src/utils/image.js
export function getEventImage(event) {
  if (!event) return null;
  const img = event.image_url || event.image_path;
  if (!img) return null;
  if (typeof img === 'string') {
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:') || img.startsWith('/')) {
      return img;
    }
    return `/storage/${img}`;
  }
  return null;
}

