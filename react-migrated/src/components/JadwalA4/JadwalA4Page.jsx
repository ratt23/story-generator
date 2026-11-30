import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import { SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { useScheduleDoctors, SCHEDULE_DAYS } from '../../hooks/useScheduleDoctors';
import { splitDoctorsIntoSlides, isGeneralOrMcuSpecialty } from '../StoryJadwal/storyJadwalConfig';
import { A4_DIMENSIONS } from './jadwalA4Config';
import { JadwalA4Canvas } from './JadwalA4Canvas';
import { JadwalA4Controls } from './JadwalA4Controls';
import { ZoomControls } from '../Preview/ZoomControls';
import { convertUrlToDataUrl } from '../../utils/imageHelper';
import { downloadPngFile } from '../../utils/downloadHelper';

export const JadwalA4Page = () => {
    const { doctors, loading, error, refetch } = useScheduleDoctors();

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDoctorIds, setSelectedDoctorIds] = useState([]);
    const [activePageIndex, setActivePageIndex] = useState(0);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState('');

    const [config, setConfig] = useState({
        orientation: 'portrait', // 'portrait' (1240x1754) | 'landscape' (1754x1240)
        layoutMode: '2-col', // '2-col' (2 kolom berdampingan) | '1-col' (1 tabel matriks penuh)
        pageCount: 1, // 1 | 2 | 3
        includeSunday: false,
        showPhotos: true,
        headerTitle: 'JADWAL PRAKTEK DOKTER',
        hospitalSubtitle: '',
        periodSubtitle: '',
        customNote: '',
        logoUrl: '',
        fontScale: 100,
        theme: 'siloam-dots'
    });

    // All doctors that have at least one schedule across Senin-Minggu, sorted by specialty then name (Dokter Umum/MCU at bottom)
    const allScheduledDoctors = useMemo(() => {
        return doctors
            .filter((doc) => SCHEDULE_DAYS.some((d) => Boolean(doc.schedule?.[d])))
            .sort((a, b) => {
                const aGeneral = isGeneralOrMcuSpecialty(a.specialty) ? 1 : 0;
                const bGeneral = isGeneralOrMcuSpecialty(b.specialty) ? 1 : 0;
                if (aGeneral !== bGeneral) return aGeneral - bGeneral;
                const specCmp = (a.specialty || '').localeCompare(b.specialty || '', 'id', { sensitivity: 'base' });
                if (specCmp !== 0) return specCmp;
                return (a.name || '').localeCompare(b.name || '', 'id', { sensitivity: 'base' });
            });
    }, [doctors]);

    const allDoctorIdsKey = useMemo(() => allScheduledDoctors.map((d) => d.id).join('|'), [allScheduledDoctors]);
    useEffect(() => {
        setSelectedDoctorIds(allScheduledDoctors.map((d) => d.id));
        setActivePageIndex(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allDoctorIdsKey]);

    const filteredDoctors = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return allScheduledDoctors;
        return allScheduledDoctors.filter(
            (doc) =>
                doc.name.toLowerCase().includes(q) ||
                doc.specialty.toLowerCase().includes(q)
        );
    }, [allScheduledDoctors, searchQuery]);

    const selectedDoctors = useMemo(() => {
        const idSet = new Set(selectedDoctorIds);
        return allScheduledDoctors.filter((doc) => idSet.has(doc.id));
    }, [allScheduledDoctors, selectedDoctorIds]);

    const pages = useMemo(() => {
        return splitDoctorsIntoSlides(selectedDoctors, config.pageCount);
    }, [selectedDoctors, config.pageCount]);

    useEffect(() => {
        if (activePageIndex >= pages.length) {
            setActivePageIndex(Math.max(0, pages.length - 1));
        }
    }, [pages.length, activePageIndex]);

    const currentPageDoctors = pages[activePageIndex] || [];
    const totalPages = pages.length;

    const handleToggleDoctor = (id) => {
        setSelectedDoctorIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleSelectAll = () => {
        const idsToAdd = filteredDoctors.map((d) => d.id);
        setSelectedDoctorIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
    };

    const handleClearAll = () => {
        if (searchQuery.trim()) {
            const visibleIds = new Set(filteredDoctors.map((d) => d.id));
            setSelectedDoctorIds((prev) => prev.filter((id) => !visibleIds.has(id)));
        } else {
            setSelectedDoctorIds([]);
        }
    };

    const handleUpdateConfig = (patch) => {
        setConfig((prev) => ({ ...prev, ...patch }));
        if (patch.pageCount !== undefined) {
            setActivePageIndex(0);
        }
    };

    // Pan & Zoom workspace
    const containerRef = useRef(null);
    const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.4 });
    const [isPanning, setIsPanning] = useState(false);
    const lastMouse = useRef({ x: 0, y: 0 });

    const fitToScreen = useCallback(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const dims = A4_DIMENSIONS[config.orientation] || A4_DIMENSIONS.portrait;

        const cWidth = rect.width || window.innerWidth;
        const cHeight = rect.height || window.innerHeight - 64;
        const padding = 24;

        const scaleX = (cWidth - padding * 2) / dims.width;
        const scaleY = (cHeight - padding * 2) / dims.height;
        const newScale = Math.max(0.1, Math.min(scaleX, scaleY) * 0.95);

        const x = (cWidth - dims.width * newScale) / 2;
        const y = (cHeight - dims.height * newScale) / 2;

        setTransform({ x, y, scale: newScale });
    }, [config.orientation]);

    useEffect(() => {
        const handleResize = () => requestAnimationFrame(fitToScreen);
        window.addEventListener('resize', handleResize);

        let resizeObserver;
        if (containerRef.current) {
            resizeObserver = new ResizeObserver(handleResize);
            resizeObserver.observe(containerRef.current);
        }

        const timer = setTimeout(fitToScreen, 80);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', handleResize);
            if (resizeObserver) resizeObserver.disconnect();
        };
    }, [fitToScreen]);

    const zoomPoint = (factor, centerX, centerY) => {
        setTransform((prev) => {
            const newScale = Math.min(3, Math.max(0.1, prev.scale * factor));
            const xs = (centerX - prev.x) / prev.scale;
            const ys = (centerY - prev.y) / prev.scale;
            return {
                x: centerX - xs * newScale,
                y: centerY - ys * newScale,
                scale: newScale
            };
        });
    };

    const handleWheel = (e) => {
        e.preventDefault();
        if (!containerRef.current) return;
        const factor = e.deltaY > 0 ? 0.9 : 1.1;
        const rect = containerRef.current.getBoundingClientRect();
        zoomPoint(factor, e.clientX - rect.left, e.clientY - rect.top);
    };

    const handleMouseDown = (e) => {
        setIsPanning(true);
        lastMouse.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e) => {
        if (!isPanning) return;
        const dx = e.clientX - lastMouse.current.x;
        const dy = e.clientY - lastMouse.current.y;
        lastMouse.current = { x: e.clientX, y: e.clientY };
        setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    };

    const handleMouseUp = () => setIsPanning(false);

    // High-resolution 300 DPI PNG export (pixelRatio: 2 -> 2480x3508 px Portrait / 3508x2480 px Landscape)
    const captureCurrentPageDataUrl = async () => {
        const sourceEl = document.getElementById('jadwal-a4-preview');
        if (!sourceEl) throw new Error('Kanvas A4 tidak ditemukan.');

        const dims = A4_DIMENSIONS[config.orientation] || A4_DIMENSIONS.portrait;
        let exportWrapper = null;

        try {
            exportWrapper = document.createElement('div');
            exportWrapper.style.position = 'fixed';
            exportWrapper.style.left = '-10000px';
            exportWrapper.style.top = '0';
            exportWrapper.style.width = `${dims.width}px`;
            exportWrapper.style.height = `${dims.height}px`;
            exportWrapper.style.zIndex = '-1';
            exportWrapper.style.pointerEvents = 'none';

            const cloned = sourceEl.cloneNode(true);
            cloned.removeAttribute('id');
            cloned.style.transform = 'none';
            cloned.style.width = `${dims.width}px`;
            cloned.style.height = `${dims.height}px`;

            exportWrapper.appendChild(cloned);
            document.body.appendChild(exportWrapper);

            const imgs = Array.from(cloned.querySelectorAll('img'));
            await Promise.all(
                imgs.map(async (img) => {
                    const src = img.getAttribute('src');
                    if (src && !src.startsWith('data:')) {
                        const dataUrl = await convertUrlToDataUrl(src);
                        if (dataUrl && dataUrl.startsWith('data:')) {
                            img.src = dataUrl;
                        }
                    }
                    try {
                        if (img.decode) await img.decode();
                    } catch {
                        // ignore decode errors
                    }
                })
            );

            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }

            try {
                return await toPng(cloned, {
                    width: dims.width,
                    height: dims.height,
                    pixelRatio: 2,
                    cacheBust: false,
                    skipAutoScale: true
                });
            } catch (err) {
                console.warn('[JadwalA4Page] html-to-image failed, fallback to html2canvas:', err);
                const canvas = await html2canvas(cloned, {
                    width: dims.width,
                    height: dims.height,
                    scale: 2,
                    useCORS: true,
                    allowTaint: false,
                    backgroundColor: '#ffffff',
                    logging: false
                });
                return canvas.toDataURL('image/png', 1.0);
            }
        } finally {
            if (exportWrapper && exportWrapper.parentNode) {
                exportWrapper.parentNode.removeChild(exportWrapper);
            }
        }
    };

    const handleExportPng = async () => {
        if (selectedDoctors.length === 0) return;
        setExporting(true);
        setExportProgress(`Mengekspor Hal ${activePageIndex + 1} (300 DPI)...`);
        try {
            const dataUrl = await captureCurrentPageDataUrl();
            const pageSuffix = totalPages > 1 ? `-hal-${activePageIndex + 1}` : '';
            const filename = `jadwal-dokter-a4-${config.orientation}${pageSuffix}.png`;
            await downloadPngFile(dataUrl, filename);
        } catch (err) {
            console.error('[JadwalA4Page] Export error:', err);
            alert('Gagal mengekspor PNG A4. Silakan coba lagi.');
        } finally {
            setExporting(false);
            setExportProgress('');
        }
    };

    const handleExportAllPng = async () => {
        if (selectedDoctors.length === 0 || totalPages <= 1) return;
        const originalIdx = activePageIndex;
        setExporting(true);
        try {
            for (let i = 0; i < totalPages; i++) {
                setExportProgress(`Mengekspor Hal ${i + 1}/${totalPages}...`);
                setActivePageIndex(i);
                await new Promise((r) => setTimeout(r, 260));
                const dataUrl = await captureCurrentPageDataUrl();
                await downloadPngFile(dataUrl, `jadwal-dokter-a4-${config.orientation}-hal-${i + 1}.png`);
                await new Promise((r) => setTimeout(r, 200));
            }
        } catch (err) {
            console.error('[JadwalA4Page] Export all error:', err);
            alert('Gagal mengekspor semua halaman A4.');
        } finally {
            setActivePageIndex(originalIdx);
            setExporting(false);
            setExportProgress('');
        }
    };

    // Print / Save as PDF A4 directly in browser
    const handlePrintPdf = async () => {
        if (selectedDoctors.length === 0) return;
        const originalIdx = activePageIndex;
        setExporting(true);
        setExportProgress('Menyiapkan cetak PDF A4...');
        try {
            const imageUrls = [];
            for (let i = 0; i < totalPages; i++) {
                if (totalPages > 1) {
                    setActivePageIndex(i);
                    await new Promise((r) => setTimeout(r, 260));
                }
                const dataUrl = await captureCurrentPageDataUrl();
                imageUrls.push(dataUrl);
            }

            const printWin = window.open('', '_blank', 'width=900,height=1100');
            if (!printWin) {
                alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak PDF A4.');
                return;
            }
            const pageOrientation = config.orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait';
            printWin.document.write(`<!doctype html>
<html>
<head>
<title>Jadwal Praktek Dokter - A4</title>
<style>
  @page { size: ${pageOrientation}; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .page { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  img { width: 100%; height: 100%; object-fit: contain; display: block; }
</style>
</head>
<body>
${imageUrls.map((url) => `<div class="page"><img src="${url}" /></div>`).join('')}
<script>window.onload = () => { setTimeout(() => { window.print(); }, 250); };</script>
</body>
</html>`);
            printWin.document.close();
        } catch (err) {
            console.error('[JadwalA4Page] Print PDF error:', err);
            alert('Gagal menyiapkan PDF A4.');
        } finally {
            setActivePageIndex(originalIdx);
            setExporting(false);
            setExportProgress('');
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-[#dfe3e7] overflow-hidden">
            <div className="flex flex-1 overflow-hidden relative">
                <JadwalA4Controls
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    allDoctors={allScheduledDoctors}
                    filteredDoctors={filteredDoctors}
                    selectedDoctorIds={selectedDoctorIds}
                    onToggleDoctor={handleToggleDoctor}
                    onSelectAll={handleSelectAll}
                    onClearAll={handleClearAll}
                    config={config}
                    onUpdateConfig={handleUpdateConfig}
                    pages={pages}
                    activePageIndex={activePageIndex}
                    onSelectPage={setActivePageIndex}
                    loading={loading}
                    error={error}
                    onRefetch={refetch}
                    exporting={exporting}
                    exportProgress={exportProgress}
                    onExportPng={handleExportPng}
                    onExportAllPng={handleExportAllPng}
                    onPrintPdf={handlePrintPdf}
                />

                <main className="flex-1 relative overflow-hidden bg-slate-200 select-none">
                    {totalPages > 1 && (
                        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-white/95 backdrop-blur px-3 py-1.5 rounded-full shadow-md border border-slate-200">
                            <button
                                type="button"
                                onClick={() => setActivePageIndex((prev) => Math.max(0, prev - 1))}
                                disabled={activePageIndex === 0}
                                className="p-1 rounded-full hover:bg-slate-100 text-slate-700 disabled:opacity-30"
                                aria-label="Halaman sebelumnya"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                                Halaman {activePageIndex + 1} / {totalPages}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                                ({currentPageDoctors.length} dokter)
                            </span>
                            <button
                                type="button"
                                onClick={() => setActivePageIndex((prev) => Math.min(totalPages - 1, prev + 1))}
                                disabled={activePageIndex === totalPages - 1}
                                className="p-1 rounded-full hover:bg-slate-100 text-slate-700 disabled:opacity-30"
                                aria-label="Halaman berikutnya"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    <div
                        ref={containerRef}
                        className={`w-full h-full ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
                        onWheel={handleWheel}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                    >
                        <div
                            style={{
                                transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                                transformOrigin: 'top left',
                                position: 'absolute',
                                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)'
                            }}
                        >
                            <JadwalA4Canvas
                                doctors={currentPageDoctors}
                                config={config}
                                pageIndex={activePageIndex}
                                totalPages={totalPages}
                            />
                        </div>
                    </div>

                    <ZoomControls
                        onZoomIn={() => {
                            if (!containerRef.current) return;
                            const rect = containerRef.current.getBoundingClientRect();
                            zoomPoint(1.2, rect.width / 2, rect.height / 2);
                        }}
                        onZoomOut={() => {
                            if (!containerRef.current) return;
                            const rect = containerRef.current.getBoundingClientRect();
                            zoomPoint(0.8, rect.width / 2, rect.height / 2);
                        }}
                        onFit={fitToScreen}
                    />

                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(true)}
                        className="absolute bottom-4 right-4 md:hidden z-30 p-3 bg-[#1e3a8a] text-white rounded-full shadow-lg"
                        aria-label="Buka Pengaturan"
                    >
                        <SlidersHorizontal className="w-5 h-5" />
                    </button>
                </main>
            </div>
        </div>
    );
};
