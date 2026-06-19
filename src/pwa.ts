/**
 * Progressive Web App (PWA) utilities and registration
 */

export async function generatePwaIcons() {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  
  try {
    const cache = await caches.open('anora-cache-v1');
    
    // Check if we already cached the PNGs
    const has192 = await cache.match('/logo-192.png');
    const has512 = await cache.match('/logo-512.png');
    
    if (has192 && has512) {
      console.log('PWA icons are already present in cache.');
      return;
    }

    // Fetch the raw SVG
    const response = await fetch('/logo.svg');
    const svgText = await response.text();
    
    // Function to draw SVG to canvas and get blob
    const createPngBlob = (size: number): Promise<Blob> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        // Set cross-origin if needed, though local logo is safe
        img.crossOrigin = 'anonymous';
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // Apply slight smoothing or sub-rendering enhancements if needed
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, size, size);
            canvas.toBlob((blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Canvas blob conversion failed'));
              }
            }, 'image/png');
          } else {
            reject(new Error('Could not acquire 2D canvas context'));
          }
        };
        img.onerror = (e) => reject(new Error('Failed to load SVG logo image: ' + e));
      });
    };

    // Generate both 192x192 and 512x512 icons dynamically
    const blob192 = await createPngBlob(192);
    const blob512 = await createPngBlob(512);

    // Save directly to the cache so the Service Worker can serve them instantly
    await cache.put(
      new Request('/logo-192.png'),
      new Response(blob192, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=31536000'
        }
      })
    );
    await cache.put(
      new Request('/logo-512.png'),
      new Response(blob512, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=31536000'
        }
      })
    );
    console.log('⚡ PWA high-res compatibility icons generated and cached dynamically!');
  } catch (error) {
    console.warn('Could not auto-generate PWA companion icons:', error);
  }
}

export function registerServiceWorker() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('🚀 Service Worker successfully registered with scope:', reg.scope);
        })
        .catch((err) => {
          console.error('❌ Service Worker registration failure:', err);
        });
    });
  }
}
