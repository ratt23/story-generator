import { useState, useRef, useEffect } from 'react';
import '@fontsource/aileron/400.css';
import '@fontsource/aileron/600.css';
import '@fontsource/aileron/700.css';
import '@fontsource/aileron/800.css';
import { groupDoctorsBySpecialty, isGeneralOrMcuSpecialty } from '../StoryJadwal/storyJadwalConfig';
import { A4_DIMENSIONS, A4_THEMES } from './jadwalA4Config';

const FONT_HEADING = "'Aileron', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const FONT_BODY = "'Helvetica Neue', 'Aileron', Helvetica, Arial, sans-serif";

const SHORT_DAY_LABEL = {
    Senin: 'Sen',
    Selasa: 'Sel',
    Rabu: 'Rab',
    Kamis: 'Kam',
    Jumat: 'Jum',
    Sabtu: 'Sab',
    Minggu: 'Min'
};

function parseDaySlots(rawValue) {
    if (!rawValue || !String(rawValue).trim()) return [];
    const lines = String(rawValue)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

    const slots = [];
    lines.forEach((line) => {
        const execMatch = line.match(/^(.*?)(\s*\([^)]*executive[^)]*\))$/i);
        const mainPart = execMatch ? execMatch[1].trim() : line;
        const execSuffix = execMatch ? execMatch[2].trim() : '';

        const parts = mainPart
            .split(/\s*(?:\/|;|&|,)\s*/)
            .map((p) => p.trim())
            .filter(Boolean);

        if (parts.length > 1 && parts.every((p) => /\d/.test(p))) {
            parts.forEach((p) => slots.push({ time: p, execLabel: execSuffix }));
        } else {
            slots.push({ time: mainPart, execLabel: execSuffix });
        }
    });
    return slots;
}

function renderCellSchedule(rawValue, fontPx, theme) {
    const slots = parseDaySlots(rawValue);
    if (slots.length === 0) {
        return (
            <span style={{ color: '#CBD5E1', fontWeight: 500, fontSize: `${fontPx.toFixed(1)}px` }}>
                —
            </span>
        );
    }

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.5px',
                width: '100%'
            }}
        >
            {slots.map((slot, idx) => {
                const isExec = Boolean(slot.execLabel) || slot.time.toLowerCase().includes('executive');
                if (isExec) {
                    return (
                        <div
                            key={idx}
                            style={{
                                display: 'inline-flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: theme.execBg,
                                border: `1px solid ${theme.execBorder}`,
                                color: theme.execText,
                                borderRadius: '3px',
                                padding: '1px 4px',
                                lineHeight: 1.1,
                                maxWidth: '100%'
                            }}
                        >
                            <span
                                style={{
                                    fontWeight: 700,
                                    fontSize: `${Math.max(6.5, fontPx * 0.92).toFixed(1)}px`,
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                {slot.time}
                            </span>
                            {slot.execLabel && (
                                <span
                                    style={{
                                        fontStyle: 'italic',
                                        fontWeight: 600,
                                        fontSize: `${Math.max(6, fontPx * 0.76).toFixed(1)}px`,
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    {slot.execLabel}
                                </span>
                            )}
                        </div>
                    );
                }

                return (
                    <span
                        key={idx}
                        style={{
                            fontWeight: 600,
                            fontSize: `${fontPx.toFixed(1)}px`,
                            color: theme.textMain,
                            lineHeight: 1.15,
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {slot.time}
                    </span>
                );
            })}
        </div>
    );
}

// Compact grouped-days renderer for 2-column A4 mode (groups consecutive/matching days with identical times)
function renderCompactWeeklySchedule(schedule, days, fontPx, theme) {
    const entries = [];
    days.forEach((day) => {
        const slots = parseDaySlots(schedule?.[day]);
        if (slots.length === 0) return;
        const signature = slots.map((s) => `${s.time}|${s.execLabel}`).join(';;');
        const last = entries[entries.length - 1];
        if (last && last.signature === signature) {
            last.days.push(day);
        } else {
            entries.push({ days: [day], slots, signature });
        }
    });

    const formatDayGroup = (dayArr) => {
        if (dayArr.length === 1) return SHORT_DAY_LABEL[dayArr[0]] || dayArr[0];
        if (dayArr.length === 2) {
            return `${SHORT_DAY_LABEL[dayArr[0]]}, ${SHORT_DAY_LABEL[dayArr[1]]}`;
        }
        // Check if consecutive in days array
        const indices = dayArr.map((d) => days.indexOf(d));
        const isConsecutive = indices.every((val, i) => i === 0 || val === indices[i - 1] + 1);
        if (isConsecutive) {
            return `${SHORT_DAY_LABEL[dayArr[0]]}-${SHORT_DAY_LABEL[dayArr[dayArr.length - 1]]}`;
        }
        return dayArr.map((d) => SHORT_DAY_LABEL[d]).join(', ');
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', width: '100%' }}>
            {entries.map((entry, idx) => (
                <div
                    key={idx}
                    style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '5px',
                        flexWrap: 'wrap',
                        lineHeight: 1.2
                    }}
                >
                    <span
                        style={{
                            fontFamily: FONT_HEADING,
                            fontWeight: 800,
                            fontSize: `${Math.max(7.5, fontPx * 0.94).toFixed(1)}px`,
                            color: theme.primary,
                            minWidth: '42px',
                            flexShrink: 0
                        }}
                    >
                        {formatDayGroup(entry.days)}
                    </span>
                    <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '3px', alignItems: 'center' }}>
                        {entry.slots.map((slot, sIdx) => {
                            const isExec = Boolean(slot.execLabel) || slot.time.toLowerCase().includes('executive');
                            if (isExec) {
                                return (
                                    <span
                                        key={sIdx}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '3px',
                                            backgroundColor: theme.execBg,
                                            border: `1px solid ${theme.execBorder}`,
                                            color: theme.execText,
                                            borderRadius: `${Math.max(3, Math.round(fontPx * 0.28))}px`,
                                            padding: `${Math.max(1, Math.round(fontPx * 0.12))}px ${Math.max(4, Math.round(fontPx * 0.38))}px`,
                                            fontWeight: 700,
                                            fontSize: `${Math.max(7, fontPx * 0.92).toFixed(1)}px`,
                                            whiteSpace: 'nowrap'
                                        }}
                                    >
                                        <span>{slot.time}</span>
                                        {slot.execLabel && (
                                            <span style={{ fontStyle: 'italic', fontWeight: 600, fontSize: '0.88em' }}>
                                                {slot.execLabel}
                                            </span>
                                        )}
                                    </span>
                                );
                            }
                            return (
                                <span
                                    key={sIdx}
                                    style={{
                                        fontWeight: 600,
                                        fontSize: `${fontPx.toFixed(1)}px`,
                                        color: theme.textMain,
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    {slot.time}
                                    {sIdx < entry.slots.length - 1 ? ' /' : ''}
                                </span>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}

export const JadwalA4Canvas = ({
    doctors = [],
    config,
    pageIndex = 0,
    totalPages = 1
}) => {
    const [logoHidden, setLogoHidden] = useState(false);
    const viewportRef = useRef(null);
    const contentRef = useRef(null);
    const col0Ref = useRef(null);
    const col1Ref = useRef(null);
    const [fitScale, setFitScale] = useState(1);
    const [fillerSideOverrides, setFillerSideOverrides] = useState({});

    const dims = A4_DIMENSIONS[config.orientation] || A4_DIMENSIONS.portrait;
    const isLandscape = config.orientation === 'landscape';
    const isTwoCol = config.layoutMode !== '1-col';
    const theme = A4_THEMES.find((t) => t.id === config.theme) || A4_THEMES[0];
    const days = config.includeSunday
        ? ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
        : ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    const allGroups = groupDoctorsBySpecialty(doctors);
    const regularGroups = allGroups.filter((g) => !isGeneralOrMcuSpecialty(g.specialty));
    const generalMcuGroups = allGroups.filter((g) => isGeneralOrMcuSpecialty(g.specialty));
    const groups = allGroups;
    const fontScale = (config.fontScale || 100) / 100;

    const autoFitEnabled = config.autoFitPage !== false;

    // Auto-fit solver: maximizes font & padding to fill available A4 table space cleanly without clipping
    useEffect(() => {
        const vp = viewportRef.current;
        const inner = contentRef.current;
        if (!vp || !inner || doctors.length === 0) return;

        const frameId = requestAnimationFrame(() => {
            if (!autoFitEnabled) {
                if (Math.abs(fitScale - 1) > 0.005) setFitScale(1);
                return;
            }

            const availH = vp.clientHeight;
            const actualH = inner.scrollHeight;
            if (availH <= 50 || actualH <= 0) return;

            if (actualH > availH + 1) {
                const needed = Math.max(0.45, (availH / actualH) * fitScale * 0.985);
                if (Math.abs(needed - fitScale) > 0.005) {
                    setFitScale(needed);
                }
            } else if (fitScale < 2.6 && actualH < availH * 0.985) {
                // Damped growth step so it smoothly maximizes into remaining space without overshooting
                const ratio = availH / actualH;
                const step = 1 + (ratio - 1) * 0.72;
                const grown = Math.min(2.6, fitScale * step);
                if (grown - fitScale > 0.006) {
                    setFitScale(grown);
                }
            }
        });

        return () => cancelAnimationFrame(frameId);
    }, [
        fitScale,
        autoFitEnabled,
        fillerSideOverrides,
        doctors,
        config.orientation,
        config.layoutMode,
        config.includeSunday,
        config.fontScale,
        config.customNote,
        config.periodSubtitle,
        config.headerTitle,
        config.hospitalSubtitle
    ]);

    // Estimate visual line weight per doctor for super-even left/right column heights
    const estimateDoctorWeight = (doc) => {
        let distinctLines = 0;
        let lastSig = null;
        days.forEach((d) => {
            const slots = parseDaySlots(doc.schedule?.[d]);
            if (slots.length === 0) return;
            const sig = slots.map((s) => `${s.time}|${s.execLabel}`).join(';;');
            if (sig !== lastSig) {
                distinctLines += 1;
                lastSig = sig;
            }
        });
        const nameLines = (doc.name || '').length > 28 ? 2 : 1;
        return Math.max(1.2, distinctLines * 0.85, nameLines * 0.95);
    };

    // Sequential balanced 2-column split: fills Left column top-to-bottom first, then Right column,
    // so parent specialties & their subspecialties stay directly adjacent in the same column,
    // then places Jiwa & Gizi Klinik into whichever column has empty space at the bottom!
    const colBuckets = [[], []];
    if (isTwoCol && regularGroups.length > 0) {
        const isBottomFiller = (spec = '') => /jiwa|psikiatri|gizi/i.test(String(spec));
        const coreGroups = regularGroups.filter((g) => !isBottomFiller(g.specialty));
        const fillerGroups = regularGroups.filter((g) => isBottomFiller(g.specialty));

        const getGroupWeight = (g) =>
            0.85 + g.doctors.reduce((acc, doc) => acc + estimateDoctorWeight(doc), 0);

        let w0 = 0;
        let w1 = 0;

        if (coreGroups.length === 1) {
            colBuckets[0] = [...coreGroups];
            w0 = getGroupWeight(coreGroups[0]);
        } else if (coreGroups.length > 1) {
            const coreWeights = coreGroups.map(getGroupWeight);
            const totalCoreWeight = coreWeights.reduce((sum, w) => sum + w, 0);
            const halfTarget = totalCoreWeight / 2;

            let bestSplitIdx = 1;
            let bestDiff = Infinity;
            let running = 0;
            for (let i = 0; i < coreGroups.length - 1; i++) {
                running += coreWeights[i];
                const diff = Math.abs(running - halfTarget);
                if (diff < bestDiff) {
                    bestDiff = diff;
                    bestSplitIdx = i + 1;
                }
            }

            colBuckets[0] = coreGroups.slice(0, bestSplitIdx);
            colBuckets[1] = coreGroups.slice(bestSplitIdx);
            w0 = coreWeights.slice(0, bestSplitIdx).reduce((s, v) => s + v, 0);
            w1 = coreWeights.slice(bestSplitIdx).reduce((s, v) => s + v, 0);
        }

        // Place Jiwa & Gizi Klinik at the bottom of whichever column is shorter (with real-DOM override if imbalanced)
        fillerGroups.forEach((fg) => {
            const fw = getGroupWeight(fg);
            const overrideCol = fillerSideOverrides[fg.specialty];
            const targetCol =
                overrideCol === 0 || overrideCol === 1
                    ? overrideCol
                    : w0 <= w1
                        ? 0
                        : 1;
            colBuckets[targetCol].push(fg);
            if (targetCol === 0) {
                w0 += fw;
            } else {
                w1 += fw;
            }
        });
    }

    // Real-DOM column balance check: if Gizi Klinik / Jiwa ended up in the taller column, move it to the empty space in the shorter column
    useEffect(() => {
        if (!isTwoCol) return;
        const c0 = col0Ref.current;
        const c1 = col1Ref.current;
        if (!c0 || !c1) return;

        const frameId = requestAnimationFrame(() => {
            const h0 = c0.scrollHeight;
            const h1 = c1.scrollHeight;
            const diff = h0 - h1;
            if (Math.abs(diff) < 50) return;

            const tallerCol = diff > 0 ? 0 : 1;
            const shorterCol = tallerCol === 0 ? 1 : 0;
            const lastInTaller = colBuckets[tallerCol][colBuckets[tallerCol].length - 1];
            if (!lastInTaller || !/jiwa|psikiatri|gizi/i.test(String(lastInTaller.specialty))) return;

            // Only move if not already flipped to avoid oscillation
            if (fillerSideOverrides[lastInTaller.specialty] !== shorterCol) {
                setFillerSideOverrides((prev) => ({
                    ...prev,
                    [lastInTaller.specialty]: shorterCol
                }));
            }
        });

        return () => cancelAnimationFrame(frameId);
    });

    // Larger base typography; when user pushes fontScale > 100%, tighten vertical padding so text itself grows noticeably larger
    const padCompression = fontScale > 1 ? Math.max(0.45, 1 / Math.pow(fontScale, 1.25)) : 1;
    const baseNamePx = (isTwoCol ? 16.0 : 14.8) * fontScale * fitScale;
    const baseTimePx = (isTwoCol ? 14.8 : 13.6) * fontScale * fitScale;
    const baseGroupPx = (isTwoCol ? 13.4 : 12.6) * fontScale * fitScale;
    const cellPadY = Math.max(0.8, (isTwoCol ? 2.8 : 2.4) * fitScale * padCompression);

    return (
        <div
            id="jadwal-a4-preview"
            style={{
                width: `${dims.width}px`,
                height: `${dims.height}px`,
                padding: isLandscape ? '16px 24px 12px' : '18px 24px 14px',
                backgroundColor: theme.canvasBg,
                backgroundImage: theme.canvasBgImage,
                backgroundSize: theme.canvasBgSize,
                display: 'flex',
                flexDirection: 'column',
                boxSizing: 'border-box',
                overflow: 'hidden',
                position: 'relative',
                fontFamily: FONT_BODY,
                color: theme.textMain
            }}
        >
            {/* Header Bar */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    paddingBottom: isLandscape ? '6px' : '8px',
                    marginBottom: isLandscape ? '6px' : '8px',
                    borderBottom: `2.5px solid ${theme.primary}`,
                    flexShrink: 0
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', minWidth: '150px' }}>
                    {!logoHidden && (
                        <img
                            key={config.logoUrl || '/asset/logo/logo.png'}
                            src={config.logoUrl || '/asset/logo/logo.png'}
                            alt="Logo"
                            crossOrigin="anonymous"
                            onError={() => setLogoHidden(true)}
                            onLoad={() => setLogoHidden(false)}
                            style={{
                                height: isLandscape ? '38px' : '44px',
                                maxWidth: '200px',
                                objectFit: 'contain'
                            }}
                        />
                    )}
                </div>

                <div style={{ textAlign: 'center', flex: 1 }}>
                    <h1
                        style={{
                            margin: 0,
                            fontFamily: FONT_HEADING,
                            fontWeight: 800,
                            fontSize: isLandscape ? '24px' : '27px',
                            lineHeight: 1.08,
                            letterSpacing: '0.03em',
                            color: theme.primary,
                            textTransform: 'uppercase'
                        }}
                    >
                        {config.headerTitle || 'JADWAL PRAKTEK DOKTER'}
                    </h1>
                </div>

                <div
                    style={{
                        minWidth: '170px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: '3px'
                    }}
                >
                    {config.periodSubtitle && (
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: theme.primaryGradient,
                                color: '#FDE68A',
                                padding: '5px 14px',
                                borderRadius: '9999px',
                                fontFamily: FONT_HEADING,
                                fontWeight: 700,
                                fontSize: '12px',
                                letterSpacing: '0.04em',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {config.periodSubtitle}
                        </div>
                    )}
                    {totalPages > 1 && (
                        <span style={{ fontSize: '11px', fontWeight: 700, color: theme.textMuted }}>
                            Halaman {pageIndex + 1} / {totalPages}
                        </span>
                    )}
                </div>
            </div>

            {/* Schedule Content Area (auto-measured & auto-fitted so ALL doctors fit 100%) */}
            <div ref={viewportRef} style={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
                {doctors.length === 0 ? (
                    <div
                        style={{
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: theme.textMuted,
                            fontSize: '22px',
                            fontWeight: 700
                        }}
                    >
                        SILAKAN PILIH DOKTER DI PANEL KIRI
                    </div>
                ) : isTwoCol ? (
                    <div
                        ref={contentRef}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: `${Math.max(4, Math.round(6 * fitScale))}px`,
                            width: '100%'
                        }}
                    >
                        {regularGroups.length > 0 && (
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '12px',
                                    width: '100%'
                                }}
                            >
                                {colBuckets.map((bucketGroups, colIdx) => (
                                    <div
                                        key={colIdx}
                                        ref={colIdx === 0 ? col0Ref : col1Ref}
                                        style={{
                                            flex: '1 1 0',
                                            minWidth: 0,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: `${Math.max(3, Math.round(5 * fitScale))}px`
                                        }}
                                    >
                                        {bucketGroups.map((group) => (
                                            <table
                                                key={group.specialty}
                                                style={{
                                                    width: '100%',
                                                    borderCollapse: 'collapse',
                                                    tableLayout: 'fixed',
                                                    border: `1.2px solid ${theme.primary}`,
                                                    backgroundColor: '#ffffff'
                                                }}
                                            >
                                                <thead>
                                                    <tr style={{ backgroundColor: theme.groupBg }}>
                                                        <th
                                                            colSpan={2}
                                                            style={{
                                                                padding: `${Math.max(2, cellPadY)}px 8px`,
                                                                fontFamily: FONT_HEADING,
                                                                fontWeight: 800,
                                                                fontSize: `${baseGroupPx.toFixed(1)}px`,
                                                                color: theme.groupText,
                                                                letterSpacing: '0.03em',
                                                                textTransform: 'uppercase',
                                                                textAlign: 'left'
                                                            }}
                                                        >
                                                            {group.specialty}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {group.doctors.map((doc, docIdx) => (
                                                        <tr
                                                            key={doc.id}
                                                            style={{
                                                                backgroundColor:
                                                                    docIdx % 2 === 0 ? theme.rowEven : theme.rowOdd,
                                                                borderTop: `1px solid ${theme.border}`
                                                            }}
                                                        >
                                                            <td
                                                                style={{
                                                                    width: '45%',
                                                                    padding: `${cellPadY.toFixed(1)}px 7px`,
                                                                    borderRight: `1px solid ${theme.border}`,
                                                                    verticalAlign: 'middle',
                                                                    textAlign: 'left'
                                                                }}
                                                            >
                                                                    <span
                                                                        style={{
                                                                            fontFamily: FONT_HEADING,
                                                                            fontWeight: 700,
                                                                            fontSize: `${baseNamePx.toFixed(1)}px`,
                                                                            color: theme.textMain,
                                                                            lineHeight: 1.16,
                                                                            wordBreak: 'break-word'
                                                                        }}
                                                                    >
                                                                        {doc.name}
                                                                    </span>
                                                            </td>
                                                            <td
                                                                style={{
                                                                    width: '55%',
                                                                    padding: `${cellPadY.toFixed(1)}px 7px`,
                                                                    verticalAlign: 'middle',
                                                                    textAlign: 'left'
                                                                }}
                                                            >
                                                                {renderCompactWeeklySchedule(
                                                                    doc.schedule,
                                                                    days,
                                                                    baseTimePx,
                                                                    theme
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Full-width Bottom Table for Dokter Umum & Medical Check Up */}
                        {generalMcuGroups.map((group, gIdx) => (
                            <table
                                key={group.specialty}
                                style={{
                                    width: '100%',
                                    marginTop: gIdx === 0 ? '10px' : '0px',
                                    borderCollapse: 'collapse',
                                    tableLayout: 'fixed',
                                    border: `1.2px solid ${theme.primary}`,
                                    backgroundColor: '#ffffff'
                                }}
                            >
                                <thead>
                                    <tr style={{ backgroundColor: theme.groupBg }}>
                                        <th
                                            colSpan={2}
                                            style={{
                                                padding: `${Math.max(2, cellPadY)}px 8px`,
                                                fontFamily: FONT_HEADING,
                                                fontWeight: 800,
                                                fontSize: `${baseGroupPx.toFixed(1)}px`,
                                                color: theme.groupText,
                                                letterSpacing: '0.03em',
                                                textTransform: 'uppercase',
                                                textAlign: 'left'
                                            }}
                                        >
                                            {group.specialty}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {group.doctors.map((doc, docIdx) => (
                                        <tr
                                            key={doc.id}
                                            style={{
                                                backgroundColor:
                                                    docIdx % 2 === 0 ? theme.rowEven : theme.rowOdd,
                                                borderTop: `1px solid ${theme.border}`
                                            }}
                                        >
                                            <td
                                                style={{
                                                    width: '38%',
                                                    padding: `${cellPadY.toFixed(1)}px 8px`,
                                                    borderRight: `1px solid ${theme.border}`,
                                                    verticalAlign: 'middle',
                                                    textAlign: 'left'
                                                }}
                                            >
                                                    <span
                                                        style={{
                                                            fontFamily: FONT_HEADING,
                                                            fontWeight: 700,
                                                            fontSize: `${baseNamePx.toFixed(1)}px`,
                                                            color: theme.textMain,
                                                            lineHeight: 1.16,
                                                            wordBreak: 'break-word'
                                                        }}
                                                    >
                                                        {doc.name}
                                                    </span>
                                            </td>
                                            <td
                                                style={{
                                                    width: '62%',
                                                    padding: `${cellPadY.toFixed(1)}px 8px`,
                                                    verticalAlign: 'middle',
                                                    textAlign: 'left'
                                                }}
                                            >
                                                {renderCompactWeeklySchedule(
                                                    doc.schedule,
                                                    days,
                                                    baseTimePx,
                                                    theme
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ))}
                    </div>
                ) : (
                    <div ref={contentRef} style={{ width: '100%' }}>
                        <table
                            style={{
                                width: '100%',
                                borderCollapse: 'collapse',
                                tableLayout: 'fixed',
                                border: `1.5px solid ${theme.primary}`,
                                backgroundColor: '#ffffff'
                            }}
                        >
                            <thead>
                                <tr style={{ background: theme.primaryGradient, color: '#ffffff' }}>
                                    <th
                                        style={{
                                            width: isLandscape ? '24%' : '27%',
                                            padding: `${Math.max(4, cellPadY + 2).toFixed(1)}px 8px`,
                                            textAlign: 'left',
                                            fontFamily: FONT_HEADING,
                                            fontWeight: 800,
                                            fontSize: `${Math.max(8, baseNamePx * 1.02).toFixed(1)}px`,
                                            letterSpacing: '0.04em',
                                            textTransform: 'uppercase',
                                            borderRight: '1px solid rgba(255,255,255,0.22)'
                                        }}
                                    >
                                        Nama Dokter
                                    </th>
                                    {days.map((day, dIdx) => (
                                        <th
                                            key={day}
                                            style={{
                                                padding: `${Math.max(4, cellPadY + 2).toFixed(1)}px 3px`,
                                                textAlign: 'center',
                                                fontFamily: FONT_HEADING,
                                                fontWeight: 800,
                                                fontSize: `${Math.max(8, baseNamePx * 1.02).toFixed(1)}px`,
                                                letterSpacing: '0.04em',
                                                textTransform: 'uppercase',
                                                borderRight:
                                                    dIdx < days.length - 1
                                                        ? '1px solid rgba(255,255,255,0.22)'
                                                        : 'none'
                                            }}
                                        >
                                            {day}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {groups.map((group) => (
                                    <tbody key={group.specialty} style={{ display: 'contents' }}>
                                        <tr style={{ backgroundColor: theme.groupBg }}>
                                            <td
                                                colSpan={days.length + 1}
                                                style={{
                                                    padding: `${Math.max(2, cellPadY).toFixed(1)}px 8px`,
                                                    fontFamily: FONT_HEADING,
                                                    fontWeight: 800,
                                                    fontSize: `${baseGroupPx.toFixed(1)}px`,
                                                    color: theme.groupText,
                                                    letterSpacing: '0.04em',
                                                    textTransform: 'uppercase',
                                                    textAlign: 'left',
                                                    borderTop: `1px solid ${theme.border}`,
                                                    borderBottom: `1px solid ${theme.border}`
                                                }}
                                            >
                                                {group.specialty}
                                            </td>
                                        </tr>

                                        {group.doctors.map((doc, docIdx) => (
                                            <tr
                                                key={doc.id}
                                                style={{
                                                    backgroundColor:
                                                        docIdx % 2 === 0 ? theme.rowEven : theme.rowOdd,
                                                    borderBottom: `1px solid ${theme.border}`
                                                }}
                                            >
                                                <td
                                                    style={{
                                                        padding: `${cellPadY.toFixed(1)}px 7px`,
                                                        borderRight: `1px solid ${theme.border}`,
                                                        verticalAlign: 'middle',
                                                        textAlign: 'left'
                                                    }}
                                                >
                                                        <span
                                                            style={{
                                                                fontFamily: FONT_HEADING,
                                                                fontWeight: 700,
                                                                fontSize: `${baseNamePx.toFixed(1)}px`,
                                                                color: theme.textMain,
                                                                lineHeight: 1.15,
                                                                wordBreak: 'break-word'
                                                            }}
                                                        >
                                                            {doc.name}
                                                        </span>
                                                </td>
                                                {days.map((day, dIdx) => (
                                                    <td
                                                        key={day}
                                                        style={{
                                                            padding: `${cellPadY.toFixed(1)}px 2px`,
                                                            textAlign: 'center',
                                                            verticalAlign: 'middle',
                                                            borderRight:
                                                                dIdx < days.length - 1
                                                                    ? `1px solid ${theme.border}`
                                                                    : 'none'
                                                        }}
                                                    >
                                                        {renderCellSchedule(doc.schedule?.[day], baseTimePx, theme)}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Note */}
            <div
                style={{
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    marginTop: '5px',
                    padding: '3px 9px',
                    borderRadius: '5px',
                    backgroundColor: theme.accentBg,
                    fontSize: '10.5px',
                    color: theme.accentText
                }}
            >
                <span style={{ fontWeight: 600 }}>
                    {config.customNote || '*Jadwal dapat berubah sewaktu-waktu. Reservasi melalui aplikasi MySiloam.'}
                </span>
            </div>

            {/* Footer Banner */}
            <div style={{ flexShrink: 0, marginTop: '4px' }}>
                <img
                    src="/asset/logo/footer-a4.png"
                    alt="RSU Siloam Ambon Footer"
                    crossOrigin="anonymous"
                    style={{
                        width: '100%',
                        height: 'auto',
                        maxHeight: isLandscape ? '52px' : '62px',
                        display: 'block',
                        objectFit: 'contain'
                    }}
                />
            </div>
        </div>
    );
};
