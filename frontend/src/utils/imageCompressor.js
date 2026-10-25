/**
 * Client-side image compressor for flyers, products, and avatars.
 * Resizes large images (e.g. phone camera photos 5MB-15MB) to max 1600x1600
 * and compresses them to ~300KB-800KB JPEG in ~50ms.
 *
 * This prevents:
 * 1. Vercel 4.5MB Serverless Function payload limit errors (413).
 * 2. Mobile network upload timeouts (Axios ECONNABORTED).
 * 3. Incompatible phone image formats (e.g. HEIC on iPhones).
 */
export async function compressImage(file, { maxWidth = 1600, maxHeight = 1600, quality = 0.85 } = {}) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    return file;
  }

  // If already under 800KB and standard format, skip compression
  if (file.size <= 800 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp')) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
              const compressedFile = new File([blob], cleanName, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => {
        // If image loading fails (e.g. unsupported raw format), resolve original file
        resolve(file);
      };

      img.src = event.target.result;
    };

    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}
