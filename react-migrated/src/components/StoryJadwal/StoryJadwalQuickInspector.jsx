import { X, Type, LayoutGrid, MessageSquare, Image as ImageIcon } from 'lucide-react';

export const StoryJadwalQuickInspector = ({
    selectedElement,
    onClose,
    config,
    onUpdateConfig,
    activeDoctor = null,
    hasCustomSpecialty = false,
    onUpdateDoctorSpecialty,
    onResetDoctorSpecialty,
    onUpdateDoctorPhotoAdjust,
    onResetDoctorPhotoAdjust
}) => {
    if (!selectedElement) return null;

    const meta = {
        header: { title: 'Edit Header', icon: <Type className="w-4 h-4 text-[#1e3a8a]" /> },
        table: { title: 'Edit Tabel Dokter', icon: <LayoutGrid className="w-4 h-4 text-[#1e3a8a]" /> },
        message: { title: 'Edit Pesan Tambahan', icon: <MessageSquare className="w-4 h-4 text-[#1e3a8a]" /> },
        logo: { title: 'Edit Logo', icon: <ImageIcon className="w-4 h-4 text-[#1e3a8a]" /> }
    }[selectedElement];

    if (!meta) return null;

    return (
        <div
            onMouseDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute top-14 right-4 z-30 w-80 max-w-[calc(100%-2rem)] bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
        >
            {/* Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-2">
                    {meta.icon}
                    <span className="text-xs font-bold text-slate-800">{meta.title}</span>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
                    aria-label="Tutup panel edit"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Body */}
            <div className="p-3.5 space-y-3 max-h-[70vh] overflow-y-auto">
                {selectedElement === 'header' && (
                    <>
                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Teks Badge Hari (Pojok Kanan Atas)
                            </label>
                            <input
                                type="text"
                                value={config.dayBadgeText}
                                onChange={(e) => onUpdateConfig({ dayBadgeText: e.target.value })}
                                placeholder="Otomatis mengikuti hari terpilih"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Judul Utama
                            </label>
                            <input
                                type="text"
                                value={config.headerTitle}
                                onChange={(e) => onUpdateConfig({ headerTitle: e.target.value })}
                                placeholder="JADWAL PRAKTEK DOKTER"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Subjudul / Rumah Sakit
                            </label>
                            <input
                                type="text"
                                value={config.hospitalSubtitle}
                                onChange={(e) => onUpdateConfig({ hospitalSubtitle: e.target.value })}
                                placeholder="RSU Siloam Ambon"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Keterangan Tanggal
                            </label>
                            <input
                                type="text"
                                value={config.dateSubtitle}
                                onChange={(e) => onUpdateConfig({ dateSubtitle: e.target.value })}
                                placeholder="Contoh: Kamis, 26 November 2026"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1 pt-1 border-t border-slate-100">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">
                                    Ukuran Font Header
                                </label>
                                <span className="text-[11px] font-bold text-[#1e3a8a]">{config.headerFontScale}%</span>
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

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">
                                    Posisi Header (Y)
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-bold text-[#1e3a8a]">{config.headerOffsetY}px</span>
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
                                type="range"
                                min={-120}
                                max={200}
                                step={2}
                                value={config.headerOffsetY}
                                onChange={(e) => onUpdateConfig({ headerOffsetY: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1 pt-1 border-t border-slate-100">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                URL Logo
                            </label>
                            <input
                                type="text"
                                value={config.logoUrl}
                                onChange={(e) => onUpdateConfig({ logoUrl: e.target.value })}
                                placeholder="/asset/logo/logo.png"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                            />
                        </div>
                    </>
                )}

                {selectedElement === 'table' && (
                    <>
                        {activeDoctor && (
                            <div className="space-y-1.5 pb-2.5 border-b border-slate-200">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="block text-[11px] font-bold text-[#1e3a8a] truncate">
                                        Spesialisasi: {activeDoctor.name}
                                    </label>
                                    {hasCustomSpecialty && onResetDoctorSpecialty && (
                                        <button
                                            type="button"
                                            onClick={() => onResetDoctorSpecialty(activeDoctor.id)}
                                            className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline shrink-0"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    value={activeDoctor.specialty}
                                    onChange={(e) =>
                                        onUpdateDoctorSpecialty &&
                                        onUpdateDoctorSpecialty(activeDoctor.id, e.target.value)
                                    }
                                    placeholder={activeDoctor.originalSpecialty || 'Spesialisasi dokter'}
                                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                                />

                                {/* Per-doctor Photo Zoom & Offset */}
                                <div className="pt-1.5 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            Zoom Foto ({activeDoctor.photoAdjust?.zoom ?? 100}%)
                                        </span>
                                        {activeDoctor.photoAdjust && onResetDoctorPhotoAdjust && (
                                            <button
                                                type="button"
                                                onClick={() => onResetDoctorPhotoAdjust(activeDoctor.id)}
                                                className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                            >
                                                Reset Foto
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        type="range"
                                        min={80}
                                        max={250}
                                        step={5}
                                        value={activeDoctor.photoAdjust?.zoom ?? 100}
                                        onChange={(e) =>
                                            onUpdateDoctorPhotoAdjust &&
                                            onUpdateDoctorPhotoAdjust(activeDoctor.id, { zoom: Number(e.target.value) })
                                        }
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            Posisi Foto Atas/Bawah ({activeDoctor.photoAdjust?.offsetY ?? 0}%)
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={-80}
                                        max={60}
                                        step={2}
                                        value={activeDoctor.photoAdjust?.offsetY ?? 0}
                                        onChange={(e) =>
                                            onUpdateDoctorPhotoAdjust &&
                                            onUpdateDoctorPhotoAdjust(activeDoctor.id, { offsetY: Number(e.target.value) })
                                        }
                                        className="w-full accent-[#1e3a8a]"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Gaya Tabel
                            </label>
                            <div className="grid grid-cols-2 gap-1">
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ tableStyle: 'cards' })}
                                    className={`py-1.5 text-[11px] font-bold rounded border transition-colors ${
                                        config.tableStyle !== 'compact-list'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    Kartu + Foto
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onUpdateConfig({ tableStyle: 'compact-list' })}
                                    className={`py-1.5 text-[11px] font-bold rounded border transition-colors ${
                                        config.tableStyle === 'compact-list'
                                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    Daftar Ringkas
                                </button>
                            </div>
                        </div>

                        {config.tableStyle === 'compact-list' && (
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                        Garis Pemisah Kolom
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] font-bold text-[#1e3a8a]">
                                            {typeof config.compactSplitRatio === 'number'
                                                ? `${Math.round(config.compactSplitRatio)}% / ${Math.round(100 - config.compactSplitRatio)}%`
                                                : 'Otomatis'}
                                        </span>
                                        {typeof config.compactSplitRatio === 'number' && (
                                            <button
                                                type="button"
                                                onClick={() => onUpdateConfig({ compactSplitRatio: null })}
                                                className="text-[10px] text-slate-500 hover:text-[#1e3a8a] underline"
                                            >
                                                Auto
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <input
                                    type="range"
                                    min={25}
                                    max={75}
                                    step={1}
                                    value={typeof config.compactSplitRatio === 'number' ? config.compactSplitRatio : 42}
                                    onChange={(e) => onUpdateConfig({ compactSplitRatio: Number(e.target.value) })}
                                    className="w-full accent-[#1e3a8a]"
                                />
                                <p className="text-[10px] text-slate-400">
                                    Bisa juga langsung geser garis pemisah di kanvas (klik 2x garis untuk reset Auto).
                                </p>
                            </div>
                        )}

                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Jumlah Kolom
                            </label>
                            <div className="grid grid-cols-4 gap-1">
                                {[
                                    { value: 'auto', label: 'Auto' },
                                    { value: 1, label: '1 Kol' },
                                    { value: 2, label: '2 Kol' },
                                    { value: 3, label: '3 Kol' }
                                ].map((opt) => (
                                    <button
                                        key={String(opt.value)}
                                        type="button"
                                        onClick={() => onUpdateConfig({ columnMode: opt.value })}
                                        className={`py-1.5 text-[11px] font-bold rounded border transition-colors ${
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

                        <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                                Bentuk Foto
                            </label>
                            <div className="grid grid-cols-3 gap-1">
                                {[
                                    { id: 'circle', label: 'Bulat' },
                                    { id: 'rounded', label: 'Kotak' },
                                    { id: 'arch', label: 'Arch' }
                                ].map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => onUpdateConfig({ photoStyle: opt.id })}
                                        className={`py-1.5 text-[11px] font-bold rounded border transition-colors ${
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

                        <div className="space-y-1 pt-1 border-t border-slate-100">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">Font Nama Dokter</label>
                                <span className="text-[11px] font-bold text-[#1e3a8a]">{config.fontScale}%</span>
                            </div>
                            <input
                                type="range"
                                min={70}
                                max={220}
                                step={5}
                                value={config.fontScale}
                                onChange={(e) => onUpdateConfig({ fontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">Font Spesialisasi</label>
                                <span className="text-[11px] font-bold text-[#1e3a8a]">{config.specialtyFontScale}%</span>
                            </div>
                            <input
                                type="range"
                                min={70}
                                max={220}
                                step={5}
                                value={config.specialtyFontScale}
                                onChange={(e) => onUpdateConfig({ specialtyFontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">Font Jam Dokter</label>
                                <span className="text-[11px] font-bold text-[#1e3a8a]">{config.timeFontScale}%</span>
                            </div>
                            <input
                                type="range"
                                min={70}
                                max={220}
                                step={5}
                                value={config.timeFontScale}
                                onChange={(e) => onUpdateConfig({ timeFontScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">Skala Tabel</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-bold text-[#1e3a8a]">{config.tableScale}%</span>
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
                                min={60}
                                max={150}
                                step={2}
                                value={config.tableScale}
                                onChange={(e) => onUpdateConfig({ tableScale: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-600">Posisi Tabel (Y)</label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-bold text-[#1e3a8a]">{config.tableOffsetY}px</span>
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
                                type="range"
                                min={-150}
                                max={250}
                                step={2}
                                value={config.tableOffsetY}
                                onChange={(e) => onUpdateConfig({ tableOffsetY: Number(e.target.value) })}
                                className="w-full accent-[#1e3a8a]"
                            />
                        </div>
                    </>
                )}

                {selectedElement === 'message' && (
                    <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                            Teks Pesan Tambahan
                        </label>
                        <textarea
                            rows={3}
                            value={config.customMessage}
                            onChange={(e) => onUpdateConfig({ customMessage: e.target.value })}
                            placeholder="Tulis catatan atau informasi reservasi..."
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                        />
                    </div>
                )}

                {selectedElement === 'logo' && (
                    <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                            URL Logo
                        </label>
                        <input
                            type="text"
                            value={config.logoUrl}
                            onChange={(e) => onUpdateConfig({ logoUrl: e.target.value })}
                            placeholder="/asset/logo/logo.png"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 focus:border-[#1e3a8a]"
                        />
                        <p className="text-[10px] text-slate-400">
                            Kosongkan untuk memakai logo default Siloam.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};
