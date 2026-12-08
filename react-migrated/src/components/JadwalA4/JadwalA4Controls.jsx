import { Search, Download, Printer, Loader2, RefreshCw, CheckSquare, Square, X } from 'lucide-react';
import { A4_THEMES } from './jadwalA4Config';

export const JadwalA4Controls = ({
    isOpen,
    onClose,
    searchQuery,
    onSearchChange,
    allDoctors,
    filteredDoctors,
    selectedDoctorIds,
    onToggleDoctor,
    onSelectAll,
    onClearAll,
    config,
    onUpdateConfig,
    pages,
    activePageIndex,
    onSelectPage,
    loading,
    error,
    onRefetch,
    exporting,
    exportProgress,
    onExportPng,
    onExportAllPng,
    onPrintPdf
}) => {
    const selectedCount = selectedDoctorIds.length;
    const totalPages = pages.length;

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
                    <h2 className="text-base font-bold text-slate-800">Pengaturan Jadwal A4</h2>
                    <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-700 rounded">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
                    {/* 1. Orientasi & Halaman A4 */}
                    <section className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Format Kertas A4
                            </span>
                            <button
                                type="button"
                                onClick={onRefetch}
                                disabled={loading}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1e3a8a] hover:underline disabled:opacity-50"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => onUpdateConfig({ orientation: 'portrait' })}
                                className={`px-3 py-2 text-xs font-semibold rounded-md border text-center transition-colors ${
                                    config.orientation === 'portrait'
                                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                A4 Portrait
                                <span className="block text-[10px] opacity-80 font-normal">210 × 297 mm</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onUpdateConfig({ orientation: 'landscape' })}
                                className={`px-3 py-2 text-xs font-semibold rounded-md border text-center transition-colors ${
                                    config.orientation === 'landscape'
                                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                A4 Landscape
                                <span className="block text-[10px] opacity-80 font-normal">297 × 210 mm</span>
                            </button>
                        </div>

                        {/* Layout Tabel (1 Kolom Matriks vs 2 Kolom Ringkas) */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Tata Letak Tabel (1 Halaman)
                            </label>
                            <div className="grid grid-cols-2 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ layoutMode: '2-col' })}
                                    className={`px-2 py-1.5 text-xs font-bold rounded-md border transition-colors ${
                                        config.layoutMode === '2-col'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    2 Kolom (Lega)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ layoutMode: '1-col' })}
                                    className={`px-2 py-1.5 text-xs font-bold rounded-md border transition-colors ${
                                        config.layoutMode === '1-col'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    1 Kolom Matriks
                                </button>
                            </div>
                        </div>

                        {/* Jumlah Halaman */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Pembagian Halaman A4
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {[1, 2, 3].map((num) => (
                                    <button
                                        key={num}
                                        type="button"
                                        onClick={() => onUpdateConfig({ pageCount: num })}
                                        className={`px-2 py-1.5 text-xs font-bold rounded-md border transition-colors ${
                                            config.pageCount === num
                                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        {num} Halaman
                                    </button>
                                ))}
                            </div>
                            {totalPages > 1 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                    {pages.map((pageDocs, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => onSelectPage(idx)}
                                            className={`flex-1 min-w-[72px] px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                                                activePageIndex === idx
                                                    ? 'bg-blue-50 text-[#1e3a8a] border-[#1e3a8a]'
                                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                            }`}
                                        >
                                            Hal {idx + 1} ({pageDocs.length})
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Toggles */}
                        <div className="space-y-1.5 pt-1">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={config.autoFitPage !== false}
                                    onChange={(e) => onUpdateConfig({ autoFitPage: e.target.checked })}
                                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a8a]"
                                />
                                <span className="text-xs font-medium text-slate-700">
                                    Auto-Fit 1 Halaman (anti terpotong)
                                </span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.includeSunday)}
                                    onChange={(e) => onUpdateConfig({ includeSunday: e.target.checked })}
                                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a8a]"
                                />
                                <span className="text-xs font-medium text-slate-700">
                                    Tampilkan kolom hari Minggu
                                </span>
                            </label>
                        </div>
                    </section>

                    {/* 2. Filter Dokter */}
                    <section className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Daftar Dokter ({selectedCount}/{allDoctors.length})
                            </span>
                        </div>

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

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onSelectAll}
                                disabled={allDoctors.length === 0}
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

                        <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100 bg-slate-50/50">
                            {loading ? (
                                <div className="p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                                    <Loader2 className="w-5 h-5 animate-spin text-[#1e3a8a]" />
                                    <span>Memuat semua jadwal dokter...</span>
                                </div>
                            ) : error ? (
                                <div className="p-4 text-center text-xs text-red-600 space-y-2">
                                    <p>{error}</p>
                                    <button
                                        type="button"
                                        onClick={onRefetch}
                                        className="px-3 py-1 bg-red-50 border border-red-200 rounded text-red-700 font-semibold"
                                    >
                                        Coba Lagi
                                    </button>
                                </div>
                            ) : filteredDoctors.length === 0 ? (
                                <div className="p-4 text-center text-xs text-slate-500">
                                    Tidak ada dokter yang cocok.
                                </div>
                            ) : (
                                filteredDoctors.map((doc) => {
                                    const checked = selectedDoctorIds.includes(doc.id);
                                    return (
                                        <label
                                            key={doc.id}
                                            className={`flex items-start gap-2.5 p-2 cursor-pointer transition-colors ${
                                                checked ? 'bg-blue-50/60' : 'hover:bg-white'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => onToggleDoctor(doc.id)}
                                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1e3a8a]"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="text-xs font-bold text-slate-800 truncate">
                                                    {doc.name}
                                                </div>
                                                <div className="text-[11px] text-slate-500 truncate">
                                                    {doc.specialty}
                                                </div>
                                            </div>
                                        </label>
                                    );
                                })
                            )}
                        </div>
                    </section>

                    {/* 3. Kustomisasi Tampilan */}
                    <section className="p-4 space-y-3.5">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Kustomisasi A4
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">Judul Utama</label>
                            <input
                                type="text"
                                value={config.headerTitle}
                                onChange={(e) => onUpdateConfig({ headerTitle: e.target.value })}
                                placeholder="JADWAL PRAKTEK DOKTER"
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">Subjudul / Rumah Sakit</label>
                            <input
                                type="text"
                                value={config.hospitalSubtitle}
                                onChange={(e) => onUpdateConfig({ hospitalSubtitle: e.target.value })}
                                placeholder="RSU Siloam Ambon"
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">Periode / Keterangan (Opsional)</label>
                            <input
                                type="text"
                                value={config.periodSubtitle}
                                onChange={(e) => onUpdateConfig({ periodSubtitle: e.target.value })}
                                placeholder="Contoh: Update Desember 2026"
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">Ukuran Font Tabel</label>
                                <span className="text-xs font-bold text-[#1e3a8a]">{config.fontScale}%</span>
                            </div>
                            <input
                                type="range"
                                min={70}
                                max={250}
                                step={5}
                                value={config.fontScale}
                                onChange={(e) => onUpdateConfig({ fontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>70%</span>
                                <span>150%</span>
                                <span>250%</span>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-slate-700">Catatan Bawah (Opsional)</label>
                            <input
                                type="text"
                                value={config.customNote}
                                onChange={(e) => onUpdateConfig({ customNote: e.target.value })}
                                placeholder="*Jadwal dapat berubah sewaktu-waktu..."
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">Tema A4</label>
                            <div className="grid grid-cols-1 gap-1.5">
                                {A4_THEMES.map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => onUpdateConfig({ theme: t.id })}
                                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md border text-left transition-all ${
                                            config.theme === t.id
                                                ? 'border-[#1e3a8a] bg-blue-50/70 ring-1 ring-[#1e3a8a]'
                                                : 'border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span
                                            className="w-5 h-5 rounded border border-slate-300 shrink-0"
                                            style={{ background: t.primaryGradient }}
                                        />
                                        <span className="text-xs font-semibold text-slate-700">{t.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </section>
                </div>

                {/* Sticky Export Buttons */}
                <div className="p-4 border-t border-slate-200 bg-white space-y-2">
                    <button
                        type="button"
                        onClick={onExportPng}
                        disabled={exporting || selectedCount === 0}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-[#172e6e] text-white font-bold text-sm shadow-md transition-colors disabled:opacity-50"
                    >
                        {exporting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{exportProgress || 'Mengekspor A4 PNG (300 DPI)...'}</span>
                            </>
                        ) : (
                            <>
                                <Download className="w-4 h-4" />
                                <span>
                                    {totalPages > 1
                                        ? `Download PNG Hal ${activePageIndex + 1} (300 DPI)`
                                        : 'Download PNG A4 (300 DPI)'}
                                </span>
                            </>
                        )}
                    </button>

                    {totalPages > 1 && (
                        <button
                            type="button"
                            onClick={onExportAllPng}
                            disabled={exporting || selectedCount === 0}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Semua ({totalPages} Halaman PNG)</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onPrintPdf}
                        disabled={exporting || selectedCount === 0}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors disabled:opacity-50"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak / Simpan PDF A4</span>
                    </button>
                </div>
            </div>
        </>
    );
};
