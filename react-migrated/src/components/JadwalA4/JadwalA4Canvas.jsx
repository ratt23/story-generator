import { useState, useRef, useEffect } from 'react';
import '@fontsource/aileron/400.css';
import '@fontsource/aileron/600.css';
import '@fontsource/aileron/700.css';
import '@fontsource/aileron/800.css';
import { getDoctorInitials } from '../../utils/imageHelper';
import { groupDoctorsBySpecialty } from '../StoryJadwal/storyJadwalConfig';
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

function MiniAvatar({ src, name, size, borderColor }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div
                style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    borderRadius: '9999px',
                    backgroundColor: '#0B3E75',
                    color: '#FDE68A',
                    border: `1.5px solid ${borderColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: `${Math.max(7, Math.round(size * 0.36))}px`,
                    fontWeight: 800,
                    flexShrink: 0
                }}
            >
                {getDoctorInitials(name)}
            </div>
        );
    }

    return (
        <div
            style={{
                width: `${size}px`,
                height: `${size}px`,
                borderRadius: '9999px',
                overflow: 'hidden',
                border: `1.5px solid ${borderColor}`,
                backgroundColor: '#ffffff',
                flexShrink: 0
            }}
        >
            <img
                src={src}
                alt={name}
                crossOrigin="anonymous"
                onError={() => setFailed(true)}
                style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'top center',
                    display: 'block'
                }}
            />
        </div>
    );
}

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
                            fontSize: `${Math.max(7, fontPx * 0.94).toFixed(1)}px`,
                            color: theme.primary,
                            minWidth: '48px',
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
                                            borderRadius: '3px',
                                            padding: '0.5px 4px',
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
    const [fitScale, setFitScale] = useState(1);

    const dims = A4_DIMENSIONS[config.orientation] || A4_DIMENSIONS.portrait;
    const isLandscape = config.orientation === 'landscape';
    const isTwoCol = config.layoutMode !== '1-col';
    const theme = A4_THEMES.find((t) => t.id === config.theme) || A4_THEMES[0];
    const days = config.includeSunday
        ? ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
        : ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    const groups = groupDoctorsBySpecialty(doctors);
    const fontScale = (config.fontScale || 100) / 100;

    // Auto-fit solver: measures actual content height vs A4 viewport and scales smoothly so 100% of doctors fit
    useEffect(() => {
        const vp = viewportRef.current;
        const inner = contentRef.current;
        if (!vp || !inner || doctors.length === 0) return;

        const frameId = requestAnimationFrame(() => {
            const availH = vp.clientHeight;
            const actualH = inner.scrollHeight;
            if (availH <= 50 || actualH <= 0) return;

            if (actualH > availH + 2) {
                const needed = Math.max(0.42, (availH / actualH) * fitScale * 0.985);
                if (Math.abs(needed - fitScale) > 0.01) {
                    setFitScale(needed);
                }
            } else if (fitScale < 0.99 && actualH < availH * 0.92) {
                const grown = Math.min(1, (availH / actualH) * fitScale * 0.97);
                if (grown - fitScale > 0.02) {
                    setFitScale(grown);
                }
            }
        });

        return () => cancelAnimationFrame(frameId);
    }, [
        fitScale,
        doctors,
        config.orientation,
        config.layoutMode,
        config.includeSunday,
        config.showPhotos,
        config.fontScale,
        config.customNote,
        config.periodSubtitle,
        config.headerTitle,
        config.hospitalSubtitle
    ]);

    // Compute balanced 2-column split of specialty groups for 2-col mode
    const colBuckets = [[], []];
    if (isTwoCol) {
        let w0 = 0;
        let w1 = 0;
        groups.forEach((g) => {
            const weight = 0.7 + g.doctors.length;
            if (w0 <= w1) {
                colBuckets[0].push(g);
                w0 += weight;
            } else {
                colBuckets[1].push(g);
                w1 += weight;
            }
        });
    }

    const baseNamePx = (isTwoCol ? 11.4 : 11.2) * fontScale * fitScale;
    const baseTimePx = (isTwoCol ? 10.6 : 10.2) * fontScale * fitScale;
    const baseGroupPx = (isTwoCol ? 10.8 : 10.6) * fontScale * fitScale;
    const cellPadY = Math.max(1.5, (isTwoCol ? 3.8 : 3.2) * fitScale);
    const avatarSize = Math.max(15, Math.round((isTwoCol ? 24 : 21) * fitScale));

    return (
        <div
            id="jadwal-a4-preview"
            style={{
                width: `${dims.width}px`,
                height: `${dims.height}px`,
                padding: isLandscape ? '22px 30px 18px' : '26px 30px 20px',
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
                    gap: '16px',
                    paddingBottom: isLandscape ? '10px' : '12px',
                    marginBottom: isLandscape ? '8px' : '10px',
                    borderBottom: `3px solid ${theme.primary}`,
                    flexShrink: 0
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', minWidth: '170px' }}>
                    {!logoHidden && (
                        <img
                            key={config.logoUrl || '/asset/logo/logo.png'}
                            src={config.logoUrl || '/asset/logo/logo.png'}
                            alt="Logo"
                            crossOrigin="anonymous"
                            onError={() => setLogoHidden(true)}
                            onLoad={() => setLogoHidden(false)}
                            style={{
                                height: isLandscape ? '44px' : '52px',
                                maxWidth: '220px',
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
                            fontSize: isLandscape ? '26px' : '30px',
                            lineHeight: 1.1,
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
                            alignItems: 'flex-start',
                            gap: '12px',
                            width: '100%'
                        }}
                    >
                        {colBuckets.map((bucketGroups, colIdx) => (
                            <div
                                key={colIdx}
                                style={{
                                    flex: '1 1 0',
                                    minWidth: 0,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: `${Math.max(4, Math.round(7 * fitScale))}px`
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
                                                            width: '46%',
                                                            padding: `${cellPadY.toFixed(1)}px 7px`,
                                                            borderRight: `1px solid ${theme.border}`,
                                                            verticalAlign: 'middle',
                                                            textAlign: 'left'
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '6px',
                                                                minWidth: 0
                                                            }}
                                                        >
                                                            {config.showPhotos && (
                                                                <MiniAvatar
                                                                    src={doc.image_url}
                                                                    name={doc.name}
                                                                    size={avatarSize}
                                                                    borderColor={theme.primary}
                                                                />
                                                            )}
                                                            <span
                                                                style={{
                                                                    fontFamily: FONT_HEADING,
                                                                    fontWeight: 700,
                                                                    fontSize: `${baseNamePx.toFixed(1)}px`,
                                                                    color: theme.textMain,
                                                                    lineHeight: 1.18,
                                                                    wordBreak: 'break-word'
                                                                }}
                                                            >
                                                                {doc.name}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td
                                                        style={{
                                                            width: '54%',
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
                                                    <div
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            minWidth: 0
                                                        }}
                                                    >
                                                        {config.showPhotos && (
                                                            <MiniAvatar
                                                                src={doc.image_url}
                                                                name={doc.name}
                                                                size={avatarSize}
                                                                borderColor={theme.primary}
                                                            />
                                                        )}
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
                                                    </div>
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

            {/* Note + Legend */}
            <div
                style={{
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    marginTop: '8px',
                    padding: '5px 10px',
                    borderRadius: '6px',
                    backgroundColor: theme.accentBg,
                    fontSize: '11px',
                    color: theme.accentText
                }}
            >
                <span style={{ fontWeight: 600 }}>
                    {config.customNote || '*Jadwal dapat berubah sewaktu-waktu. Reservasi melalui aplikasi MySiloam.'}
                </span>
                <span
                    style={{
                        display: 'inline-block',
                        padding: '1.5px 7px',
                        borderRadius: '4px',
                        backgroundColor: theme.execBg,
                        border: `1px solid ${theme.execBorder}`,
                        color: theme.execText,
                        fontWeight: 700,
                        fontStyle: 'italic',
                        fontSize: '10.5px',
                        flexShrink: 0
                    }}
                >
                    Executive Clinic
                </span>
            </div>

            {/* Footer Banner */}
            <div style={{ flexShrink: 0, marginTop: '6px' }}>
                <img
                    src="/asset/logo/footer-a4.png"
                    alt="RSU Siloam Ambon Footer"
                    crossOrigin="anonymous"
                    style={{
                        width: '100%',
                        height: 'auto',
                        maxHeight: isLandscape ? '64px' : '78px',
                        display: 'block',
                        objectFit: 'contain'
                    }}
                />
            </div>
        </div>
    );
};
