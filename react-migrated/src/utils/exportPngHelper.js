import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import { convertUrlToDataUrl } from './imageHelper';

function isMobileOrSafariBrowser() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIOS =
        /iPad|iPhone|iPod/i.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isMobile = isIOS || isAndroid || /Mobile|Mobi/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|Edg|OPR/i.test(ua);
    return isMobile || isSafari;
}

function waitForImageReady(img) {
    return new Promise((resolve) => {
        if (!img) {
            resolve();
            return;
        }
        const done = async () => {
            try {
                if (typeof img.decode === 'function') {
                    await img.decode();
                }
            } catch {
                // ignore decode errors on broken/empty images
            }
            resolve();
        };

        if (img.complete && img.naturalWidth > 0) {
            done();
            return;
        }

        const timer = setTimeout(done, 4000);
        const onFinish = () => {
            clearTimeout(timer);
            img.removeEventListener('load', onFinish);
            img.removeEventListener('error', onFinish);
            done();
        };

        img.addEventListener('load', onFinish, { once: true });
        img.addEventListener('error', onFinish, { once: true });
    });
}

/**
 * Reliably captures a fixed-dimension preview DOM node to a PNG data URL
 * across Desktop, Android Chrome, and iOS Safari — guaranteeing that all
 * <img> elements (logo, footer banners, doctor photos) are fully inlined,
 * decoded, and rendered without SVG foreignObject blank-image bugs.
 */
export async function captureElementToPngDataUrl(
    sourceEl,
    { width, height, pixelRatio = 1, backgroundColor = null }
) {
    if (!sourceEl) {
        throw new Error('Elemen kanvas preview tidak ditemukan.');
    }

    let exportWrapper = null;
    try {
        // Keep wrapper inside viewport bounds at opacity: 1 behind the app (z-index: -9999)
        // so mobile browsers decode/paint all <img> elements AND html2canvas never inherits opacity: 0
        exportWrapper = document.createElement('div');
        exportWrapper.setAttribute('data-export-wrapper', 'true');
        exportWrapper.style.position = 'fixed';
        exportWrapper.style.top = '0';
        exportWrapper.style.left = '0';
        exportWrapper.style.width = `${width}px`;
        exportWrapper.style.height = `${height}px`;
        exportWrapper.style.opacity = '1';
        exportWrapper.style.pointerEvents = 'none';
        exportWrapper.style.zIndex = '-9999';
        exportWrapper.style.overflow = 'hidden';

        const cloned = sourceEl.cloneNode(true);
        cloned.removeAttribute('id');
        cloned.style.transform = 'none';
        cloned.style.width = `${width}px`;
        cloned.style.height = `${height}px`;
        cloned.style.opacity = '1';

        // Strip interactive outlines and editor-only overlay handles
        cloned.querySelectorAll('[data-editable-box]').forEach((node) => {
            node.style.outline = 'none';
            node.style.outlineOffset = '0px';
        });
        cloned.querySelectorAll('[data-export-ignore]').forEach((node) => {
            node.remove();
        });

        exportWrapper.appendChild(cloned);
        document.body.appendChild(exportWrapper);

        // Inline every <img> (logo, footer, doctor photos) into base64 data URLs
        const sourceImgs = Array.from(sourceEl.querySelectorAll('img'));
        const clonedImgs = Array.from(cloned.querySelectorAll('img'));

        await Promise.all(
            clonedImgs.map(async (img, idx) => {
                const origImg = sourceImgs[idx] || null;
                const rawSrc = img.getAttribute('src') || origImg?.currentSrc || origImg?.src;
                img.removeAttribute('loading');
                img.decoding = 'sync';

                if (rawSrc && !rawSrc.startsWith('data:')) {
                    const dataUrl = await convertUrlToDataUrl(rawSrc, origImg);
                    if (dataUrl && dataUrl.startsWith('data:')) {
                        // Remove crossOrigin attribute when using data: URLs so Safari/WebKit doesn't stall
                        img.removeAttribute('crossorigin');
                        img.src = dataUrl;
                    }
                } else if (rawSrc && rawSrc.startsWith('data:')) {
                    img.removeAttribute('crossorigin');
                }

                await waitForImageReady(img);
            })
        );

        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
        }

        // Wait 2 animation frames so mobile layout & image decode fully settle
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        const captureWithHtml2Canvas = async () => {
            const canvas = await html2canvas(cloned, {
                width,
                height,
                windowWidth: width,
                windowHeight: height,
                scrollX: 0,
                scrollY: 0,
                scale: pixelRatio,
                useCORS: true,
                allowTaint: false,
                backgroundColor,
                logging: false,
                imageTimeout: 15000
            });
            return canvas.toDataURL('image/png', 1.0);
        };

        const captureWithToPng = async () => {
            const opts = {
                width,
                height,
                pixelRatio,
                cacheBust: false,
                skipAutoScale: true
            };
            // Warm-up pass ensures WebKit/Chromium caches inlined data: URLs inside SVG foreignObject
            await toPng(cloned, opts);
            return toPng(cloned, opts);
        };

        // On mobile (iOS Safari / Android) & desktop Safari, html2canvas renders <img> directly
        // via Canvas2D drawImage so logo & footer never vanish like SVG foreignObject can.
        if (isMobileOrSafariBrowser()) {
            try {
                return await captureWithHtml2Canvas();
            } catch (h2cErr) {
                console.warn('[exportPngHelper] html2canvas failed on mobile/Safari, falling back to toPng:', h2cErr);
                return await captureWithToPng();
            }
        }

        // On Desktop Chromium/Firefox, use toPng (with warm-up) for native typography, fallback to html2canvas
        try {
            return await captureWithToPng();
        } catch (toPngErr) {
            console.warn('[exportPngHelper] toPng failed, falling back to html2canvas:', toPngErr);
            return await captureWithHtml2Canvas();
        }
    } finally {
        if (exportWrapper && exportWrapper.parentNode) {
            exportWrapper.parentNode.removeChild(exportWrapper);
        }
    }
}
