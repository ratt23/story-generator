import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { SlidersHorizontal, Type, X } from 'lucide-react';
import { useScheduleDoctors } from '../../hooks/useScheduleDoctors';
import { ZoomControls } from '../Preview/ZoomControls';
import { captureElementToPngDataUrl } from '../../utils/exportPngHelper';
import { downloadPngFile } from '../../utils/downloadHelper';
import { StoryUpdateControls } from './StoryUpdateControls';
import { StoryUpdateCanvas } from './StoryUpdateCanvas';
import {
    STORY_UPDATE_FORMATS,
    annotateDoctorUpdates,
    loadScheduleSnapshot,
    saveScheduleSnapshot
} from './storyUpdateUtils';

export const StoryUpdatePage = () => {
    const { doctors, loading, error, refetch } = useScheduleDoctors();

    const [snapshot, setSnapshot] = useState(() => loadScheduleSnapshot());
    const [recentDays, setRecentDays] = useState(7);
    const [filterMode, setFilterMode] = useState('all'); // 'all' | 'new'
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDoctorIds, setSelectedDoctorIds] = useState([]);
    const [doctorNotes, setDoctorNotes] = useState({});
    const [selectedElement, setSelectedElement] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [exporting, setExporting] = useState(false);
    const didInitSelectionRef = useRef(false);

    const [config, setConfig] = useState({
        format: 'story', // 'story' | 'portrait' | 'square'
        columnMode: 'auto', // 'auto' | 1 | 2
        photoStyle: 'circle', // 'circle' | 'rounded' | 'arch'
        badgeText: 'UPDATE JADWAL',
        headerTitle: 'PEMBARUAN JADWAL DOKTER',
        hospitalSubtitle: 'RSU Siloam Ambon',
        effectiveDate: '',
        announcementTitle: 'INFORMASI PENTING',
        announcementText: '',
        footerNote: 'Informasi & Reservasi: Aplikasi MySiloam / Call Center 1-500-181',
        showNewBadge: true,
        showPhoto: true,
        headerFontScale: 100,
        headerOffsetX: 0,
        headerOffsetY: 0,
        announcementFontScale: 100,
        announcementOffsetX: 0,
        announcementOffsetY: 0,
        contentOffsetY: 0,
        fontScale: 100,
        tableScale: 100,
        footerFontScale: 100,
        logoUrl: '',
        theme: 'white-dots'
    });

    // Save initial baseline snapshot once when first visiting if none exists yet
    useEffect(() => {
        if (!loading && doctors.length > 0 && !snapshot) {
            saveScheduleSnapshot(doctors);
            setSnapshot(loadScheduleSnapshot());
        }
    }, [loading, doctors, snapshot]);

    // Annotate doctors with `isNew` (updated within `recentDays` OR changed vs saved snapshot)
    const annotatedDoctors = useMemo(
        () => annotateDoctorUpdates(doctors, recentDays, snapshot),
        [doctors, recentDays, snapshot]
    );

    const newDoctors = useMemo(
        () => annotatedDoctors.filter((d) => d.isNew),
        [annotatedDoctors]
    );

    // Auto-select newly updated doctors on initial load (up to 6 so preview is immediately useful!)
    useEffect(() => {
        if (didInitSelectionRef.current || annotatedDoctors.length === 0) return;
        didInitSelectionRef.current = true;
        if (newDoctors.length > 0) {
            setSelectedDoctorIds(newDoctors.slice(0, 6).map((d) => d.id));
        } else {
            setSelectedDoctorIds(annotatedDoctors.slice(0, 3).map((d) => d.id));
        }
    }, [annotatedDoctors, newDoctors]);

    const specialties = useMemo(() => {
        const set = new Set();
        annotatedDoctors.forEach((d) => {
            if (d.specialty) set.add(d.specialty);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
    }, [annotatedDoctors]);

    const filteredDoctors = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return annotatedDoctors.filter((doc) => {
            if (filterMode === 'new' && !doc.isNew) return false;
            if (selectedSpecialty && doc.specialty !== selectedSpecialty) return false;
            if (q) {
                const matchName = (doc.name || '').toLowerCase().includes(q);
                const matchSpec = (doc.specialty || '').toLowerCase().includes(q);
                if (!matchName && !matchSpec) return false;
            }
            return true;
        });
    }, [annotatedDoctors, filterMode, selectedSpecialty, searchQuery]);

    // Preserve exact check order: first-checked doctor appears first at the top
    const selectedDoctors = useMemo(() => {
        const byId = new Map(annotatedDoctors.map((doc) => [doc.id, doc]));
        return selectedDoctorIds.map((id) => byId.get(id)).filter(Boolean);
    }, [annotatedDoctors, selectedDoctorIds]);

    const handleToggleDoctor = (id) => {
        setSelectedDoctorIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleSelectAllVisible = () => {
        const idsToAdd = filteredDoctors.map((d) => d.id);
        setSelectedDoctorIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
    };

    const handleSelectAllNew = () => {
        const idsToAdd = newDoctors.map((d) => d.id);
        setSelectedDoctorIds(idsToAdd);
    };

    const handleClearAll = () => {
        setSelectedDoctorIds([]);
    };

    const handleMoveDoctorOrder = (docId, direction) => {
        setSelectedDoctorIds((prev) => {
            const idx = prev.indexOf(docId);
            if (idx === -1) return prev;
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (targetIdx < 0 || targetIdx >= prev.length) return prev;
            const next = [...prev];
            [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
            return next;
        });
    };

    const handleReorderDoctor = (fromId, toId) => {
        if (!fromId || !toId || fromId === toId) return;
        setSelectedDoctorIds((prev) => {
            const fromIdx = prev.indexOf(fromId);
            const toIdx = prev.indexOf(toId);
            if (fromIdx === -1 || toIdx === -1) return prev;
            const next = [...prev];
            const [moved] = next.splice(fromIdx, 1);
            next.splice(toIdx, 0, moved);
            return next;
        });
    };

    const handleUpdateDoctorNote = (docId, value) => {
        setDoctorNotes((prev) => ({ ...prev, [docId]: value }));
    };

    const handleUpdateConfig = (patch) => {
        setConfig((prev) => ({ ...prev, ...patch }));
    };

    const handleSaveBaseline = () => {
        saveScheduleSnapshot(doctors);
        setSnapshot(loadScheduleSnapshot());
    };

    // Pan & Zoom preview workspace
    const containerRef = useRef(null);
    const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.35 });
    const [isPanning, setIsPanning] = useState(false);
    const lastMouse = useRef({ x: 0, y: 0 });

    const fitToScreen = useCallback(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const dims = STORY_UPDATE_FORMATS[config.format] || STORY_UPDATE_FORMATS.story;

        const cWidth = rect.width || window.innerWidth;
        const cHeight = rect.height || window.innerHeight - 64;
        const padding = 24;

        const scaleX = (cWidth - padding * 2) / dims.width;
        const scaleY = (cHeight - padding * 2) / dims.height;
        const newScale = Math.max(0.1, Math.min(scaleX, scaleY) * 0.95);

        const x = (cWidth - dims.width * newScale) / 2;
        const y = (cHeight - dims.height * newScale) / 2;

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

    const handleExportPng = async () => {
        if (selectedDoctors.length === 0) return;
        const sourceEl = document.getElementById('story-update-preview');
        if (!sourceEl) return;

        setExporting(true);
        try {
            const dims = STORY_UPDATE_FORMATS[config.format] || STORY_UPDATE_FORMATS.story;
            const dataUrl = await captureElementToPngDataUrl(sourceEl, {
                width: dims.width,
                height: dims.height,
                pixelRatio: 1,
                backgroundColor: null
            });

            await downloadPngFile(dataUrl, `pengumuman-update-jadwal-${config.format}.png`);
        } catch (err) {
            console.error('[StoryUpdatePage] Export PNG error:', err);
            alert('Gagal mengekspor PNG. Silakan coba lagi.');
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-[#dfe3e7] overflow-hidden">
            <div className="flex flex-1 overflow-hidden relative">
                {/* Left Control Panel */}
                <StoryUpdateControls
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    doctors={annotatedDoctors}
                    filteredDoctors={filteredDoctors}
                    newDoctorsCount={newDoctors.length}
                    specialties={specialties}
                    selectedDoctorIds={selectedDoctorIds}
                    selectedDoctors={selectedDoctors}
                    onToggleDoctor={handleToggleDoctor}
                    onMoveDoctorOrder={handleMoveDoctorOrder}
                    onReorderDoctor={handleReorderDoctor}
                    onSelectAllVisible={handleSelectAllVisible}
                    onSelectAllNew={handleSelectAllNew}
                    onClearAll={handleClearAll}
                    doctorNotes={doctorNotes}
                    onUpdateDoctorNote={handleUpdateDoctorNote}
                    filterMode={filterMode}
                    onFilterModeChange={setFilterMode}
                    selectedSpecialty={selectedSpecialty}
                    onSelectedSpecialtyChange={setSelectedSpecialty}
                    recentDays={recentDays}
                    onRecentDaysChange={setRecentDays}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    config={config}
                    onUpdateConfig={handleUpdateConfig}
                    onSaveBaseline={handleSaveBaseline}
                    loading={loading}
                    error={error}
                    onRefetch={refetch}
                    exporting={exporting}
                    onExportPng={handleExportPng}
                />

                {/* Right Preview Workspace */}
                <main className="flex-1 relative overflow-hidden bg-slate-200 select-none">
                    {/* Floating Quick Edit Header Panel */}
                    {selectedElement === 'header' && (
                        <div
                            onMouseDown={(e) => e.stopPropagation()}
                            onWheel={(e) => e.stopPropagation()}
                            className="absolute top-4 right-4 z-30 w-80 max-w-[calc(100%-2rem)] bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
                        >
                            <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                                <div className="flex items-center gap-2">
                                    <Type className="w-4 h-4 text-[#1e3a8a]" />
                                    <span className="text-xs font-bold text-slate-800">Edit & Posisi Header</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedElement(null)}
                                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                                    aria-label="Tutup panel edit header"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="p-3.5 space-y-2.5 max-h-[70vh] overflow-y-auto">
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">Judul Utama</label>
                                    <input
                                        type="text"
                                        value={config.headerTitle}
                                        onChange={(e) => handleUpdateConfig({ headerTitle: e.target.value })}
                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">Subjudul / Rumah Sakit</label>
                                    <input
                                        type="text"
                                        value={config.hospitalSubtitle}
                                        onChange={(e) => handleUpdateConfig({ hospitalSubtitle: e.target.value })}
                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">Tanggal Berlaku</label>
                                    <input
                                        type="text"
                                        value={config.effectiveDate}
                                        onChange={(e) => handleUpdateConfig({ effectiveDate: e.target.value })}
                                        placeholder="Berlaku mulai 14 Desember 2026"
                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1 pt-1 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-semibold text-slate-600">Ukuran Font Header</label>
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">{config.headerFontScale}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={60}
                                        max={160}
                                        step={5}
                                        value={config.headerFontScale}
                                        onChange={(e) => handleUpdateConfig({ headerFontScale: Number(e.target.value) })}
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-semibold text-slate-600">Posisi Atas / Bawah (Y)</label>
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">{config.headerOffsetY}px</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={-180}
                                        max={260}
                                        step={2}
                                        value={config.headerOffsetY}
                                        onChange={(e) => handleUpdateConfig({ headerOffsetY: Number(e.target.value) })}
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-semibold text-slate-600">Posisi Kiri / Kanan (X)</label>
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">{config.headerOffsetX}px</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={-250}
                                        max={250}
                                        step={2}
                                        value={config.headerOffsetX}
                                        onChange={(e) => handleUpdateConfig({ headerOffsetX: Number(e.target.value) })}
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                                {(config.headerOffsetX !== 0 || config.headerOffsetY !== 0 || config.headerFontScale !== 100) && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleUpdateConfig({
                                                headerOffsetX: 0,
                                                headerOffsetY: 0,
                                                headerFontScale: 100
                                            })
                                        }
                                        className="w-full py-1.5 text-[11px] font-bold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                                    >
                                        Reset Posisi & Ukuran Header
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Floating Quick Edit Announcement Panel */}
                    {selectedElement === 'announcement' && (
                        <div
                            onMouseDown={(e) => e.stopPropagation()}
                            onWheel={(e) => e.stopPropagation()}
                            className="absolute top-4 right-4 z-30 w-80 max-w-[calc(100%-2rem)] bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
                        >
                            <div className="flex items-center justify-between px-3.5 py-2.5 bg-amber-50 border-b border-amber-200">
                                <div className="flex items-center gap-2">
                                    <Type className="w-4 h-4 text-amber-700" />
                                    <span className="text-xs font-bold text-slate-800">Edit & Posisi Pengumuman</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedElement(null)}
                                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-amber-100"
                                    aria-label="Tutup panel edit pengumuman"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="p-3.5 space-y-2.5 max-h-[70vh] overflow-y-auto">
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">
                                        Judul Kotak Pengumuman
                                    </label>
                                    <input
                                        type="text"
                                        value={config.announcementTitle}
                                        onChange={(e) => handleUpdateConfig({ announcementTitle: e.target.value })}
                                        placeholder="INFORMASI PENTING"
                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">
                                        Isi Pengumuman
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={config.announcementText}
                                        onChange={(e) => handleUpdateConfig({ announcementText: e.target.value })}
                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1 pt-1 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-semibold text-slate-600">
                                            Ukuran Font Pengumuman
                                        </label>
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">
                                            {config.announcementFontScale}%
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={60}
                                        max={180}
                                        step={5}
                                        value={config.announcementFontScale}
                                        onChange={(e) =>
                                            handleUpdateConfig({ announcementFontScale: Number(e.target.value) })
                                        }
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-semibold text-slate-600">
                                            Posisi Atas / Bawah (Y)
                                        </label>
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">
                                            {config.announcementOffsetY}px
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={-200}
                                        max={200}
                                        step={2}
                                        value={config.announcementOffsetY}
                                        onChange={(e) =>
                                            handleUpdateConfig({ announcementOffsetY: Number(e.target.value) })
                                        }
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-semibold text-slate-600">
                                            Posisi Kiri / Kanan (X)
                                        </label>
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">
                                            {config.announcementOffsetX}px
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={-250}
                                        max={250}
                                        step={2}
                                        value={config.announcementOffsetX}
                                        onChange={(e) =>
                                            handleUpdateConfig({ announcementOffsetX: Number(e.target.value) })
                                        }
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                                {(config.announcementOffsetX !== 0 ||
                                    config.announcementOffsetY !== 0 ||
                                    config.announcementFontScale !== 100) && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleUpdateConfig({
                                                announcementOffsetX: 0,
                                                announcementOffsetY: 0,
                                                announcementFontScale: 100
                                            })
                                        }
                                        className="w-full py-1.5 text-[11px] font-bold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                                    >
                                        Reset Posisi & Ukuran Pengumuman
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {!selectedElement && (
                        <div className="hidden sm:flex items-center gap-1.5 absolute bottom-4 left-4 z-20 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur text-[11px] font-medium text-slate-600 shadow-sm border border-slate-200 pointer-events-none">
                            <span>Tip: Klik atau geser langsung tulisan Header di kanvas untuk edit & atur posisi</span>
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
                        onClick={() => setSelectedElement(null)}
                    >
                        <div
                            style={{
                                transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                                transformOrigin: 'top left',
                                position: 'absolute',
                                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)'
                            }}
                        >
                            <StoryUpdateCanvas
                                doctors={selectedDoctors}
                                doctorNotes={doctorNotes}
                                config={config}
                                selectedElement={selectedElement}
                                onSelectElement={(el) => setSelectedElement((prev) => (prev === el ? null : el))}
                                onHeaderOffsetChange={handleUpdateConfig}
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
