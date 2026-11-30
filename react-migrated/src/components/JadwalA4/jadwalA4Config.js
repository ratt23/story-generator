export const A4_DIMENSIONS = {
    portrait: { width: 1240, height: 1754, label: 'A4 Portrait (210 × 297 mm)' },
    landscape: { width: 1754, height: 1240, label: 'A4 Landscape (297 × 210 mm)' }
};

export const A4_THEMES = [
    {
        id: 'siloam-dots',
        label: 'Siloam Biru Dots',
        canvasBg: '#ffffff',
        canvasBgImage: 'radial-gradient(circle, #cbd5e1 1.2px, transparent 1.2px)',
        canvasBgSize: '22px 22px',
        primary: '#0B3E75',
        primaryGradient: 'linear-gradient(90deg, #125293 0%, #0B3E75 100%)',
        accentBg: '#EEF5FC',
        accentText: '#0B3E75',
        groupBg: '#125293',
        groupText: '#FDE68A',
        rowEven: '#ffffff',
        rowOdd: '#E3EFFC',
        border: '#B9D3EE',
        textMain: '#0F172A',
        textMuted: '#64748B',
        execBg: '#FEF3C7',
        execText: '#0B3E75',
        execBorder: '#FDE68A'
    },
    {
        id: 'clean-white',
        label: 'Putih Bersih (Hemat Tinta)',
        canvasBg: '#ffffff',
        canvasBgImage: 'none',
        canvasBgSize: 'auto',
        primary: '#0F172A',
        primaryGradient: 'linear-gradient(90deg, #1E3A8A 0%, #0F172A 100%)',
        accentBg: '#F1F5F9',
        accentText: '#0F172A',
        groupBg: '#E2E8F0',
        groupText: '#0F172A',
        rowEven: '#ffffff',
        rowOdd: '#EBF3FC',
        border: '#CBD5E1',
        textMain: '#0F172A',
        textMuted: '#64748B',
        execBg: '#FEF3C7',
        execText: '#92400E',
        execBorder: '#FCD34D'
    },
    {
        id: 'siloam-royal',
        label: 'Biru Royal Elegan',
        canvasBg: '#F8FBFF',
        canvasBgImage: 'none',
        canvasBgSize: 'auto',
        primary: '#16599A',
        primaryGradient: 'linear-gradient(90deg, #1E6BB8 0%, #0F4985 100%)',
        accentBg: '#E0EEFF',
        accentText: '#0B3E75',
        groupBg: '#16599A',
        groupText: '#ffffff',
        rowEven: '#ffffff',
        rowOdd: '#DFEEFC',
        border: '#BFDBFE',
        textMain: '#0F172A',
        textMuted: '#475569',
        execBg: '#FEF3C7',
        execText: '#0B3E75',
        execBorder: '#FDE68A'
    }
];

/**
 * Clinical priority ordering for A4 schedule:
 * High-demand specialties first, with each specialty immediately followed by its subspecialties.
 * Dokter Umum & MCU always last (pinned full-width at bottom).
 */
export function getA4SpecialtyPriority(specialty = '') {
    const s = String(specialty).toLowerCase();

    // Dokter Umum & MCU always last
    if (!s.includes('gigi') && (/dokter\s*umum|\bmcu\b|medical\s*check|^umum$/i.test(s))) {
        return 900;
    }

    // 1. Kandungan / Obgyn + Subspecialties (Fetomaternal, Onkologi, etc.)
    if (s.includes('kandungan') || s.includes('obgyn') || s.includes('fetomaternal') || s.includes('kfm')) {
        if (s.includes('fetomaternal') || s.includes('kfm')) return 11;
        if (s.includes('onkologi') || s.includes('onk')) return 12;
        if (s.includes('sub')) return 13;
        return 10;
    }

    // 2. Anak + Subspecialties (right next to Kandungan)
    if (s.includes('anak') && !s.includes('gigi')) {
        if (s.includes('sub')) return 16;
        return 15;
    }

    // 3. Penyakit Dalam + Subspecialties (Ginjal & Hipertensi, etc.)
    if (s.includes('penyakit dalam') || s.includes('ginjal') || s.includes('hipertensi') || s.includes('interna')) {
        if (s.includes('ginjal') || s.includes('hipertensi') || s.includes('kgh')) return 21;
        if (s.includes('sub')) return 22;
        return 20;
    }

    // 4. Saraf / Neurologi + Bedah Saraf
    if (s.includes('saraf') || s.includes('neurologi')) {
        if (s.includes('bedah saraf')) return 31;
        if (s.includes('sub')) return 32;
        return 30;
    }

    // 5. Urologi
    if (s.includes('urologi')) return 40;

    // 6. Mata
    if (s.includes('mata')) return 50;

    // 7. Jantung + Kardiologi Intervensi
    if (s.includes('jantung') || s.includes('kardiologi')) {
        if (s.includes('intervensi') || s.includes('sub')) return 71;
        return 70;
    }

    // 8. Bedah + Subspecialties (Digestif, Onkologi, Toraks/BTKV, Ortopedi)
    if (s.includes('bedah') && !s.includes('mulut')) {
        if (s.includes('digestif')) return 81;
        if (s.includes('onkologi')) return 82;
        if (s.includes('toraks') || s.includes('btkv') || s.includes('kardio') || s.includes('vaskular')) return 83;
        if (s.includes('sub')) return 84;
        return 80;
    }
    if (s.includes('ortopedi') || s.includes('traumatologi')) return 85;

    // 9. Paru
    if (s.includes('paru')) return 90;

    // 10. THT
    if (s.includes('tht')) return 100;

    // 11. Kulit & Kelamin
    if (s.includes('kulit') || s.includes('kelamin') || s.includes('dermato')) return 110;

    // 12. Rehab Medik
    if (s.includes('rehab') || s.includes('kfr')) return 130;

    // 13. Gigi & Mulut
    if (s.includes('gigi') || s.includes('bedah mulut')) {
        if (s.includes('gigi umum')) return 140;
        if (s.includes('gigi anak') || s.includes('kga')) return 141;
        if (s.includes('bedah mulut')) return 142;
        return 143;
    }

    // 14. Jiwa / Psikiatri & Gizi Klinik di bagian bawah (sebelum Dokter Umum & MCU)
    if (s.includes('jiwa') || s.includes('psikiatri')) return 250;
    if (s.includes('gizi')) return 260;

    return 200;
}

