import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import { SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { useScheduleDoctors, getTodayDayName, SCHEDULE_DAYS } from '../../hooks/useScheduleDoctors';
import { StoryJadwalControls } from './StoryJadwalControls';
import { StoryJadwalCanvas } from './StoryJadwalCanvas';
import { StoryJadwalQuickInspector } from './StoryJadwalQuickInspector';
import {
    splitDoctorsIntoSlides,
    getGridColumns,
    getCanvasDimensions,
    isGeneralOrMcuSpecialty
} from './storyJadwalConfig';
import { ZoomControls } from '../Preview/ZoomControls';
import { convertUrlToDataUrl } from '../../utils/imageHelper';
import { downloadPngFile } from '../../utils/downloadHelper';

export const StoryJadwalPage = () => {
    const { doctors, loading, error, refetch } = useScheduleDoctors();

    const [selectedDay, setSelectedDay] = useState(() => getTodayDayName());
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDoctorIds, setSelectedDoctorIds] = useState([]);
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);
    const [autoExtraSlides, setAutoExtraSlides] = useState(0);
    const [selectedElement, setSelectedElement] = useState(null);
    const [selectedDoctorForEdit, setSelectedDoctorForEdit] = useState(null);
    const [customSpecialties, setCustomSpecialties] = useState({});
    const [customPhotoAdjusts, setCustomPhotoAdjusts] = useState({});
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState('');

    const [config, setConfig] = useState({
        format: 'story', // 'story' (1080x1920) | 'square' (1080x1080)
        tableStyle: 'cards', // 'cards' (Kartu + Foto) | 'compact-list' (Daftar Ringkas 2 kolom seperti referensi)
        slideCount: 1, // 1 | 2 | 3 | 4
        autoSplitOverflow: true, // Auto-add slides when grid touches header/footer
        columnMode: 'auto', // 'auto' | 1 | 2 | 3
        photoStyle: 'circle', // 'circle' | 'rounded' | 'arch'
        headerTitle: 'JADWAL PRAKTEK DOKTER',
        hospitalSubtitle: 'RSU Siloam Ambon',
        dayBadgeText: '',
        dateSubtitle: '',
        headerFontScale: 100, // 60 - 160
        fontScale: 120, // 70 - 150 (Nama Dokter)
        specialtyFontScale: 135, // 70 - 150 (Spesialisasi Dokter)
        timeFontScale: 160, // 70 - 180 (Jam Dokter)
        headerOffsetY: 56, // -120 to 200 px
        tableOffsetY: 98, // -150 to 250 px
        tableScale: 100, // 60 - 120 %
        compactSplitRatio: null, // null = otomatis pintar, atau angka 25..75 (% lebar kolom kiri)
        customMessage: '',
        logoUrl: '',
        theme: 'white-dots'
    });

    // Doctors for the selected day — or ALL doctors with any schedule when format === 'a4'
    const dayDoctors = useMemo(() => {
        const isA4 = config.format === 'a4';
        return doctors
            .filter((doc) =>
                isA4
                    ? SCHEDULE_DAYS.some((d) => Boolean(doc.schedule?.[d]))
                    : Boolean(doc.schedule?.[selectedDay])
            )
            .map((doc) => ({
                ...doc,
                originalSpecialty: doc.specialty,
                specialty:
                    customSpecialties[doc.id] !== undefined
                        ? customSpecialties[doc.id]
                        : doc.specialty,
                photoAdjust: customPhotoAdjusts[doc.id] || null
            }))
            .sort((a, b) => {
                const aGeneral = isGeneralOrMcuSpecialty(a.specialty) ? 1 : 0;
                const bGeneral = isGeneralOrMcuSpecialty(b.specialty) ? 1 : 0;
                if (aGeneral !== bGeneral) return aGeneral - bGeneral;
                const specCmp = (a.specialty || '').localeCompare(b.specialty || '', 'id', { sensitivity: 'base' });
                if (specCmp !== 0) return specCmp;
                return (a.name || '').localeCompare(b.name || '', 'id', { sensitivity: 'base' });
            });
    }, [doctors, selectedDay, config.format, customSpecialties, customPhotoAdjusts]);

    // Auto-select all doctors practicing on the selected day whenever day or loaded data changes
    const dayDoctorIdsKey = useMemo(() => dayDoctors.map((d) => d.id).join('|'), [dayDoctors]);
    useEffect(() => {
        setSelectedDoctorIds(dayDoctors.map((doc) => doc.id));
        setActiveSlideIndex(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayDoctorIdsKey]);

    const handleUpdateDoctorSpecialty = useCallback((doctorId, value) => {
        setCustomSpecialties((prev) => ({
            ...prev,
            [doctorId]: value
        }));
    }, []);

    const handleResetDoctorSpecialty = useCallback((doctorId) => {
        setCustomSpecialties((prev) => {
            const next = { ...prev };
            delete next[doctorId];
            return next;
        });
    }, []);

    const handleUpdateDoctorPhotoAdjust = useCallback((doctorId, patch) => {
        setCustomPhotoAdjusts((prev) => ({
            ...prev,
            [doctorId]: {
                zoom: 100,
                offsetY: 0,
                ...(prev[doctorId] || {}),
                ...patch
            }
        }));
    }, []);

    const handleResetDoctorPhotoAdjust = useCallback((doctorId) => {
        setCustomPhotoAdjusts((prev) => {
            const next = { ...prev };
            delete next[doctorId];
            return next;
        });
    }, []);

    // Filtered doctors for search box
    const filteredDoctors = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return dayDoctors;
        return dayDoctors.filter(
            (doc) =>
                doc.name.toLowerCase().includes(q) ||
                doc.specialty.toLowerCase().includes(q)
        );
    }, [dayDoctors, searchQuery]);

    // Selected doctor objects
    const selectedDoctors = useMemo(() => {
        const idSet = new Set(selectedDoctorIds);
        return dayDoctors.filter((doc) => idSet.has(doc.id));
    }, [dayDoctors, selectedDoctorIds]);

    const isCompactList = config.tableStyle === 'compact-list';

    // Separate specialist doctors (split across slides) from Dokter Umum & MCU (pinned at bottom of last slide in 'cards' mode)
    // In 'compact-list' mode, all doctors (including Dokter Umum & MCU) flow cleanly together inside the 2-column list
    const selectedSpecialistDoctors = useMemo(() => {
        if (isCompactList) return selectedDoctors;
        return selectedDoctors.filter((doc) => !isGeneralOrMcuSpecialty(doc.specialty));
    }, [selectedDoctors, isCompactList]);

    const selectedGeneralMcuDoctors = useMemo(() => {
        if (isCompactList) return [];
        return selectedDoctors.filter((doc) => isGeneralOrMcuSpecialty(doc.specialty));
    }, [selectedDoctors, isCompactList]);

    // Reset auto-added slides whenever layout parameters change so it recalculates the optimal minimum
    useEffect(() => {
        setAutoExtraSlides(0);
    }, [
        selectedDoctors.length,
        selectedDay,
        config.format,
        config.tableStyle,
        config.slideCount,
        config.autoSplitOverflow,
        config.columnMode,
        config.fontScale,
        config.specialtyFontScale,
        config.timeFontScale,
        config.headerFontScale,
        config.headerOffsetY,
        config.tableOffsetY,
        config.tableScale,
        config.photoStyle,
        config.hospitalSubtitle,
        config.dateSubtitle,
        config.customMessage
    ]);

    const maxAllowedSlides = Math.min(12, Math.max(1, selectedSpecialistDoctors.length || 1));
    const effectiveSlideCount =
        config.autoSplitOverflow && !isCompactList
            ? Math.min(maxAllowedSlides, Math.max(1, config.slideCount + autoExtraSlides))
            : config.slideCount;

    // Split specialist doctors evenly into slides (Dokter Umum & MCU stay pinned at bottom of every slide)
    const slides = useMemo(() => {
        if (selectedSpecialistDoctors.length === 0) {
            return selectedGeneralMcuDoctors.length > 0 ? [[]] : [[]];
        }
        return splitDoctorsIntoSlides(selectedSpecialistDoctors, effectiveSlideCount);
    }, [selectedSpecialistDoctors, selectedGeneralMcuDoctors.length, effectiveSlideCount]);

    const handleOverflowDetected = useCallback(() => {
        if (!config.autoSplitOverflow) return;
        setAutoExtraSlides((prev) => {
            const nextTotal = config.slideCount + prev + 1;
            if (nextTotal > maxAllowedSlides) return prev;
            return prev + 1;
        });
    }, [config.autoSplitOverflow, config.slideCount, maxAllowedSlides]);

    // Clamp activeSlideIndex if total slides shrinks
    useEffect(() => {
        if (activeSlideIndex >= slides.length) {
            setActiveSlideIndex(Math.max(0, slides.length - 1));
        }
    }, [slides.length, activeSlideIndex]);

    const currentSlideDoctors = slides[activeSlideIndex] || [];
    const totalSlides = slides.length;
    const isLastSlide = activeSlideIndex === totalSlides - 1;
    const currentSlidePinnedBottomDoctors = isLastSlide ? selectedGeneralMcuDoctors : [];
    const currentSlideCols =
        config.columnMode === 'auto'
            ? getGridColumns(currentSlideDoctors.length, config.format)
            : Number(config.columnMode);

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
        setConfig((prev) => {
            const next = { ...prev, ...patch };
            // When switching to A4 (All Schedules), apply balanced A4 defaults automatically
            if (patch.format === 'a4' && prev.format !== 'a4') {
                next.headerOffsetY = 0;
                next.tableOffsetY = 0;
                next.fontScale = 100;
                next.specialtyFontScale = 100;
                next.timeFontScale = 100;
            } else if (patch.format && patch.format !== 'a4' && prev.format === 'a4') {
                next.headerOffsetY = 56;
                next.tableOffsetY = 98;
                next.fontScale = 120;
                next.specialtyFontScale = 135;
                next.timeFontScale = 160;
            }
            return next;
        });
        if (patch.slideCount !== undefined || patch.format !== undefined) {
            setActiveSlideIndex(0);
        }
    };

    // Pan & Zoom preview workspace
    const containerRef = useRef(null);
    const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.35 });
    const [isPanning, setIsPanning] = useState(false);
    const lastMouse = useRef({ x: 0, y: 0 });
    const didDragRef = useRef(false);

    const fitToScreen = useCallback(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const { width: targetWidth, height: targetHeight } = getCanvasDimensions(config.format);

        const cWidth = rect.width || window.innerWidth;
        const cHeight = rect.height || window.innerHeight - 64;
        const padding = 24;

        const scaleX = (cWidth - padding * 2) / targetWidth;
        const scaleY = (cHeight - padding * 2) / targetHeight;
        const newScale = Math.max(0.1, Math.min(scaleX, scaleY) * 0.95);

        const x = (cWidth - targetWidth * newScale) / 2;
        const y = (cHeight - targetHeight * newScale) / 2;

        setTransform({ x, y, scale: newScale });
    }, [config.format]);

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
        didDragRef.current = false;
        lastMouse.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e) => {
        if (!isPanning) return;
        const dx = e.clientX - lastMouse.current.x;
        const dy = e.clientY - lastMouse.current.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            didDragRef.current = true;
        }
        lastMouse.current = { x: e.clientX, y: e.clientY };
        setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    };

    const handleMouseUp = () => setIsPanning(false);

    const handleCanvasElementSelect = useCallback((elKey, doctorId = null) => {
        if (didDragRef.current) return;
        if (elKey === 'table' && doctorId) {
            setSelectedElement('table');
            setSelectedDoctorForEdit(doctorId);
            return;
        }
        setSelectedDoctorForEdit(null);
        setSelectedElement((prev) => (prev === elKey ? null : elKey));
    }, []);

    const activeEditDoctor = useMemo(() => {
        if (!selectedDoctorForEdit) return null;
        return dayDoctors.find((d) => d.id === selectedDoctorForEdit) || null;
    }, [dayDoctors, selectedDoctorForEdit]);

    // Helper to capture currently rendered #story-preview at full 1080px resolution
    const captureCurrentSlidePng = async (slideIdx) => {
        const sourceEl = document.getElementById('story-preview');
        if (!sourceEl) throw new Error('Kanvas preview tidak ditemukan.');

        let exportWrapper = null;
        try {
            const { width: targetWidth, height: targetHeight } = getCanvasDimensions(config.format);

            exportWrapper = document.createElement('div');
            exportWrapper.style.position = 'fixed';
            exportWrapper.style.left = '-10000px';
            exportWrapper.style.top = '0';
            exportWrapper.style.width = `${targetWidth}px`;
            exportWrapper.style.height = `${targetHeight}px`;
            exportWrapper.style.zIndex = '-1';
            exportWrapper.style.pointerEvents = 'none';

            const cloned = sourceEl.cloneNode(true);
            cloned.removeAttribute('id');
            cloned.style.transform = 'none';
            cloned.style.width = `${targetWidth}px`;
            cloned.style.height = `${targetHeight}px`;

            // Remove interactive selection outline & editor-only handles from exported PNG
            cloned.querySelectorAll('[data-editable-box]').forEach((node) => {
                node.style.outline = 'none';
                node.style.outlineOffset = '0px';
            });
            cloned.querySelectorAll('[data-export-ignore]').forEach((node) => {
                node.remove();
            });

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
                        // ignore decode errors on broken/hidden images
                    }
                })
            );

            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }

            let dataUrl = null;
            try {
                // Primary: html-to-image uses native browser rendering (exact text/pill alignment)
                dataUrl = await toPng(cloned, {
                    width: targetWidth,
                    height: targetHeight,
                    pixelRatio: 1,
                    cacheBust: false,
                    skipAutoScale: true
                });
            } catch (toPngErr) {
                console.warn('[StoryJadwalPage] html-to-image failed, falling back to html2canvas:', toPngErr);
                const canvas = await html2canvas(cloned, {
                    width: targetWidth,
                    height: targetHeight,
                    scale: 1,
                    useCORS: true,
                    allowTaint: false,
                    backgroundColor: null,
                    logging: false
                });
                dataUrl = canvas.toDataURL('image/png', 1.0);
            }

            const slideSuffix =
                totalSlides > 1
                    ? `-${config.format === 'a4' ? 'hal' : 'slide'}-${slideIdx + 1}`
                    : '';
            const filename =
                config.format === 'a4'
                    ? `jadwal-dokter-semua-hari${slideSuffix}-a4.png`
                    : `story-jadwal-${selectedDay.toLowerCase()}${slideSuffix}-${config.format}.png`;
            await downloadPngFile(dataUrl, filename);
        } finally {
            if (exportWrapper && exportWrapper.parentNode) {
                exportWrapper.parentNode.removeChild(exportWrapper);
            }
        }
    };

    const handleExportPng = async () => {
        if (selectedDoctors.length === 0) return;
        setExporting(true);
        setExportProgress(`Mengekspor Slide ${activeSlideIndex + 1}...`);
        try {
            await captureCurrentSlidePng(activeSlideIndex);
        } catch (err) {
            console.error('[StoryJadwalPage] Export PNG error:', err);
            alert('Gagal mengekspor PNG. Pastikan koneksi gambar stabil lalu coba lagi.');
        } finally {
            setExporting(false);
            setExportProgress('');
        }
    };

    const handleExportAllSlides = async () => {
        if (selectedDoctors.length === 0 || totalSlides <= 1) return;
        const originalIndex = activeSlideIndex;
        setExporting(true);
        try {
            for (let i = 0; i < totalSlides; i++) {
                setExportProgress(`Mengekspor Slide ${i + 1}/${totalSlides}...`);
                setActiveSlideIndex(i);
                // Wait for React to render the new slide into #story-preview
                await new Promise((resolve) => setTimeout(resolve, 250));
                await captureCurrentSlidePng(i);
                await new Promise((resolve) => setTimeout(resolve, 200));
            }
        } catch (err) {
            console.error('[StoryJadwalPage] Export All Slides error:', err);
            alert('Gagal mengekspor semua slide. Silakan coba lagi.');
        } finally {
            setActiveSlideIndex(originalIndex);
            setExporting(false);
            setExportProgress('');
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-[#dfe3e7] overflow-hidden">
            <div className="flex flex-1 overflow-hidden relative">
                {/* Left Control Panel */}
                <StoryJadwalControls
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    selectedDay={selectedDay}
                    onSelectDay={setSelectedDay}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    dayDoctors={dayDoctors}
                    filteredDoctors={filteredDoctors}
                    selectedDoctorIds={selectedDoctorIds}
                    onToggleDoctor={handleToggleDoctor}
                    onSelectAll={handleSelectAll}
                    onClearAll={handleClearAll}
                    config={config}
                    onUpdateConfig={handleUpdateConfig}
                    slides={slides}
                    activeSlideIndex={activeSlideIndex}
                    onSelectSlide={setActiveSlideIndex}
                    autoAddedSlides={autoExtraSlides}
                    customSpecialties={customSpecialties}
                    onUpdateDoctorSpecialty={handleUpdateDoctorSpecialty}
                    onResetDoctorSpecialty={handleResetDoctorSpecialty}
                    loading={loading}
                    error={error}
                    onRefetch={refetch}
                    exporting={exporting}
                    exportProgress={exportProgress}
                    onExportPng={handleExportPng}
                    onExportAllSlides={handleExportAllSlides}
                />

                {/* Right Preview Workspace */}
                <main className="flex-1 relative overflow-hidden bg-slate-200 select-none">
                    {/* Floating Slide Switcher Bar when > 1 slide */}
                    {totalSlides > 1 && (
                        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-white/95 backdrop-blur px-3 py-1.5 rounded-full shadow-md border border-slate-200">
                            <button
                                type="button"
                                onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                                disabled={activeSlideIndex === 0}
                                className="p-1 rounded-full hover:bg-slate-100 text-slate-700 disabled:opacity-30"
                                aria-label="Slide sebelumnya"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                                Slide {activeSlideIndex + 1} / {totalSlides}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                                ({currentSlideDoctors.length} dokter · {currentSlideCols} kolom)
                            </span>
                            <button
                                type="button"
                                onClick={() => setActiveSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1))}
                                disabled={activeSlideIndex === totalSlides - 1}
                                className="p-1 rounded-full hover:bg-slate-100 text-slate-700 disabled:opacity-30"
                                aria-label="Slide berikutnya"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {/* Floating Quick Inspector when an element on the canvas is clicked */}
                    <StoryJadwalQuickInspector
                        selectedElement={selectedElement}
                        onClose={() => {
                            setSelectedElement(null);
                            setSelectedDoctorForEdit(null);
                        }}
                        config={config}
                        onUpdateConfig={handleUpdateConfig}
                        activeDoctor={activeEditDoctor}
                        hasCustomSpecialty={Boolean(activeEditDoctor && customSpecialties[activeEditDoctor.id] !== undefined)}
                        onUpdateDoctorSpecialty={handleUpdateDoctorSpecialty}
                        onResetDoctorSpecialty={handleResetDoctorSpecialty}
                        onUpdateDoctorPhotoAdjust={handleUpdateDoctorPhotoAdjust}
                        onResetDoctorPhotoAdjust={handleResetDoctorPhotoAdjust}
                    />

                    {/* Subtle hint when nothing is selected */}
                    {!selectedElement && (
                        <div className="hidden sm:flex items-center gap-1.5 absolute bottom-4 left-4 z-20 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur text-[11px] font-medium text-slate-600 shadow-sm border border-slate-200 pointer-events-none">
                            <span>Tip: Klik Header, Tabel Dokter, Logo, atau Pesan pada kanvas untuk edit cepat</span>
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
                        onClick={() => {
                            if (!didDragRef.current) setSelectedElement(null);
                        }}
                    >
                        <div
                            style={{
                                transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                                transformOrigin: 'top left',
                                position: 'absolute',
                                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)'
                            }}
                        >
                            <StoryJadwalCanvas
                                doctors={currentSlideDoctors}
                                pinnedBottomDoctors={currentSlidePinnedBottomDoctors}
                                selectedDay={selectedDay}
                                config={config}
                                canAutoAddSlide={
                                    !isCompactList &&
                                    Boolean(config.autoSplitOverflow) &&
                                    effectiveSlideCount < maxAllowedSlides &&
                                    currentSlideDoctors.length > 1
                                }
                                onOverflowDetected={handleOverflowDetected}
                                selectedElement={selectedElement}
                                onSelectElement={handleCanvasElementSelect}
                                onCompactSplitChange={(ratio) =>
                                    handleUpdateConfig({ compactSplitRatio: ratio })
                                }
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

                    {/* Mobile Floating Controls Toggle */}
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
