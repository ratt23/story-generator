import { useState } from 'react';
import { Search, Download, Loader2, RefreshCw, CheckSquare, Square, X, Pencil } from 'lucide-react';
import { SCHEDULE_DAYS } from '../../hooks/useScheduleDoctors';
import { STORY_JADWAL_THEMES, getGridColumns } from './storyJadwalConfig';

export const StoryJadwalControls = ({
    isOpen,
    onClose,
    selectedDay,
    onSelectDay,
    searchQuery,
    onSearchChange,
    dayDoctors,
    filteredDoctors,
    selectedDoctorIds,
    onToggleDoctor,
    onSelectAll,
    onClearAll,
    config,
    onUpdateConfig,
    slides,
    activeSlideIndex,
    onSelectSlide,
    autoAddedSlides = 0,
    customSpecialties = {},
    onUpdateDoctorSpecialty,
    onResetDoctorSpecialty,
    loading,
    error,
    onRefetch,
    exporting,
    exportProgress,
    onExportPng,
    onExportAllSlides
}) => {
    const [editingSpecialtyId, setEditingSpecialtyId] = useState(null);
    const selectedCount = selectedDoctorIds.length;
    const isA4 = config.format === 'a4';
    const currentSlideDoctors = slides[activeSlideIndex] || [];
    const activeCols =
        config.columnMode === 'auto'
            ? getGridColumns(currentSlideDoctors.length, config.format)
            : Number(config.columnMode);
    const totalSlides = slides.length;

    return (
        <>
            {/* Mobile Backdrop */}
            <div
                className={`fixed inset-0 bg-slate-600/75 z-40 transition-opacity md:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
            />

            {/* Control Sidebar */}
            <div
                className={`fixed inset-y-0 left-0 flex flex-col w-[88vw] max-w-[360px] md:max-w-none md:w-96 bg-white border-r border-slate-200 shadow-xl md:shadow-none z-50 transform transition-transform md:translate-x-0 md:static md:h-full ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                {/* Mobile Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200 md:hidden">
                    <h2 className="text-base font-bold text-slate-800">Kontrol Story Jadwal</h2>
                    <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-700 rounded">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
                    {/* 1. Filter Per Hari */}
                    <section className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Filter Hari Praktek
                            </label>
                            <button
                                type="button"
                                onClick={onRefetch}
                                disabled={loading}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1e3a8a] hover:underline disabled:opacity-50"
                                title="Muat ulang data dokter"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                        </div>

                        {isA4 ? (
                            <div className="text-xs font-medium text-[#1e3a8a] bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                                Mode <strong>A4 Semua Jadwal</strong> aktif — menampilkan jadwal lengkap semua dokter (Senin–Minggu).
                            </div>
                        ) : (
                            <div className="grid grid-cols-4 gap-1.5">
                                {SCHEDULE_DAYS.map((day) => {
                                    const isActive = selectedDay === day;
                                    return (
                                        <button
                                            key={day}
                                            type="button"
                                            onClick={() => onSelectDay(day)}
                                            className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors border ${
                                                isActive
                                                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                            }`}
                                        >
                                            {day}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* 2. Kontrol Dokter */}
                    <section className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Dokter ({selectedCount}/{dayDoctors.length})
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                Grid: {activeCols} kolom
                            </span>
                        </div>

                        {/* Search input */}
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Cari nama dokter atau spesialis..."
                                className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* Quick actions */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onSelectAll}
                                disabled={dayDoctors.length === 0}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 disabled:opacity-40"
                            >
                                <CheckSquare className="w-3.5 h-3.5" />
                                Pilih Semua
                            </button>
                            <button
                                type="button"
                                onClick={onClearAll}
                                disabled={selectedCount === 0}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
                            >
                                <Square className="w-3.5 h-3.5" />
                                Hapus Semua
                            </button>
                        </div>

                        {/* Doctor Checkbox List */}
                        <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100 bg-slate-50/50">
                            {loading ? (
                                <div className="p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                                    <Loader2 className="w-5 h-5 animate-spin text-[#1e3a8a]" />
                                    <span>Memuat jadwal dokter...</span>
                                </div>
                            ) : error ? (
                                <div className="p-4 text-center text-xs text-red-600 space-y-2">
                                    <p>{error}</p>
                                    <button
                                        type="button"
                                        onClick={onRefetch}
                                        className="px-3 py-1 bg-red-50 border border-red-200 rounded text-red-700 font-semibold hover:bg-red-100"
                                    >
                                        Coba Lagi
                                    </button>
                                </div>
                            ) : filteredDoctors.length === 0 ? (
                                <div className="p-4 text-center text-xs text-slate-500">
                                    {dayDoctors.length === 0
                                        ? `Tidak ada dokter dengan jadwal praktek pada hari ${selectedDay}.`
                                        : 'Tidak ada dokter yang cocok dengan pencarian.'}
                                </div>
                            ) : (
                                filteredDoctors.map((doc) => {
                                    const checked = selectedDoctorIds.includes(doc.id);
                                    const jam = isA4
                                        ? SCHEDULE_DAYS.filter((d) => Boolean(doc.schedule?.[d]))
                                              .map((d) => `${d.slice(0, 3)}: ${String(doc.schedule[d]).replace(/\n/g, ' | ')}`)
                                              .join('\n') || '-'
                                        : doc.schedule?.[selectedDay] || '-';
                                    const isEditingSpec = editingSpecialtyId === doc.id;
                                    const isCustomized = customSpecialties[doc.id] !== undefined;
                                    return (
                                        <div
                                            key={doc.id}
                                            className={`p-2.5 transition-colors ${
                                                checked ? 'bg-blue-50/60' : 'hover:bg-white'
                                            }`}
                                        >
                                            <div className="flex items-start gap-2.5">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => onToggleDoctor(doc.id)}
                                                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#1e3a8a] cursor-pointer"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div
                                                        onClick={() => onToggleDoctor(doc.id)}
                                                        className="text-xs font-bold text-slate-800 leading-snug truncate cursor-pointer"
                                                    >
                                                        {doc.name}
                                                    </div>
                                                    {isEditingSpec ? (
                                                        <div className="mt-1 flex items-center gap-1">
                                                            <input
                                                                type="text"
                                                                value={doc.specialty}
                                                                onChange={(e) =>
                                                                    onUpdateDoctorSpecialty &&
                                                                    onUpdateDoctorSpecialty(doc.id, e.target.value)
                                                                }
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter' || e.key === 'Escape') {
                                                                        setEditingSpecialtyId(null);
                                                                    }
                                                                }}
                                                                autoFocus
                                                                className="w-full px-2 py-0.5 text-[11px] bg-white border border-[#1e3a8a] rounded focus:outline-none"
                                                            />
                                                            {isCustomized && onResetDoctorSpecialty && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onResetDoctorSpecialty(doc.id)}
                                                                    className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline shrink-0"
                                                                >
                                                                    Reset
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingSpecialtyId(null)}
                                                                className="text-[10px] font-bold text-[#1e3a8a] px-1.5 py-0.5 rounded bg-blue-100 hover:bg-blue-200 shrink-0"
                                                            >
                                                                OK
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1 group">
                                                            <span className="text-[11px] text-slate-500 truncate">
                                                                {doc.specialty}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingSpecialtyId(doc.id)}
                                                                className="p-0.5 text-slate-400 hover:text-[#1e3a8a] rounded shrink-0"
                                                                title="Edit nama spesialisasi"
                                                            >
                                                                <Pencil className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    )}
                                                    <div className="text-[11px] font-semibold text-[#1e3a8a] mt-0.5 whitespace-pre-line">
                                                        {jam}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </section>

                    {/* 3. Kustomisasi Tampilan */}
                    <section className="p-4 space-y-4">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Kustomisasi Tampilan
                        </div>

                        {/* Jumlah Slide per Hari (1, 2, 3, 4) */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-semibold text-slate-700">
                                    Jumlah Slide per Hari
                                </label>
                                <span className="text-[11px] font-semibold text-[#1e3a8a]">
                                    {currentSlideDoctors.length} dr/slide · {activeCols} kol
                                </span>
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                                {[1, 2, 3, 4].map((num) => {
                                    const active = config.slideCount === num;
                                    return (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() => onUpdateConfig({ slideCount: num })}
                                            className={`px-2 py-2 text-xs font-bold rounded-md border text-center transition-colors ${
                                                active
                                                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            {num} Slide
                                        </button>
                                    );
                                })}
                            </div>
                            <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.autoSplitOverflow)}
                                    onChange={(e) => onUpdateConfig({ autoSplitOverflow: e.target.checked })}
                                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#1e3a8a]"
                                />
                                <span className="text-[11px] font-medium text-slate-600">
                                    Auto tambah slide jika tabel menyentuh header/footer
                                </span>
                            </label>
                            {autoAddedSlides > 0 && config.autoSplitOverflow && (
                                <div className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                                    Auto-split aktif: ditambah menjadi {totalSlides} slide agar tabel tidak menabrak header/footer.
                                </div>
                            )}
                            {totalSlides > 1 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                    {slides.map((slideDocs, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => onSelectSlide(idx)}
                                            className={`flex-1 min-w-[68px] px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                                                activeSlideIndex === idx
                                                    ? 'bg-blue-50 text-[#1e3a8a] border-[#1e3a8a]'
                                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                            }`}
                                        >
                                            Slide {idx + 1} ({slideDocs.length})
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Gaya Tabel (Kartu + Foto vs Daftar Ringkas) */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Gaya Tabel Jadwal
                            </label>
                            <div className="grid grid-cols-2 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ tableStyle: 'cards' })}
                                    className={`px-2 py-2 text-xs font-bold rounded-md border text-center transition-colors ${
                                        config.tableStyle !== 'compact-list'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    Kartu + Foto
                                    <span className="block text-[10px] font-normal opacity-80">Gaya Kartu Biru</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ tableStyle: 'compact-list' })}
                                    className={`px-2 py-2 text-xs font-bold rounded-md border text-center transition-colors ${
                                        config.tableStyle === 'compact-list'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    Daftar Ringkas
                                    <span className="block text-[10px] font-normal opacity-80">1 Slide · 2 Kolom</span>
                                </button>
                            </div>
                        </div>

                        {/* Jumlah Kolom / Tabel */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Jumlah Kolom / Tabel
                            </label>
                            <div className="grid grid-cols-4 gap-1.5">
                                {[
                                    { value: 'auto', label: 'Otomatis' },
                                    { value: 1, label: '1 Kolom' },
                                    { value: 2, label: '2 Kolom' },
                                    { value: 3, label: '3 Kolom' }
                                ].map((opt) => {
                                    const active = config.columnMode === opt.value;
                                    return (
                                        <button
                                            key={String(opt.value)}
                                            type="button"
                                            onClick={() => onUpdateConfig({ columnMode: opt.value })}
                                            className={`px-1.5 py-2 text-[11px] font-bold rounded-md border text-center transition-colors ${
                                                active
                                                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Gaya Foto Dokter (3 Style) */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Bentuk Foto Dokter
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {[
                                    { id: 'circle', label: 'Bulat', radius: '9999px' },
                                    { id: 'rounded', label: 'Kotak', radius: '6px' },
                                    { id: 'arch', label: 'Arch', radius: '9999px 9999px 4px 4px' }
                                ].map((opt) => {
                                    const active = config.photoStyle === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => onUpdateConfig({ photoStyle: opt.id })}
                                            className={`flex flex-col items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold rounded-md border transition-colors ${
                                                active
                                                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <span
                                                className={`block border-2 ${active ? 'border-white/90 bg-white/25' : 'border-slate-400 bg-slate-200'}`}
                                                style={{
                                                    width: '18px',
                                                    height: opt.id === 'circle' ? '18px' : '21px',
                                                    borderRadius: opt.radius
                                                }}
                                            />
                                            <span className="text-[11px] leading-none">{opt.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Format */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">Format Kanvas</label>
                            <div className="grid grid-cols-3 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ format: 'story' })}
                                    className={`px-2 py-2 text-xs font-semibold rounded-md border text-center transition-colors ${
                                        config.format === 'story'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    Story (9:16)
                                    <span className="block text-[10px] opacity-80 font-normal">1080 × 1920</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ format: 'square' })}
                                    className={`px-2 py-2 text-xs font-semibold rounded-md border text-center transition-colors ${
                                        config.format === 'square'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    Square (1:1)
                                    <span className="block text-[10px] opacity-80 font-normal">1080 × 1080</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ format: 'a4' })}
                                    className={`px-2 py-2 text-xs font-semibold rounded-md border text-center transition-colors ${
                                        config.format === 'a4'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    A4 (Semua)
                                    <span className="block text-[10px] opacity-80 font-normal">1240 × 1754</span>
                                </button>
                            </div>
                        </div>

                        {/* Teks Badge Hari (Bisa di-custom) */}
                        <div className="space-y-1">
                            <label htmlFor="day-badge-text" className="block text-xs font-semibold text-slate-700">
                                Teks Badge Hari (Opsional)
                            </label>
                            <input
                                id="day-badge-text"
                                type="text"
                                value={config.dayBadgeText}
                                onChange={(e) => onUpdateConfig({ dayBadgeText: e.target.value })}
                                placeholder={isA4 ? 'SENIN - MINGGU' : selectedDay.toUpperCase()}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* Subjudul / Nama RS (Bisa di-custom) */}
                        <div className="space-y-1">
                            <label htmlFor="hospital-subtitle" className="block text-xs font-semibold text-slate-700">
                                Subjudul / Nama Rumah Sakit
                            </label>
                            <input
                                id="hospital-subtitle"
                                type="text"
                                value={config.hospitalSubtitle}
                                onChange={(e) => onUpdateConfig({ hospitalSubtitle: e.target.value })}
                                placeholder="RSU Siloam Ambon"
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* Keterangan Tanggal */}
                        <div className="space-y-1">
                            <label htmlFor="date-subtitle" className="block text-xs font-semibold text-slate-700">
                                Keterangan Tanggal (Opsional)
                            </label>
                            <input
                                id="date-subtitle"
                                type="text"
                                value={config.dateSubtitle}
                                onChange={(e) => onUpdateConfig({ dateSubtitle: e.target.value })}
                                placeholder="Contoh: Senin, 26 November 2026"
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* Slider Ukuran Font Header (60% - 160%) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="header-font-scale-slider" className="text-xs font-semibold text-slate-700">
                                    Ukuran Font Header
                                </label>
                                <span className="text-xs font-bold text-[#1e3a8a]">{config.headerFontScale}%</span>
                            </div>
                            <input
                                id="header-font-scale-slider"
                                type="range"
                                min={60}
                                max={160}
                                step={5}
                                value={config.headerFontScale}
                                onChange={(e) => onUpdateConfig({ headerFontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>60%</span>
                                <span>100%</span>
                                <span>160%</span>
                            </div>
                        </div>

                        {/* Slider Ukuran Font Nama Dokter (70% - 220%) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="font-scale-slider" className="text-xs font-semibold text-slate-700">
                                    Ukuran Font Nama Dokter
                                </label>
                                <span className="text-xs font-bold text-[#1e3a8a]">{config.fontScale}%</span>
                            </div>
                            <input
                                id="font-scale-slider"
                                type="range"
                                min={70}
                                max={220}
                                step={5}
                                value={config.fontScale}
                                onChange={(e) => onUpdateConfig({ fontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>70%</span>
                                <span>140%</span>
                                <span>220%</span>
                            </div>
                        </div>

                        {/* Slider Ukuran Font Spesialisasi Dokter (70% - 220%) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="specialty-font-scale-slider" className="text-xs font-semibold text-slate-700">
                                    Ukuran Font Spesialisasi Dokter
                                </label>
                                <span className="text-xs font-bold text-[#1e3a8a]">{config.specialtyFontScale}%</span>
                            </div>
                            <input
                                id="specialty-font-scale-slider"
                                type="range"
                                min={70}
                                max={220}
                                step={5}
                                value={config.specialtyFontScale}
                                onChange={(e) => onUpdateConfig({ specialtyFontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>70%</span>
                                <span>140%</span>
                                <span>220%</span>
                            </div>
                        </div>

                        {/* Slider Ukuran Font Jam Dokter (70% - 220%) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="time-font-scale-slider" className="text-xs font-semibold text-slate-700">
                                    Ukuran Font Jam Dokter
                                </label>
                                <span className="text-xs font-bold text-[#1e3a8a]">{config.timeFontScale}%</span>
                            </div>
                            <input
                                id="time-font-scale-slider"
                                type="range"
                                min={70}
                                max={220}
                                step={5}
                                value={config.timeFontScale}
                                onChange={(e) => onUpdateConfig({ timeFontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>70%</span>
                                <span>140%</span>
                                <span>220%</span>
                            </div>
                        </div>

                        {/* Slider Posisi Header */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="header-offset-slider" className="text-xs font-semibold text-slate-700">
                                    Posisi Header (Atas / Bawah)
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.headerOffsetY}px</span>
                                    {config.headerOffsetY !== 56 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ headerOffsetY: 56 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                id="header-offset-slider"
                                type="range"
                                min={-120}
                                max={200}
                                step={2}
                                value={config.headerOffsetY}
                                onChange={(e) => onUpdateConfig({ headerOffsetY: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>Naik (-120)</span>
                                <span>0</span>
                                <span>Turun (+200)</span>
                            </div>
                        </div>

                        {/* Slider Skala Tabel (60% - 120%) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="table-scale-slider" className="text-xs font-semibold text-slate-700">
                                    Skala Tabel Dokter
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.tableScale}%</span>
                                    {config.tableScale !== 100 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ tableScale: 100 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                id="table-scale-slider"
                                type="range"
                                min={60}
                                max={150}
                                step={2}
                                value={config.tableScale}
                                onChange={(e) => onUpdateConfig({ tableScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>60%</span>
                                <span>100%</span>
                                <span>150%</span>
                            </div>
                        </div>

                        {/* Slider Posisi Tabel / Daftar Dokter */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label htmlFor="table-offset-slider" className="text-xs font-semibold text-slate-700">
                                    Posisi Tabel Dokter (Atas / Bawah)
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.tableOffsetY}px</span>
                                    {config.tableOffsetY !== 98 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ tableOffsetY: 98 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                id="table-offset-slider"
                                type="range"
                                min={-150}
                                max={250}
                                step={2}
                                value={config.tableOffsetY}
                                onChange={(e) => onUpdateConfig({ tableOffsetY: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>Naik (-150)</span>
                                <span>0</span>
                                <span>Turun (+250)</span>
                            </div>
                        </div>

                        {/* Pesan Tambahan */}
                        <div className="space-y-1">
                            <label htmlFor="custom-message" className="block text-xs font-semibold text-slate-700">
                                Pesan Tambahan (Opsional)
                            </label>
                            <textarea
                                id="custom-message"
                                rows={2}
                                value={config.customMessage}
                                onChange={(e) => onUpdateConfig({ customMessage: e.target.value })}
                                placeholder="Contoh: Jadwal dapat berubah sewaktu-waktu. Reservasi via MySiloam."
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* URL Logo Opsional */}
                        <div className="space-y-1">
                            <label htmlFor="logo-url-input" className="block text-xs font-semibold text-slate-700">
                                URL Logo (Opsional)
                            </label>
                            <input
                                id="logo-url-input"
                                type="text"
                                value={config.logoUrl}
                                onChange={(e) => onUpdateConfig({ logoUrl: e.target.value })}
                                placeholder="/asset/logo/logo.png"
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* 5 Tema Background */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">Tema Background</label>
                            <div className="grid grid-cols-1 gap-1.5">
                                {STORY_JADWAL_THEMES.map((t) => {
                                    const active = config.theme === t.id;
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => onUpdateConfig({ theme: t.id })}
                                            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md border text-left transition-all ${
                                                active
                                                    ? 'border-[#1e3a8a] bg-blue-50/70 ring-1 ring-[#1e3a8a]'
                                                    : 'border-slate-200 hover:bg-slate-50'
                                            }`}
                                        >
                                            <span
                                                className="w-6 h-6 rounded border border-slate-300 flex-shrink-0"
                                                style={{
                                                    background: t.preview,
                                                    backgroundSize: t.id === 'white-dots' ? '8px 8px' : undefined
                                                }}
                                            />
                                            <span className="text-xs font-semibold text-slate-700">{t.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                </div>

                {/* Sticky Export PNG Button */}
                <div className="p-4 border-t border-slate-200 bg-white space-y-2">
                    <button
                        type="button"
                        onClick={onExportPng}
                        disabled={exporting || selectedCount === 0}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-[#172e6e] text-white font-bold text-sm shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {exporting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{exportProgress || 'Mengekspor PNG (1080px)...'}</span>
                            </>
                        ) : (
                            <>
                                <Download className="w-4 h-4" />
                                <span>
                                    {totalSlides > 1
                                        ? `Download Slide ${activeSlideIndex + 1} (${currentSlideDoctors.length} Dokter)`
                                        : `Download PNG (${selectedCount} Dokter)`}
                                </span>
                            </>
                        )}
                    </button>

                    {totalSlides > 1 && (
                        <button
                            type="button"
                            onClick={onExportAllSlides}
                            disabled={exporting || selectedCount === 0}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Semua ({totalSlides} Slide PNG)</span>
                        </button>
                    )}
                </div>
            </div>
        </>
    );
};
