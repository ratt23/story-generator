import { useState } from 'react';
import { Search, Download, Loader2, RefreshCw, CheckSquare, Square, X, Sparkles, MapPin, ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { STORY_JADWAL_THEMES } from '../StoryJadwal/storyJadwalConfig';
import { STORY_UPDATE_FORMATS, UPDATE_WINDOW_OPTIONS } from './storyUpdateUtils';

export const StoryUpdateControls = ({
    isOpen,
    onClose,
    doctors,
    filteredDoctors,
    newDoctorsCount,
    specialties,
    selectedDoctorIds,
    selectedDoctors = [],
    onToggleDoctor,
    onMoveDoctorOrder,
    onReorderDoctor,
    onSelectAllVisible,
    onSelectAllNew,
    onClearAll,
    doctorNotes,
    onUpdateDoctorNote,
    filterMode,
    onFilterModeChange,
    selectedSpecialty,
    onSelectedSpecialtyChange,
    recentDays,
    onRecentDaysChange,
    searchQuery,
    onSearchChange,
    config,
    onUpdateConfig,
    onSaveBaseline,
    loading,
    error,
    onRefetch,
    exporting,
    onExportPng
}) => {
    const [draggedDocId, setDraggedDocId] = useState(null);
    const [dragOverDocId, setDragOverDocId] = useState(null);
    const selectedCount = selectedDoctorIds.length;

    return (
        <>
            {/* Mobile Backdrop */}
            <div
                className={`fixed inset-0 bg-slate-600/75 z-40 transition-opacity md:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
            />

            {/* Control Sidebar */}
            <div
                className={`fixed inset-y-0 left-0 flex flex-col w-[88vw] max-w-[370px] md:max-w-none md:w-96 bg-white border-r border-slate-200 shadow-xl md:shadow-none z-50 transform transition-transform md:translate-x-0 md:static md:h-full ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                {/* Mobile Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200 md:hidden">
                    <h2 className="text-base font-bold text-slate-800">Kontrol Pengumuman Update</h2>
                    <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-700 rounded">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
                    {/* 1. Daftar Dokter & Deteksi Update Baru */}
                    <section className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Dokter ({selectedCount}/{doctors.length})
                            </span>
                            <button
                                type="button"
                                onClick={onRefetch}
                                disabled={loading}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1e3a8a] hover:underline disabled:opacity-50"
                                title="Muat ulang data dokter terbaru"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                        </div>

                        {/* Filter Tabs: Semua vs Update Baru */}
                        <div className="grid grid-cols-2 gap-1.5">
                            <button
                                type="button"
                                onClick={() => onFilterModeChange('all')}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-bold border transition-colors ${
                                    filterMode === 'all'
                                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                Semua ({doctors.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => onFilterModeChange('new')}
                                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold border transition-colors ${
                                    filterMode === 'new'
                                        ? 'bg-red-600 text-white border-red-600'
                                        : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Update Baru</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                        filterMode === 'new' ? 'bg-white/25 text-white' : 'bg-red-600 text-white'
                                    }`}
                                >
                                    {newDoctorsCount}
                                </span>
                            </button>
                        </div>

                        {/* Rentang deteksi NEW */}
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-500">Tanda NEW dalam:</span>
                            <div className="flex items-center gap-1">
                                {UPDATE_WINDOW_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.days}
                                        type="button"
                                        onClick={() => onRecentDaysChange(opt.days)}
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                                            recentDays === opt.days
                                                ? 'bg-amber-500 text-white border-amber-500'
                                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Filter Spesialis */}
                        <select
                            value={selectedSpecialty}
                            onChange={(e) => onSelectedSpecialtyChange(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                        >
                            <option value="">Semua Spesialis ({doctors.length})</option>
                            {specialties.map((spec) => (
                                <option key={spec} value={spec}>
                                    {spec}
                                </option>
                            ))}
                        </select>

                        {/* Search input */}
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Cari nama dokter atau spesialis..."
                                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        {/* Quick Actions */}
                        <div className="grid grid-cols-3 gap-1.5">
                            <button
                                type="button"
                                onClick={onSelectAllNew}
                                disabled={newDoctorsCount === 0}
                                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-bold rounded-md bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-40"
                            >
                                <Sparkles className="w-3 h-3" />
                                Pilih NEW
                            </button>
                            <button
                                type="button"
                                onClick={onSelectAllVisible}
                                disabled={filteredDoctors.length === 0}
                                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-md bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 disabled:opacity-40"
                            >
                                <CheckSquare className="w-3 h-3" />
                                Semua
                            </button>
                            <button
                                type="button"
                                onClick={onClearAll}
                                disabled={selectedCount === 0}
                                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
                            >
                                <Square className="w-3 h-3" />
                                Hapus
                            </button>
                        </div>

                        {/* Doctor Checkbox List */}
                        <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100 bg-slate-50/50">
                            {loading ? (
                                <div className="p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                                    <Loader2 className="w-5 h-5 animate-spin text-[#1e3a8a]" />
                                    <span>Memuat data dokter...</span>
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
                                    {filterMode === 'new'
                                        ? `Belum ada dokter dengan update baru dalam ${recentDays} hari terakhir.`
                                        : 'Tidak ada dokter yang cocok dengan filter.'}
                                </div>
                            ) : (
                                filteredDoctors.map((doc) => {
                                    const orderIdx = selectedDoctorIds.indexOf(doc.id);
                                    const checked = orderIdx !== -1;
                                    return (
                                        <div
                                            key={doc.id}
                                            className={`p-2.5 transition-colors ${
                                                checked ? 'bg-blue-50/70' : doc.isNew ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-white'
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
                                                        className="flex items-center gap-1.5 flex-wrap cursor-pointer"
                                                    >
                                                        {checked && (
                                                            <div
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="inline-flex items-center gap-0.5 shrink-0"
                                                            >
                                                                <span className="bg-[#1e3a8a] text-white text-[9px] font-black px-1.5 py-0.5 rounded">
                                                                    #{orderIdx + 1}
                                                                </span>
                                                                {selectedCount > 1 && onMoveDoctorOrder && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            disabled={orderIdx === 0}
                                                                            onClick={() => onMoveDoctorOrder(doc.id, 'up')}
                                                                            className="p-0.5 rounded bg-slate-200 hover:bg-[#1e3a8a] hover:text-white text-slate-700 disabled:opacity-30 transition-colors"
                                                                            title="Naikkan urutan"
                                                                        >
                                                                            <ArrowUp className="w-2.5 h-2.5" />
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            disabled={orderIdx === selectedCount - 1}
                                                                            onClick={() => onMoveDoctorOrder(doc.id, 'down')}
                                                                            className="p-0.5 rounded bg-slate-200 hover:bg-[#1e3a8a] hover:text-white text-slate-700 disabled:opacity-30 transition-colors"
                                                                            title="Turunkan urutan"
                                                                        >
                                                                            <ArrowDown className="w-2.5 h-2.5" />
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        )}
                                                        <span className="text-xs font-bold text-slate-800 leading-snug">
                                                            {doc.name}
                                                        </span>
                                                        {doc.isNew && (
                                                            <span className="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
                                                                NEW
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center justify-between gap-1 mt-0.5">
                                                        <span className="text-[11px] text-slate-500 truncate">
                                                            {doc.specialty}
                                                        </span>
                                                        {doc.updatedLabel && (
                                                            <span
                                                                className={`text-[10px] font-semibold shrink-0 ${
                                                                    doc.isNew ? 'text-amber-700' : 'text-slate-400'
                                                                }`}
                                                                title={doc.updatedDateStr ? `Diperbarui: ${doc.updatedDateStr}` : undefined}
                                                            >
                                                                {doc.isChangedLocally ? 'Jadwal berubah' : doc.updatedLabel}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Optional per-doctor Location / Room note when selected */}
                                                    {checked && (
                                                        <div className="mt-1.5 flex items-center gap-1.5">
                                                            <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                                            <input
                                                                type="text"
                                                                value={doctorNotes[doc.id] || ''}
                                                                onChange={(e) => onUpdateDoctorNote(doc.id, e.target.value)}
                                                                placeholder="Lokasi / lantai (mis. Poli Lt. 3 / LG)"
                                                                className="w-full px-2 py-1 text-[11px] bg-white border border-slate-300 rounded focus:outline-none focus:border-[#1e3a8a]"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Custom Order List (Drag & Drop + Up/Down) */}
                        {selectedDoctors.length > 1 && (
                            <div className="space-y-1.5 pt-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-slate-600">
                                        Urutan Tampil di Story (Geser / ↑↓)
                                    </span>
                                    <span className="text-[10px] text-slate-400">
                                        {selectedDoctors.length} dipilih
                                    </span>
                                </div>
                                <div className="border border-blue-200 rounded-md divide-y divide-blue-100 bg-blue-50/40 max-h-44 overflow-y-auto">
                                    {selectedDoctors.map((doc, idx) => {
                                        const isDragOver = dragOverDocId === doc.id && draggedDocId !== doc.id;
                                        return (
                                            <div
                                                key={doc.id}
                                                draggable
                                                onDragStart={() => setDraggedDocId(doc.id)}
                                                onDragOver={(e) => {
                                                    e.preventDefault();
                                                    if (dragOverDocId !== doc.id) setDragOverDocId(doc.id);
                                                }}
                                                onDragLeave={() => {
                                                    if (dragOverDocId === doc.id) setDragOverDocId(null);
                                                }}
                                                onDrop={(e) => {
                                                    e.preventDefault();
                                                    if (draggedDocId && onReorderDoctor) {
                                                        onReorderDoctor(draggedDocId, doc.id);
                                                    }
                                                    setDraggedDocId(null);
                                                    setDragOverDocId(null);
                                                }}
                                                onDragEnd={() => {
                                                    setDraggedDocId(null);
                                                    setDragOverDocId(null);
                                                }}
                                                className={`flex items-center gap-1.5 px-2 py-1.5 text-xs transition-colors cursor-grab active:cursor-grabbing ${
                                                    isDragOver
                                                        ? 'bg-blue-200/70 border-t-2 border-t-[#1e3a8a]'
                                                        : 'hover:bg-white/80'
                                                }`}
                                            >
                                                <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                <span className="bg-[#1e3a8a] text-white text-[9px] font-black px-1.5 py-0.5 rounded shrink-0">
                                                    #{idx + 1}
                                                </span>
                                                <span className="flex-1 min-w-0 truncate font-semibold text-slate-800 text-[11px]">
                                                    {doc.name}
                                                </span>
                                                <div className="flex items-center gap-0.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        disabled={idx === 0}
                                                        onClick={() => onMoveDoctorOrder && onMoveDoctorOrder(doc.id, 'up')}
                                                        className="p-1 rounded hover:bg-blue-100 text-slate-600 disabled:opacity-30"
                                                        title="Pindah ke atas"
                                                    >
                                                        <ArrowUp className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={idx === selectedDoctors.length - 1}
                                                        onClick={() => onMoveDoctorOrder && onMoveDoctorOrder(doc.id, 'down')}
                                                        className="p-1 rounded hover:bg-blue-100 text-slate-600 disabled:opacity-30"
                                                        title="Pindah ke bawah"
                                                    >
                                                        <ArrowDown className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="flex items-center justify-between pt-0.5">
                            <span className="text-[10px] text-slate-400">
                                Deteksi otomatis dari waktu update & perubahan jadwal.
                            </span>
                            <button
                                type="button"
                                onClick={onSaveBaseline}
                                className="text-[10px] font-semibold text-[#1e3a8a] hover:underline shrink-0"
                                title="Simpan snapshot jadwal saat ini agar perubahan baru selanjutnya terdeteksi"
                            >
                                Simpan Snapshot
                            </button>
                        </div>
                    </section>

                    {/* 2. Konten Pengumuman */}
                    <section className="p-4 space-y-3">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Konten Pengumuman
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">
                                Badge Pojok Kanan Atas
                            </label>
                            <input
                                type="text"
                                value={config.badgeText}
                                onChange={(e) => onUpdateConfig({ badgeText: e.target.value })}
                                placeholder="UPDATE JADWAL"
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">
                                Judul Utama
                            </label>
                            <input
                                type="text"
                                value={config.headerTitle}
                                onChange={(e) => onUpdateConfig({ headerTitle: e.target.value })}
                                placeholder="PEMBARUAN JADWAL DOKTER"
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">
                                Subjudul / Rumah Sakit
                            </label>
                            <input
                                type="text"
                                value={config.hospitalSubtitle}
                                onChange={(e) => onUpdateConfig({ hospitalSubtitle: e.target.value })}
                                placeholder="RSU Siloam Ambon"
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">
                                Tanggal Berlaku (Opsional)
                            </label>
                            <input
                                type="text"
                                value={config.effectiveDate}
                                onChange={(e) => onUpdateConfig({ effectiveDate: e.target.value })}
                                placeholder="Contoh: Berlaku mulai 14 Desember 2026"
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">
                                Judul Kotak Pengumuman
                            </label>
                            <input
                                type="text"
                                value={config.announcementTitle}
                                onChange={(e) => onUpdateConfig({ announcementTitle: e.target.value })}
                                placeholder="INFORMASI PENTING"
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">
                                Isi Pengumuman (Opsional)
                            </label>
                            <textarea
                                rows={3}
                                value={config.announcementText}
                                onChange={(e) => onUpdateConfig({ announcementText: e.target.value })}
                                placeholder="Contoh: Mulai tanggal 14, Poli Anak di Lobby ditutup. Layanan tersedia di Lt. 3 dan LG dengan jam praktek terbaru."
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Catatan Footer
                            </label>
                            <textarea
                                rows={3}
                                value={config.footerNote}
                                onChange={(e) => onUpdateConfig({ footerNote: e.target.value })}
                                placeholder="Informasi & Reservasi: Aplikasi MySiloam / Call Center 1-500-181"
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                            <div className="space-y-1 pt-0.5">
                                <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                        Ukuran Font Catatan Footer
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">
                                            {config.footerFontScale}%
                                        </span>
                                        {config.footerFontScale !== 100 && (
                                            <button
                                                type="button"
                                                onClick={() => onUpdateConfig({ footerFontScale: 100 })}
                                                className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                            >
                                                Reset
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <input
                                    type="range"
                                    min={60}
                                    max={220}
                                    step={5}
                                    value={config.footerFontScale}
                                    onChange={(e) => onUpdateConfig({ footerFontScale: Number(e.target.value) })}
                                    className="w-full accent-[#1e3a8a]"
                                />
                                <div className="flex justify-between text-[10px] text-slate-400">
                                    <span>60%</span>
                                    <span>100%</span>
                                    <span>220%</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 3. Tampilan & Tema */}
                    <section className="p-4 space-y-3.5">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Tampilan & Tema
                        </div>

                        {/* Format Kanvas */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">Format Kanvas</label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {Object.entries(STORY_UPDATE_FORMATS).map(([key, info]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => onUpdateConfig({ format: key })}
                                        className={`px-2 py-2 text-xs font-semibold rounded-md border text-center transition-colors ${
                                            config.format === key
                                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        {info.label}
                                        <span className="block text-[10px] opacity-80 font-normal">{info.sub}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Jumlah Kolom */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">Tata Letak Kolom</label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {[
                                    { value: 'auto', label: 'Otomatis' },
                                    { value: 1, label: '1 Kolom' },
                                    { value: 2, label: '2 Kolom' }
                                ].map((opt) => (
                                    <button
                                        key={String(opt.value)}
                                        type="button"
                                        onClick={() => onUpdateConfig({ columnMode: opt.value })}
                                        className={`px-2 py-1.5 text-xs font-bold rounded-md border text-center transition-colors ${
                                            config.columnMode === opt.value
                                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Toggle Foto Dokter */}
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={Boolean(config.showPhoto)}
                                onChange={(e) => onUpdateConfig({ showPhoto: e.target.checked })}
                                className="h-4 w-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#1e3a8a]"
                            />
                            <span className="text-xs font-semibold text-slate-700">
                                Tampilkan foto dokter
                            </span>
                        </label>

                        {/* Bentuk Foto (hanya jika foto aktif) */}
                        {config.showPhoto && (
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-700">Bentuk Foto Dokter</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                        { id: 'circle', label: 'Bulat' },
                                        { id: 'rounded', label: 'Kotak' },
                                        { id: 'arch', label: 'Arch' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => onUpdateConfig({ photoStyle: opt.id })}
                                            className={`px-2 py-1.5 text-xs font-bold rounded-md border text-center transition-colors ${
                                                config.photoStyle === opt.id
                                                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Toggle Badge NEW */}
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={Boolean(config.showNewBadge)}
                                onChange={(e) => onUpdateConfig({ showNewBadge: e.target.checked })}
                                className="h-4 w-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#1e3a8a]"
                            />
                            <span className="text-xs font-semibold text-slate-700">
                                Tampilkan badge NEW di kartu dokter
                            </span>
                        </label>

                        {/* Slider Ukuran Font Header */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Ukuran Font Header</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.headerFontScale}%</span>
                                    {config.headerFontScale !== 100 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ headerFontScale: 100 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                type="range"
                                min={60}
                                max={160}
                                step={5}
                                value={config.headerFontScale}
                                onChange={(e) => onUpdateConfig({ headerFontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        {/* Slider Posisi Header (Atas / Bawah) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Posisi Header (Atas / Bawah)</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.headerOffsetY}px</span>
                                    {config.headerOffsetY !== 0 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ headerOffsetY: 0 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                type="range"
                                min={-180}
                                max={260}
                                step={2}
                                value={config.headerOffsetY}
                                onChange={(e) => onUpdateConfig({ headerOffsetY: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        {/* Slider Posisi Header (Kiri / Kanan) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Posisi Header (Kiri / Kanan)</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.headerOffsetX}px</span>
                                    {config.headerOffsetX !== 0 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ headerOffsetX: 0 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                type="range"
                                min={-250}
                                max={250}
                                step={2}
                                value={config.headerOffsetX}
                                onChange={(e) => onUpdateConfig({ headerOffsetX: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        {/* Slider Posisi Konten (Atas / Bawah) */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Posisi Kartu & Pengumuman (Y)</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.contentOffsetY}px</span>
                                    {config.contentOffsetY !== 0 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ contentOffsetY: 0 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                type="range"
                                min={-120}
                                max={200}
                                step={2}
                                value={config.contentOffsetY}
                                onChange={(e) => onUpdateConfig({ contentOffsetY: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        {/* Slider Skala Font & Tinggi Kartu */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Ukuran Kartu & Font</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1e3a8a]">{config.fontScale}%</span>
                                    {config.fontScale !== 100 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateConfig({ fontScale: 100 })}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                type="range"
                                min={45}
                                max={150}
                                step={5}
                                value={config.fontScale}
                                onChange={(e) => onUpdateConfig({ fontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>45%</span>
                                <span>100%</span>
                                <span>150%</span>
                            </div>
                        </div>

                        {/* Slider Lebar Tabel */}
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Lebar Tabel Kartu</label>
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
                                type="range"
                                min={55}
                                max={100}
                                step={2}
                                value={config.tableScale}
                                onChange={(e) => onUpdateConfig({ tableScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>55%</span>
                                <span>80%</span>
                                <span>100%</span>
                            </div>
                        </div>

                        {/* Tema Background */}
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
                                                    backgroundSize: t.id.startsWith('white-dots') ? '8px 8px' : undefined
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
                <div className="p-4 border-t border-slate-200 bg-white">
                    <button
                        type="button"
                        onClick={onExportPng}
                        disabled={exporting || selectedCount === 0}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-[#172e6e] text-white font-bold text-sm shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {exporting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Mengekspor PNG (1080px)...</span>
                            </>
                        ) : (
                            <>
                                <Download className="w-4 h-4" />
                                <span>Download PNG ({selectedCount} Dokter)</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </>
    );
};
