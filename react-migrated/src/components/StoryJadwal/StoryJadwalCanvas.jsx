import { Fragment, useState, useRef, useEffect, useLayoutEffect } from 'react';
import '@fontsource/aileron/400.css';
import '@fontsource/aileron/600.css';
import '@fontsource/aileron/700.css';
import '@fontsource/aileron/800.css';
import { getDoctorInitials } from '../../utils/imageHelper';
import { SCHEDULE_DAYS } from '../../hooks/useScheduleDoctors';
import {
    STORY_JADWAL_THEMES,
    getCanvasDimensions,
    getGridColumns,
    groupDoctorsBySpecialty,
    isGeneralOrMcuSpecialty
} from './storyJadwalConfig';

// Solid neo-grotesque pairing: Aileron (local bundled, Helvetica-inspired) + native Helvetica Neue
const FONT_HEADING = "'Aileron', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const FONT_BODY = "'Helvetica Neue', 'Aileron', Helvetica, Arial, sans-serif";

function parseScheduleSlots(jamPraktek) {
    const rawLines = String(jamPraktek || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

    const slots = [];
    rawLines.forEach((line) => {
        // Check if line has trailing executive tag like "(Executive Clinic)"
        const execMatch = line.match(/^(.*?)(\s*\([^)]*executive[^)]*\))$/i);
        const mainPart = execMatch ? execMatch[1].trim() : line;
        const execSuffix = execMatch ? ` ${execMatch[2].trim()}` : '';

        // Smart-split multi-shift schedules separated by "/", ";", "&", or "," when both sides look like times
        const parts = mainPart
            .split(/\s*(?:\/|;|&|,)\s*/)
            .map((p) => p.trim())
            .filter(Boolean);

        if (parts.length > 1 && parts.every((p) => /\d/.test(p))) {
            parts.forEach((p) => slots.push(`${p}${execSuffix}`));
        } else {
            slots.push(line);
        }
    });

    return slots.length > 0 ? slots : ['-'];
}

function renderScheduleSlotText(slot) {
    const match = String(slot).match(/^(.*?)(\s*\([^)]*executive[^)]*\))(.*)$/i);
    if (!match) return slot;
    return (
        <span style={{ display: 'inline', whiteSpace: 'nowrap' }}>
            <span>{match[1].trim()}</span>{' '}
            <span style={{ fontStyle: 'italic' }}>{match[2].trim()}</span>
            {match[3] && <span>{match[3]}</span>}
        </span>
    );
}

function AutoFitTimePill({ slot, baseFontPx, isExecSlot, isCompact, theme }) {
    const pillRef = useRef(null);
    const textRef = useRef(null);
    const [fittedPx, setFittedPx] = useState(baseFontPx);

    useLayoutEffect(() => {
        const el = pillRef.current;
        const textEl = textRef.current;
        if (!el || !textEl) return;
        const parent = el.parentElement;
        if (!parent) return;

        // Measure true unwrapped text width at target baseFontPx
        el.style.fontSize = `${baseFontPx.toFixed(1)}px`;
        const maxWidth = parent.clientWidth;
        const padX = Math.max(8, Math.round(baseFontPx * (isCompact ? 0.42 : 0.52)));
        // Use unscaled scrollWidth so measurements match parent.clientWidth regardless of preview zoom scale
        const textWidth = textEl.scrollWidth;
        const availableTextWidth = maxWidth - padX * 2 - 4;

        if (availableTextWidth > 20 && textWidth > availableTextWidth) {
            const ratio = availableTextWidth / textWidth;
            const nextPx = Math.max(10, baseFontPx * ratio);
            el.style.fontSize = `${nextPx.toFixed(1)}px`;
            setFittedPx(nextPx);
        } else {
            setFittedPx(baseFontPx);
        }
    }, [slot, baseFontPx, isCompact, isExecSlot]);

    const padY = Math.max(4, Math.round(fittedPx * (isCompact ? 0.24 : 0.28)));
    const padX = Math.max(8, Math.round(fittedPx * (isCompact ? 0.42 : 0.52)));
    const radius = Math.max(7, Math.round(fittedPx * 0.42));

    return (
        <div
            ref={pillRef}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                maxWidth: '100%',
                boxSizing: 'border-box',
                padding: `${padY}px ${padX}px`,
                borderRadius: `${radius}px`,
                backgroundColor: isExecSlot
                    ? theme.execTimeBg || '#FEF3C7'
                    : theme.timeBg,
                border: isExecSlot
                    ? theme.execTimeBorder || '1px solid #FDE68A'
                    : theme.timeBorder || 'none',
                color: isExecSlot
                    ? theme.execTimeColor || '#0B3E75'
                    : theme.timeColor,
                fontFamily: FONT_BODY,
                fontWeight: 700,
                fontSize: `${fittedPx.toFixed(1)}px`,
                letterSpacing: isExecSlot ? '0px' : '0.015em',
                lineHeight: 1.15,
                whiteSpace: 'nowrap',
                overflow: 'hidden'
            }}
        >
            <span ref={textRef} style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
                {renderScheduleSlotText(slot)}
            </span>
        </div>
    );
}

const SHORT_DAY_MAP = {
    Senin: 'Sen',
    Selasa: 'Sel',
    Rabu: 'Rab',
    Kamis: 'Kam',
    Jumat: 'Jum',
    Sabtu: 'Sab',
    Minggu: 'Min'
};

function formatDayGroupLabel(dayIndices) {
    if (!dayIndices.length) return '';
    // Group consecutive indices into ranges like "Sen - Jum"
    const ranges = [];
    let start = dayIndices[0];
    let prev = dayIndices[0];
    for (let i = 1; i < dayIndices.length; i++) {
        if (dayIndices[i] === prev + 1) {
            prev = dayIndices[i];
        } else {
            ranges.push([start, prev]);
            start = dayIndices[i];
            prev = dayIndices[i];
        }
    }
    ranges.push([start, prev]);

    return ranges
        .map(([s, e]) => {
            const sName = SHORT_DAY_MAP[SCHEDULE_DAYS[s]] || SCHEDULE_DAYS[s];
            const eName = SHORT_DAY_MAP[SCHEDULE_DAYS[e]] || SCHEDULE_DAYS[e];
            if (e - s >= 2) return `${sName}-${eName}`;
            if (e - s === 1) return `${sName}, ${eName}`;
            return sName;
        })
        .join(', ');
}

function getWeeklyCompactEntries(schedule) {
    const slotMap = new Map();
    SCHEDULE_DAYS.forEach((day, idx) => {
        const raw = schedule?.[day];
        if (!raw) return;
        const slots = parseScheduleSlots(raw);
        slots.forEach((slot) => {
            const key = slot.trim();
            if (!key || key === '-') return;
            if (!slotMap.has(key)) {
                slotMap.set(key, []);
            }
            const arr = slotMap.get(key);
            if (!arr.includes(idx)) arr.push(idx);
        });
    });

    return Array.from(slotMap.entries())
        .map(([slot, indices]) => {
            indices.sort((a, b) => a - b);
            return {
                dayLabel: formatDayGroupLabel(indices),
                firstDayIdx: indices[0],
                slot
            };
        })
        .sort((a, b) => a.firstDayIdx - b.firstDayIdx);
}

function getDensityMetrics(count, format, cols) {
    const isSquare = format === 'square';
    const isA4 = format === 'a4';
    const rows = Math.max(1, Math.ceil(count / cols));

    if (isA4) {
        if (cols === 1) {
            const tight = count > 14;
            return {
                cardPadX: 16,
                cardPadY: tight ? 6 : 9,
                avatarSize: tight ? 36 : 44,
                namePx: tight ? 13.5 : 15.5,
                specPx: tight ? 13 : 15,
                timePx: tight ? 11.5 : 13,
                gap: tight ? 8 : 11,
                radius: 12
            };
        }
        if (cols === 2) {
            const veryTight = rows >= 14;
            const tight = rows >= 9;
            return {
                cardPadX: veryTight ? 10 : 14,
                cardPadY: veryTight ? 6 : tight ? 8 : 11,
                avatarSize: veryTight ? 38 : tight ? 46 : 56,
                namePx: veryTight ? 13.5 : tight ? 15 : 17.5,
                specPx: veryTight ? 12.5 : tight ? 13.5 : 15,
                timePx: veryTight ? 11.5 : tight ? 12.5 : 14,
                gap: veryTight ? 7 : tight ? 9 : 12,
                radius: 12
            };
        }
        // A4 3 columns
        return {
            cardPadX: 9,
            cardPadY: 6,
            avatarSize: 36,
            namePx: 12.5,
            specPx: 11.5,
            timePx: 10.5,
            gap: 7,
            radius: 10
        };
    }

    if (cols === 1) {
        if (isSquare) {
            if (count <= 3) {
                return {
                    cardPadX: 24,
                    cardPadY: 20,
                    avatarSize: 92,
                    namePx: 28,
                    specPx: 20,
                    timePx: 20,
                    gap: 18,
                    radius: 20
                };
            }
            if (count <= 5) {
                return {
                    cardPadX: 22,
                    cardPadY: 13,
                    avatarSize: 70,
                    namePx: 23,
                    specPx: 16,
                    timePx: 16,
                    gap: 11,
                    radius: 16
                };
            }
            return {
                cardPadX: 18,
                cardPadY: 9,
                avatarSize: 52,
                namePx: 18,
                specPx: 13,
                timePx: 13.5,
                gap: 8,
                radius: 14
            };
        }
        // Story 1 column
        if (count <= 5) {
            return {
                cardPadX: 28,
                cardPadY: count <= 4 ? 26 : 20,
                avatarSize: count <= 4 ? 116 : 96,
                namePx: count <= 4 ? 32 : 28,
                specPx: count <= 4 ? 22 : 20,
                timePx: count <= 4 ? 23 : 20,
                gap: count <= 4 ? 22 : 16,
                radius: 22
            };
        }
        if (count <= 9) {
            return {
                cardPadX: 24,
                cardPadY: 14,
                avatarSize: 76,
                namePx: 25,
                specPx: 18,
                timePx: 18,
                gap: 12,
                radius: 18
            };
        }
        return {
            cardPadX: 20,
            cardPadY: 10,
            avatarSize: 58,
            namePx: 20,
            specPx: 14.5,
            timePx: 15,
            gap: 9,
            radius: 15
        };
    }

    if (cols === 2) {
        if (isSquare) {
            const tight = rows >= 5;
            return {
                cardPadX: tight ? 14 : 18,
                cardPadY: tight ? 10 : 14,
                avatarSize: tight ? 56 : 68,
                namePx: tight ? 17 : 20,
                specPx: tight ? 13 : 15,
                timePx: tight ? 13 : 15,
                gap: tight ? 10 : 14,
                radius: 16
            };
        }
        // Story 2 columns: 6 to 22 doctors -> 3 to 11 rows
        if (rows <= 5) {
            return {
                cardPadX: 20,
                cardPadY: 18,
                avatarSize: 82,
                namePx: 23,
                specPx: 17,
                timePx: 17,
                gap: 18,
                radius: 18
            };
        }
        if (rows <= 8) {
            return {
                cardPadX: 16,
                cardPadY: 13,
                avatarSize: 66,
                namePx: 19,
                specPx: 14,
                timePx: 15,
                gap: 13,
                radius: 16
            };
        }
        // 9-11 rows (17-22 doctors)
        return {
            cardPadX: 14,
            cardPadY: 10,
            avatarSize: 54,
            namePx: 16.5,
            specPx: 12.5,
            timePx: 13,
            gap: 10,
            radius: 14
        };
    }

    // 3 columns
    if (isSquare) {
        const veryTight = rows >= 6;
        return {
            cardPadX: veryTight ? 10 : 12,
            cardPadY: veryTight ? 7 : 10,
            avatarSize: veryTight ? 42 : 48,
            namePx: veryTight ? 13.5 : 15,
            specPx: veryTight ? 10.5 : 11.5,
            timePx: veryTight ? 11 : 12,
            gap: veryTight ? 8 : 10,
            radius: 12
        };
    }

    // Story 3 columns (> 22 doctors)
    const veryTight = rows >= 11;
    return {
        cardPadX: veryTight ? 10 : 12,
        cardPadY: veryTight ? 8 : 10,
        avatarSize: veryTight ? 46 : 52,
        namePx: veryTight ? 14.5 : 16,
        specPx: veryTight ? 11 : 12,
        timePx: veryTight ? 11.5 : 12.5,
        gap: veryTight ? 8 : 10,
        radius: 13
    };
}

function getPhotoFrameStyle(size, photoStyle) {
    if (photoStyle === 'rounded') {
        return {
            width: `${size}px`,
            height: `${Math.round(size * 1.12)}px`,
            borderRadius: `${Math.max(10, Math.round(size * 0.22))}px`
        };
    }
    if (photoStyle === 'arch') {
        return {
            width: `${size}px`,
            height: `${Math.round(size * 1.16)}px`,
            borderRadius: '9999px 9999px 12px 12px'
        };
    }
    // default: circle
    return {
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px'
    };
}

function analyzeAvatarBounds(imgEl, boxWidth, boxHeight) {
    try {
        const nw = imgEl.naturalWidth;
        const nh = imgEl.naturalHeight;
        if (!nw || !nh) return null;

        const sampleSize = 64;
        const canvas = document.createElement('canvas');
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;

        // Replicate CSS object-fit: cover + object-position: top center
        const boxAspect = boxWidth / boxHeight;
        const imgAspect = nw / nh;
        let sx = 0;
        let sy = 0;
        let sw = nw;
        let sh = nh;
        if (imgAspect > boxAspect) {
            sw = nh * boxAspect;
            sx = (nw - sw) / 2;
        } else {
            sh = nw / boxAspect;
            sy = 0;
        }

        ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, sampleSize, sampleSize);
        const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

        let minX = sampleSize;
        let maxX = -1;
        let minY = sampleSize;
        let maxY = -1;

        for (let y = 0; y < sampleSize; y++) {
            for (let x = 0; x < sampleSize; x++) {
                const idx = (y * sampleSize + x) * 4;
                const r = data[idx];
                const g = data[idx + 1];
                const b = data[idx + 2];
                const a = data[idx + 3];
                // Pixel is part of subject if not transparent and not near-pure-white background
                const isSubject = a > 25 && (r < 244 || g < 244 || b < 244);
                if (isSubject) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxY <= minY || maxX <= minX) return null;

        const minYFrac = minY / sampleSize;
        const maxYFrac = (maxY + 1) / sampleSize;
        const centerXFrac = (minX + maxX + 1) / (2 * sampleSize);

        // Only auto-adjust if there is noticeable excess empty headroom (> 14%)
        if (minYFrac <= 0.14) {
            return { scale: 1, tx: 0, ty: 0 };
        }

        const visibleHeight = Math.max(0.35, maxYFrac - Math.max(0, minYFrac - 0.04));
        const scale = Math.min(2.4, Math.max(1, 1 / visibleHeight));
        const ty = (0.06 - minYFrac * scale) * 100;
        const tx = -(centerXFrac - 0.5) * scale * 100;

        return { scale, tx, ty };
    } catch {
        // Ignore CORS tainted canvas errors and fall back to default framing
        return null;
    }
}

function DoctorAvatar({ src, name, size, photoStyle, photoAdjust, borderColor, bgColor, textColor }) {
    const [failed, setFailed] = useState(false);
    const [autoCrop, setAutoCrop] = useState(null);
    const frameStyle = getPhotoFrameStyle(size, photoStyle);
    const boxWidth = parseInt(frameStyle.width, 10) || size;
    const boxHeight = parseInt(frameStyle.height, 10) || size;

    const handleLoad = (e) => {
        const bounds = analyzeAvatarBounds(e.currentTarget, boxWidth, boxHeight);
        if (bounds) {
            setAutoCrop(bounds);
        }
    };

    if (!src || failed) {
        return (
            <div
                style={{
                    ...frameStyle,
                    border: `3px solid ${borderColor}`,
                    backgroundColor: bgColor,
                    color: textColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: `${Math.max(14, Math.round(size * 0.34))}px`,
                    flexShrink: 0
                }}
            >
                {getDoctorInitials(name)}
            </div>
        );
    }

    const baseScale = autoCrop ? autoCrop.scale : 1;
    const baseTx = autoCrop ? autoCrop.tx : 0;
    const baseTy = autoCrop ? autoCrop.ty : 0;

    const manualZoom = photoAdjust?.zoom ? photoAdjust.zoom / 100 : 1;
    const manualOffsetY = photoAdjust?.offsetY || 0;

    const finalScale = baseScale * manualZoom;
    const finalTx = baseTx;
    const finalTy = baseTy + manualOffsetY;

    return (
        <div
            style={{
                ...frameStyle,
                overflow: 'hidden',
                border: `3px solid ${borderColor}`,
                backgroundColor: '#ffffff',
                flexShrink: 0,
                position: 'relative',
                boxSizing: 'border-box'
            }}
        >
            <img
                src={src}
                alt={name}
                crossOrigin="anonymous"
                onLoad={handleLoad}
                onError={() => setFailed(true)}
                style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'top center',
                    display: 'block',
                    transform:
                        finalScale !== 1 || finalTx !== 0 || finalTy !== 0
                            ? `translate(${finalTx.toFixed(1)}%, ${finalTy.toFixed(1)}%) scale(${finalScale.toFixed(3)})`
                            : 'none',
                    transformOrigin: '50% 0%'
                }}
            />
        </div>
    );
}

export const StoryJadwalCanvas = ({
    doctors = [],
    pinnedBottomDoctors = null,
    selectedDay = 'Senin',
    config,
    canAutoAddSlide = false,
    onOverflowDetected,
    selectedElement = null,
    onSelectElement,
    onCompactSplitChange
}) => {
    const [logoHidden, setLogoHidden] = useState(false);
    const [autoTableScale, setAutoTableScale] = useState(1);
    const [isDraggingDivider, setIsDraggingDivider] = useState(false);
    const [isHoveringDivider, setIsHoveringDivider] = useState(false);
    const canvasRef = useRef(null);
    const headerRef = useRef(null);
    const tableViewportRef = useRef(null);
    const tableInnerRef = useRef(null);
    const gridRef = useRef(null);
    const compactRowRef = useRef(null);
    const lowerBoundRef = useRef(null);

    const isSquare = config.format === 'square';
    const isA4 = config.format === 'a4';
    const { width: targetWidth, height: targetHeight } = getCanvasDimensions(config.format);
    const theme = STORY_JADWAL_THEMES.find((t) => t.id === config.theme) || STORY_JADWAL_THEMES[0];
    const count = doctors.length;
    const cols =
        config.columnMode === 'auto' || !config.columnMode
            ? getGridColumns(count, config.format)
            : Number(config.columnMode);
    const rawMetrics = getDensityMetrics(count, config.format, cols);
    const manualTableScale = (config.tableScale || 100) / 100;
    const effectiveTableScale = manualTableScale * autoTableScale;
    const metrics = {
        cardPadX: Math.max(8, Math.round(rawMetrics.cardPadX * effectiveTableScale)),
        cardPadY: Math.max(5, Math.round(rawMetrics.cardPadY * effectiveTableScale)),
        avatarSize: Math.max(32, Math.round(rawMetrics.avatarSize * effectiveTableScale)),
        namePx: Math.max(11, rawMetrics.namePx * effectiveTableScale),
        specPx: Math.max(9.5, rawMetrics.specPx * effectiveTableScale),
        timePx: Math.max(10, rawMetrics.timePx * effectiveTableScale),
        gap: Math.max(6, Math.round(rawMetrics.gap * effectiveTableScale)),
        radius: Math.max(10, Math.round(rawMetrics.radius * Math.min(1.1, effectiveTableScale)))
    };
    const fontScale = (config.fontScale || 100) / 100;
    const specialtyFontScale = (config.specialtyFontScale || 100) / 100;
    const timeFontScale = (config.timeFontScale || 100) / 100;
    const headerFontScale = (config.headerFontScale || 100) / 100;
    const headerOffsetY = Number(config.headerOffsetY) || 0;
    const tableOffsetY = Number(config.tableOffsetY) || 0;

    // Smart overflow handler:
    // 1) If auto-split is enabled and more slides can be added, keep full font size (autoTableScale = 1) and automatically add +1 slide!
    // 2) Only shrink autoTableScale when auto-split is OFF or max slides are reached, so the table never collides with the footer.
    useEffect(() => {
        const vp = tableViewportRef.current;
        const inner = tableInnerRef.current;
        if (!vp || !inner) return;

        const frameId = requestAnimationFrame(() => {
            if (canAutoAddSlide && autoTableScale < 0.99) {
                setAutoTableScale(1);
                return;
            }

            const availH = vp.clientHeight;
            const actualH = inner.scrollHeight;
            if (availH <= 80 || actualH <= 0) return;

            if (actualH > availH + 2) {
                if (canAutoAddSlide && onOverflowDetected) {
                    onOverflowDetected({ availH, actualH });
                    return;
                }
                const needed = Math.max(
                    config.tableStyle === 'compact-list' ? 0.38 : 0.55,
                    (availH / actualH) * autoTableScale * 0.985
                );
                if (Math.abs(needed - autoTableScale) > 0.01) {
                    setAutoTableScale(needed);
                }
            } else if (autoTableScale < 0.99 && actualH < availH * 0.92) {
                const grown = Math.min(1, (availH / actualH) * autoTableScale * 0.97);
                if (grown - autoTableScale > 0.02) {
                    setAutoTableScale(grown);
                }
            }
        });

        return () => cancelAnimationFrame(frameId);
    }, [
        autoTableScale,
        canAutoAddSlide,
        onOverflowDetected,
        doctors,
        pinnedBottomDoctors,
        cols,
        targetHeight,
        manualTableScale,
        fontScale,
        specialtyFontScale,
        timeFontScale,
        headerFontScale,
        headerOffsetY,
        tableOffsetY,
        config.hospitalSubtitle,
        config.dateSubtitle,
        config.customMessage,
        config.photoStyle,
        config.tableStyle,
        config.compactSplitRatio,
        selectedDay
    ]);

    // Detect if the doctor grid touches/overlaps the header or lower bound (custom message / footer)
    useEffect(() => {
        if (!onOverflowDetected || count <= 1) return;

        let frameId = null;
        const checkCollision = () => {
            const canvasEl = canvasRef.current;
            const headerEl = headerRef.current;
            const gridEl = gridRef.current;
            const lowerEl = lowerBoundRef.current;
            if (!canvasEl || !headerEl || !gridEl || !lowerEl) return;

            const canvasRect = canvasEl.getBoundingClientRect();
            if (!canvasRect.height) return;

            const pxRatio = canvasRect.height / targetHeight;
            const headerRect = headerEl.getBoundingClientRect();
            const gridRect = gridEl.getBoundingClientRect();
            const lowerRect = lowerEl.getBoundingClientRect();

            const topGap = (gridRect.top - headerRect.bottom) / pxRatio;
            const bottomGap = (lowerRect.top - gridRect.bottom) / pxRatio;

            // Trigger auto-slide increment if grid touches header or footer (< 8px canvas margin)
            if (topGap < 8 || bottomGap < 8) {
                onOverflowDetected({ topGap, bottomGap });
            }
        };

        frameId = requestAnimationFrame(() => {
            requestAnimationFrame(checkCollision);
        });

        return () => {
            if (frameId) cancelAnimationFrame(frameId);
        };
    }, [
        onOverflowDetected,
        count,
        cols,
        targetHeight,
        fontScale,
        specialtyFontScale,
        timeFontScale,
        headerFontScale,
        headerOffsetY,
        tableOffsetY,
        config.hospitalSubtitle,
        config.dateSubtitle,
        config.customMessage,
        config.photoStyle,
        config.tableStyle,
        config.compactSplitRatio,
        selectedDay
    ]);

    const isCompactList = config.tableStyle === 'compact-list';
    const canvasPaddingX = isCompactList ? (isA4 ? 16 : 18) : isA4 ? 36 : isSquare ? 44 : 52;
    const canvasPaddingY = isCompactList ? (isA4 ? 22 : isSquare ? 26 : 34) : isA4 ? 28 : isSquare ? 36 : 48;

    const allGroups = groupDoctorsBySpecialty(doctors);
    const regularGroups = allGroups.filter((g) => !isGeneralOrMcuSpecialty(g.specialty));
    const bottomWideGroups = Array.isArray(pinnedBottomDoctors)
        ? groupDoctorsBySpecialty(pinnedBottomDoctors)
        : allGroups.filter((g) => isGeneralOrMcuSpecialty(g.specialty));
    const totalVisibleDoctors = count + (Array.isArray(pinnedBottomDoctors) ? pinnedBottomDoctors.length : 0);

    const getSelectionOutline = (elKey) =>
        selectedElement === elKey
            ? {
                  outline: '4px dashed #3b82f6',
                  outlineOffset: '8px',
                  borderRadius: '14px'
              }
            : {};

    const handleElementClick = (elKey) => (e) => {
        if (!onSelectElement) return;
        e.stopPropagation();
        onSelectElement(elKey);
    };

    return (
        <div
            ref={canvasRef}
            id="story-preview"
            style={{
                width: `${targetWidth}px`,
                height: `${targetHeight}px`,
                padding: `${canvasPaddingY}px ${canvasPaddingX}px`,
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'hidden',
                boxSizing: 'border-box',
                fontFamily: FONT_BODY,
                ...theme.canvasStyle
            }}
        >
            {/* Top Bar + Title combined as Header Area */}
            <div
                ref={headerRef}
                data-editable-box="header"
                onClick={handleElementClick('header')}
                title="Klik untuk edit header (logo, judul, subjudul, ukuran & posisi)"
                style={{
                    flexShrink: 0,
                    position: 'relative',
                    zIndex: 2,
                    cursor: onSelectElement ? 'pointer' : 'default',
                    ...getSelectionOutline('header')
                }}
            >
                {/* Top Bar: Logo */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        paddingLeft: isCompactList ? '14px' : '0px',
                        marginBottom: isSquare ? '10px' : '16px'
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            minHeight: isSquare ? '56px' : '72px'
                        }}
                    >
                        {!logoHidden && (
                            <img
                                key={config.logoUrl || '/asset/logo/logo.png'}
                                src={config.logoUrl || '/asset/logo/logo.png'}
                                alt="Logo"
                                crossOrigin="anonymous"
                                onError={() => setLogoHidden(true)}
                                onLoad={() => setLogoHidden(false)}
                                style={{
                                    height: isSquare ? '64px' : '82px',
                                    maxWidth: '340px',
                                    objectFit: 'contain'
                                }}
                            />
                        )}
                    </div>
                </div>

                {/* Title, Hospital Subtitle, Day Badge & Optional Date */}
                <div
                    style={{
                        textAlign: 'center',
                        marginBottom: isSquare ? '18px' : '24px',
                        transform: `translateY(${headerOffsetY}px)`
                    }}
                >
                    <h1
                        style={{
                            margin: 0,
                            fontFamily: FONT_HEADING,
                            fontWeight: 800,
                            fontSize: `${Math.round((isSquare ? 44 : 54) * headerFontScale)}px`,
                            lineHeight: 1.1,
                            letterSpacing: '0.02em',
                            textTransform: 'uppercase'
                        }}
                    >
                        {config.headerTitle || 'JADWAL PRAKTEK DOKTER'}
                    </h1>
                    {config.hospitalSubtitle && (
                        <p
                            style={{
                                margin: '6px 0 0',
                                fontFamily: FONT_HEADING,
                                fontWeight: 700,
                                fontSize: `${Math.round((isSquare ? 26 : 32) * headerFontScale)}px`,
                                letterSpacing: '0.04em',
                                color: theme.subtitleColor
                            }}
                        >
                            {config.hospitalSubtitle}
                        </p>
                    )}
                    <div style={{ marginTop: isSquare ? '10px' : '14px', display: 'flex', justifyContent: 'center' }}>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: theme.badgeBg,
                                color: theme.badgeColor,
                                padding: isSquare ? '10px 26px' : '12px 34px',
                                borderRadius: '9999px',
                                fontFamily: FONT_HEADING,
                                fontWeight: 800,
                                fontSize: `${Math.round((isSquare ? 21 : 25) * headerFontScale)}px`,
                                lineHeight: 1,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase'
                            }}
                        >
                            {config.dayBadgeText?.trim()
                                ? config.dayBadgeText
                                : isA4
                                  ? 'SENIN - MINGGU'
                                  : selectedDay}
                        </div>
                    </div>
                    {config.dateSubtitle && (
                        <p
                            style={{
                                margin: '8px 0 0',
                                fontFamily: FONT_BODY,
                                fontWeight: 600,
                                fontSize: `${Math.round((isSquare ? 22 : 26) * headerFontScale)}px`,
                                letterSpacing: '0.01em',
                                color: theme.subtitleColor
                            }}
                        >
                            {config.dateSubtitle}
                        </p>
                    )}
                </div>
            </div>

            {/* Adaptive Grouped-by-Specialty Tables + Non-Overlapping Dokter Umum & MCU */}
            <div
                ref={tableViewportRef}
                style={{
                    flex: '1 1 auto',
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    position: 'relative',
                    zIndex: 1
                }}
            >
                <div
                    ref={tableInnerRef}
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: '1 0 auto',
                        justifyContent:
                            count <= 6 && bottomWideGroups.length === 0 ? 'center' : 'flex-start',
                        paddingTop: `${Math.max(0, tableOffsetY)}px`,
                        marginTop: `${Math.min(0, tableOffsetY)}px`,
                        boxSizing: 'border-box',
                        width: '100%'
                    }}
                >
                {totalVisibleDoctors === 0 ? (
                    <div
                        style={{
                            textAlign: 'center',
                            opacity: 0.6,
                            fontSize: '34px',
                            fontWeight: 700,
                            padding: '48px 24px'
                        }}
                    >
                        SILAKAN PILIH DOKTER UNTUK HARI {selectedDay.toUpperCase()}
                    </div>
                ) : config.tableStyle === 'compact-list' ? (() => {
                    const listCols =
                        config.columnMode === 'auto' || !config.columnMode
                            ? allGroups.length <= 1 && count <= 8
                                ? 1
                                : 2
                            : Math.min(3, Math.max(1, Number(config.columnMode)));

                    // Smart column assignment:
                    // Keep each specialty group intact; place shorter-name specialties on the left
                    // and longer-name specialties on the right, balanced by vertical height,
                    // with dynamic column widths so the divider shifts naturally instead of staying 50/50.
                    const listBuckets = Array.from({ length: listCols }, () => []);
                    const colFlexWeights = Array.from({ length: listCols }, () => 1);
                    if (listCols === 1) {
                        listBuckets[0] = allGroups;
                    } else {
                        const groupMeta = allGroups.map((g, origIdx) => {
                            let maxNameLen = 0;
                            let docLines = 0;
                            g.doctors.forEach((doc) => {
                                const nameLen = String(doc.name || '').trim().length;
                                if (nameLen > maxNameLen) maxNameLen = nameLen;
                                const slots = parseScheduleSlots(doc.schedule?.[selectedDay] || '-');
                                const extraWrap = nameLen > 54 ? 0.6 : 0;
                                docLines += Math.max(1, slots.length) + extraWrap;
                            });
                            const headingLen = String(g.specialty || '').trim().length;
                            const widthScore = Math.max(maxNameLen, Math.round(headingLen * 0.72));
                            return {
                                group: g,
                                origIdx,
                                widthScore,
                                weight: 1.3 + docLines
                            };
                        });

                        // Sort specialty groups by shortest doctor name -> longest doctor name
                        const sortedByWidth = [...groupMeta].sort(
                            (a, b) => a.widthScore - b.widthScore || a.origIdx - b.origIdx
                        );
                        const totalWeight = sortedByWidth.reduce((sum, item) => sum + item.weight, 0);

                        if (listCols === 2 && sortedByWidth.length >= 2) {
                            let bestSplit = 1;
                            let bestDiff = Infinity;
                            let running = 0;
                            for (let i = 0; i < sortedByWidth.length - 1; i++) {
                                running += sortedByWidth[i].weight;
                                const diff = Math.abs(running - (totalWeight - running));
                                if (diff < bestDiff) {
                                    bestDiff = diff;
                                    bestSplit = i + 1;
                                }
                            }
                            listBuckets[0] = sortedByWidth
                                .slice(0, bestSplit)
                                .sort((a, b) => a.origIdx - b.origIdx)
                                .map((item) => item.group);
                            listBuckets[1] = sortedByWidth
                                .slice(bestSplit)
                                .sort((a, b) => a.origIdx - b.origIdx)
                                .map((item) => item.group);
                        } else {
                            const targetPerCol = totalWeight / listCols;
                            const tempBuckets = Array.from({ length: listCols }, () => []);
                            let colIdx = 0;
                            let running = 0;
                            sortedByWidth.forEach((item) => {
                                if (
                                    colIdx < listCols - 1 &&
                                    tempBuckets[colIdx].length > 0 &&
                                    running + item.weight * 0.5 > targetPerCol
                                ) {
                                    colIdx += 1;
                                    running = 0;
                                }
                                tempBuckets[colIdx].push(item);
                                running += item.weight;
                            });
                            tempBuckets.forEach((bucket, idx) => {
                                listBuckets[idx] = bucket
                                    .sort((a, b) => a.origIdx - b.origIdx)
                                    .map((item) => item.group);
                            });
                        }

                        // Compute proportional column widths from each column's peak content width
                        const rawNeeds = listBuckets.map((colGroups) => {
                            if (!colGroups.length) return 30;
                            let peakRow = 0;
                            colGroups.forEach((g) => {
                                const headingNeed = String(g.specialty || '').trim().length * 0.95;
                                if (headingNeed > peakRow) peakRow = headingNeed;
                                g.doctors.forEach((doc) => {
                                    const nameLen = String(doc.name || '').trim().length;
                                    const slots = parseScheduleSlots(doc.schedule?.[selectedDay] || '-');
                                    const maxTimeLen = slots.reduce((m, s) => {
                                        const clean = String(s).replace(/\([^)]*executive[^)]*\)/i, '').trim();
                                        const withTz = /\b(wit|wib|wita)\b/i.test(clean)
                                            ? clean.length
                                            : clean.length + 4;
                                        return Math.max(m, withTz);
                                    }, 14);
                                    const rowNeed = nameLen + maxTimeLen * 0.85 + 3;
                                    if (rowNeed > peakRow) peakRow = rowNeed;
                                });
                            });
                            return Math.max(28, peakRow);
                        });

                        const sumNeeds = rawNeeds.reduce((a, b) => a + b, 0) || 1;
                        if (listCols === 2) {
                            const hasManualSplit =
                                typeof config.compactSplitRatio === 'number' &&
                                !Number.isNaN(config.compactSplitRatio);
                            const leftPct = hasManualSplit
                                ? Math.max(25, Math.min(75, config.compactSplitRatio))
                                : Number((Math.max(0.33, Math.min(0.52, rawNeeds[0] / sumNeeds)) * 100).toFixed(2));
                            colFlexWeights[0] = leftPct;
                            colFlexWeights[1] = Number((100 - leftPct).toFixed(2));
                        } else {
                            rawNeeds.forEach((n, idx) => {
                                const ratio = Math.max(0.24, Math.min(0.48, n / sumNeeds));
                                colFlexWeights[idx] = Number((ratio * 100).toFixed(2));
                            });
                        }
                    }

                    const handleDividerPointerDown = (e) => {
                        if (!onCompactSplitChange || listCols !== 2) return;
                        e.stopPropagation();
                        e.preventDefault();
                        const rowEl = compactRowRef.current;
                        if (!rowEl) return;

                        setIsDraggingDivider(true);
                        const updateFromClientX = (clientX) => {
                            const rect = rowEl.getBoundingClientRect();
                            if (!rect.width) return;
                            const rawPct = ((clientX - rect.left) / rect.width) * 100;
                            const clamped = Math.max(25, Math.min(75, Math.round(rawPct * 2) / 2));
                            onCompactSplitChange(clamped);
                        };

                        updateFromClientX(e.clientX);

                        const handleMove = (ev) => {
                            ev.preventDefault();
                            updateFromClientX(ev.clientX);
                        };
                        const handleUp = () => {
                            setIsDraggingDivider(false);
                            window.removeEventListener('pointermove', handleMove);
                            window.removeEventListener('pointerup', handleUp);
                            window.removeEventListener('pointercancel', handleUp);
                        };

                        window.addEventListener('pointermove', handleMove);
                        window.addEventListener('pointerup', handleUp);
                        window.addEventListener('pointercancel', handleUp);
                    };

                    // Clean editorial font sizing scaled by sliders & autoTableScale so ALL doctors fit cleanly on Slide 1
                    const baseListScale = effectiveTableScale * (listCols === 3 ? 0.82 : listCols === 1 ? 1.12 : 1);
                    const specPx = Math.max(9.5, 18.5 * baseListScale * (specialtyFontScale * 0.85));
                    const docNamePx = Math.max(9, 16 * baseListScale * (fontScale * 0.85));
                    const timePx = Math.max(9, 15 * baseListScale * (timeFontScale * 0.8));
                    const headingColor = theme.groupHeaderColor || '#FDE68A';
                    const listDividerColor = theme.rowDivider || 'rgba(255, 255, 255, 0.18)';

                    const formatWitTime = (slot) => {
                        const trimmed = String(slot || '').trim();
                        if (!trimmed || trimmed === '-') return '-';
                        const execMatch = trimmed.match(/^(.*?)(\s*\([^)]*executive[^)]*\))$/i);
                        if (execMatch) {
                            const timePart = execMatch[1].trim();
                            const hasTz = /\b(wit|wib|wita)\b/i.test(timePart);
                            return (
                                <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                    <span style={{ whiteSpace: 'nowrap' }}>
                                        {hasTz ? timePart : `${timePart} WIT`}
                                    </span>
                                    <span
                                        style={{
                                            fontStyle: 'italic',
                                            fontWeight: 600,
                                            fontSize: '0.84em',
                                            color: theme.execTimeColor || '#0B3E75',
                                            backgroundColor: theme.execTimeBg || '#FEF3C7',
                                            border: theme.execTimeBorder || '1px solid #FDE68A',
                                            padding: '1px 6px',
                                            borderRadius: '4px',
                                            marginTop: '1px',
                                            whiteSpace: 'nowrap'
                                        }}
                                    >
                                        {execMatch[2].trim()}
                                    </span>
                                </span>
                            );
                        }
                        const hasTz = /\b(wit|wib|wita)\b/i.test(trimmed);
                        return hasTz ? trimmed : `${trimmed} WIT`;
                    };

                    return (
                        <div
                            ref={gridRef}
                            data-editable-box="table"
                            onClick={handleElementClick('table')}
                            title="Klik untuk edit gaya tabel, font & posisi"
                            style={{
                                width: '100%',
                                borderRadius: '18px',
                                padding: `${Math.max(12, Math.round(16 * baseListScale))}px ${Math.max(12, Math.round(16 * baseListScale))}px`,
                                boxSizing: 'border-box',
                                cursor: onSelectElement ? 'pointer' : 'default',
                                ...theme.cardStyle,
                                ...getSelectionOutline('table')
                            }}
                        >
                            <div
                                ref={compactRowRef}
                                style={{
                                    display: 'flex',
                                    alignItems: 'stretch',
                                    width: '100%'
                                }}
                            >
                                {listBuckets.map((colGroups, colIdx) => {
                                    const useDraggableDivider = listCols === 2 && colIdx === 1;
                                    const sidePad = Math.max(6, Math.round(9 * baseListScale));
                                    return (
                                        <Fragment key={colIdx}>
                                            {useDraggableDivider && (
                                                <div
                                                    onPointerDown={handleDividerPointerDown}
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                    onClick={(e) => e.stopPropagation()}
                                                    onDoubleClick={(e) => {
                                                        e.stopPropagation();
                                                        if (onCompactSplitChange) onCompactSplitChange(null);
                                                    }}
                                                    onMouseEnter={() => setIsHoveringDivider(true)}
                                                    onMouseLeave={() => setIsHoveringDivider(false)}
                                                    title="Geser kiri/kanan untuk atur lebar kolom (klik 2x untuk reset otomatis)"
                                                    style={{
                                                        width: '14px',
                                                        flexShrink: 0,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        position: 'relative',
                                                        cursor: onCompactSplitChange ? 'col-resize' : 'default',
                                                        userSelect: 'none',
                                                        touchAction: 'none'
                                                    }}
                                                >
                                                    {/* Crisp vertical divider line (exported to PNG) */}
                                                    <div
                                                        style={{
                                                            width: isDraggingDivider || isHoveringDivider ? '3px' : '1.5px',
                                                            height: '100%',
                                                            backgroundColor: isDraggingDivider
                                                                ? '#FDE68A'
                                                                : isHoveringDivider
                                                                  ? 'rgba(253, 230, 138, 0.75)'
                                                                  : listDividerColor,
                                                            borderRadius: '2px',
                                                            transition: 'width 0.12s ease, background-color 0.12s ease'
                                                        }}
                                                    />
                                                    {/* Interactive grab pill + live percentage badge (hidden on PNG export) */}
                                                    {(isHoveringDivider || isDraggingDivider) && onCompactSplitChange && (
                                                        <div
                                                            data-export-ignore="true"
                                                            style={{
                                                                position: 'absolute',
                                                                top: '50%',
                                                                left: '50%',
                                                                transform: 'translate(-50%, -50%)',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                alignItems: 'center',
                                                                gap: '6px',
                                                                pointerEvents: 'none',
                                                                zIndex: 5
                                                            }}
                                                        >
                                                            <div
                                                                style={{
                                                                    width: '12px',
                                                                    height: '52px',
                                                                    borderRadius: '9999px',
                                                                    backgroundColor: '#FDE68A',
                                                                    border: '2px solid #0B3E75',
                                                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
                                                                    display: 'flex',
                                                                    flexDirection: 'column',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    gap: '3px'
                                                                }}
                                                            >
                                                                <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#0B3E75' }} />
                                                                <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#0B3E75' }} />
                                                                <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#0B3E75' }} />
                                                            </div>
                                                            {isDraggingDivider && (
                                                                <div
                                                                    style={{
                                                                        backgroundColor: '#0B3E75',
                                                                        color: '#FDE68A',
                                                                        border: '1px solid #FDE68A',
                                                                        borderRadius: '9999px',
                                                                        padding: '3px 10px',
                                                                        fontSize: '14px',
                                                                        fontWeight: 700,
                                                                        whiteSpace: 'nowrap',
                                                                        boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
                                                                    }}
                                                                >
                                                                    {Math.round(colFlexWeights[0])}% | {Math.round(colFlexWeights[1])}%
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                            <div
                                                style={{
                                                    flex: `${colFlexWeights[colIdx]} 1 0`,
                                                    minWidth: 0,
                                                    paddingLeft:
                                                        colIdx > 0
                                                            ? `${useDraggableDivider ? sidePad : Math.max(12, Math.round(18 * baseListScale))}px`
                                                            : '0px',
                                                    paddingRight:
                                                        colIdx < listBuckets.length - 1
                                                            ? `${listCols === 2 ? sidePad : Math.max(12, Math.round(18 * baseListScale))}px`
                                                            : '0px',
                                                    borderLeft:
                                                        colIdx > 0 && !useDraggableDivider
                                                            ? `1.5px solid ${listDividerColor}`
                                                            : 'none',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: `${Math.max(6, Math.round(10 * baseListScale))}px`
                                                }}
                                            >
                                        {colGroups.map((group, gIdx) => (
                                            <div
                                                key={group.specialty}
                                                style={{
                                                    width: '100%',
                                                    borderTop: gIdx > 0 ? `1px solid ${listDividerColor}` : 'none',
                                                    paddingTop:
                                                        gIdx > 0
                                                            ? `${Math.max(8, Math.round(11 * baseListScale))}px`
                                                            : '0px'
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        fontFamily: FONT_HEADING,
                                                        fontWeight: 800,
                                                        fontSize: `${specPx.toFixed(1)}px`,
                                                        color: headingColor,
                                                        lineHeight: 1.22,
                                                        marginBottom: `${Math.max(2, Math.round(4 * baseListScale))}px`,
                                                        textAlign: 'left'
                                                    }}
                                                >
                                                    {group.specialty}
                                                </div>
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        gap: `${Math.max(2, Math.round(3.5 * baseListScale))}px`
                                                    }}
                                                >
                                                    {group.doctors.map((doc) => {
                                                        const slots = parseScheduleSlots(
                                                            doc.schedule?.[selectedDay] || '-'
                                                        );
                                                        return (
                                                            <div
                                                                key={doc.id}
                                                                onClick={(e) => {
                                                                    if (!onSelectElement) return;
                                                                    e.stopPropagation();
                                                                    onSelectElement('table', doc.id);
                                                                }}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'flex-start',
                                                                    justifyContent: 'space-between',
                                                                    gap: '6px',
                                                                    width: '100%',
                                                                    cursor: onSelectElement ? 'pointer' : 'default'
                                                                }}
                                                            >
                                                                <span
                                                                    style={{
                                                                        fontFamily: FONT_BODY,
                                                                        fontWeight: 500,
                                                                        fontSize: `${docNamePx.toFixed(1)}px`,
                                                                        color: theme.nameColor || '#ffffff',
                                                                        lineHeight: 1.25,
                                                                        textAlign: 'left',
                                                                        flex: '1 1 auto',
                                                                        minWidth: 0,
                                                                        wordBreak: 'break-word'
                                                                    }}
                                                                >
                                                                    {doc.name}
                                                                </span>
                                                                <div
                                                                    style={{
                                                                        display: 'flex',
                                                                        flexDirection: 'column',
                                                                        alignItems: 'flex-end',
                                                                        gap: '2px',
                                                                        flexShrink: 0,
                                                                        fontFamily: FONT_BODY,
                                                                        fontWeight: 500,
                                                                        fontSize: `${timePx.toFixed(1)}px`,
                                                                        color: theme.timeColor || '#F8FAFC',
                                                                        lineHeight: 1.25,
                                                                        textAlign: 'right'
                                                                    }}
                                                                >
                                                                    {slots.map((slot, sIdx) => (
                                                                        <div key={sIdx} style={{ whiteSpace: 'nowrap' }}>
                                                                            {formatWitTime(slot)}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                            </div>
                                        </Fragment>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })() : (() => {
                    const effectiveCols = Math.min(cols, Math.max(1, regularGroups.length));

                    // Distribute regular specialty tables evenly across columns by estimated visual weight
                    const columnBuckets = Array.from({ length: effectiveCols }, () => ({
                        weight: 0,
                        groups: []
                    }));
                    regularGroups.forEach((group) => {
                        let shortestIdx = 0;
                        for (let i = 1; i < columnBuckets.length; i++) {
                            if (columnBuckets[i].weight < columnBuckets[shortestIdx].weight) {
                                shortestIdx = i;
                            }
                        }
                        columnBuckets[shortestIdx].groups.push(group);
                        // Header weight (~0.65) + each doctor row (1.0)
                        columnBuckets[shortestIdx].weight += 0.65 + group.doctors.length;
                    });

                    return (
                        <div
                            ref={gridRef}
                            data-editable-box="table"
                            onClick={handleElementClick('table')}
                            title="Klik untuk edit font, kolom & posisi tabel dokter"
                            style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: `${metrics.gap}px`,
                                width: '100%',
                                cursor: onSelectElement ? 'pointer' : 'default',
                                ...getSelectionOutline('table')
                            }}
                        >
                            {regularGroups.length > 0 &&
                                columnBuckets.map((bucket, colIdx) => (
                                    <div
                                        key={colIdx}
                                        style={{
                                            flex: '1 1 0',
                                            minWidth: 0,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: `${metrics.gap}px`
                                        }}
                                    >
                                        {bucket.groups.map((group) => (
                                            <div
                                                key={group.specialty}
                                                style={{
                                                    borderRadius: `${metrics.radius}px`,
                                                    overflow: 'hidden',
                                                    boxSizing: 'border-box',
                                                    width: '100%',
                                                    ...theme.cardStyle
                                                }}
                                            >
                                                {/* Specialty Table Header */}
                                                <div
                                                    style={{
                                                        padding: `${Math.max(6, Math.round(metrics.cardPadY * 0.65))}px ${metrics.cardPadX}px`,
                                                        backgroundColor: theme.groupHeaderBg,
                                                        borderBottom: `1px solid ${theme.rowDivider}`,
                                                        fontFamily: FONT_HEADING,
                                                        fontWeight: 800,
                                                        fontSize: `${(metrics.specPx * specialtyFontScale).toFixed(1)}px`,
                                                        lineHeight: 1.2,
                                                        letterSpacing: '0.03em',
                                                        textTransform: 'uppercase',
                                                        color: theme.groupHeaderColor,
                                                        textAlign: 'left'
                                                    }}
                                                >
                                                    {group.specialty}
                                                </div>

                                                {/* Doctors in this Specialty */}
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    {group.doctors.map((doc, docIdx) => {
                                                        const jamPraktek = doc.schedule?.[selectedDay] || '-';
                                                        return (
                                                            <div
                                                                key={doc.id}
                                                                onClick={(e) => {
                                                                    if (!onSelectElement) return;
                                                                    e.stopPropagation();
                                                                    onSelectElement('table', doc.id);
                                                                }}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: `${effectiveCols === 3 ? 10 : 14}px`,
                                                                    padding: `${metrics.cardPadY}px ${metrics.cardPadX}px`,
                                                                    borderTop:
                                                                        docIdx > 0
                                                                            ? `1px solid ${theme.rowDivider}`
                                                                            : 'none',
                                                                    boxSizing: 'border-box',
                                                                    minWidth: 0,
                                                                    cursor: onSelectElement ? 'pointer' : 'default'
                                                                }}
                                                            >
                                                                <DoctorAvatar
                                                                    src={doc.image_url}
                                                                    name={doc.name}
                                                                    size={metrics.avatarSize}
                                                                    photoStyle={config.photoStyle}
                                                                    photoAdjust={doc.photoAdjust}
                                                                    borderColor={theme.avatarBorder}
                                                                    bgColor={theme.avatarBg}
                                                                    textColor={theme.avatarText}
                                                                />
                                                                <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                                                                    <div
                                                                        style={{
                                                                            fontFamily: FONT_HEADING,
                                                                            fontWeight: 700,
                                                                            color: theme.nameColor,
                                                                            fontSize: `${(metrics.namePx * fontScale).toFixed(1)}px`,
                                                                            lineHeight: 1.2,
                                                                            letterSpacing: '-0.01em',
                                                                            wordBreak: 'break-word'
                                                                        }}
                                                                    >
                                                                        {doc.name}
                                                                    </div>
                                                                    <div
                                                                        style={{
                                                                            display: 'flex',
                                                                            flexDirection: 'column',
                                                                            alignItems: 'flex-start',
                                                                            gap: '4px',
                                                                            marginTop: `${effectiveCols === 3 ? 4 : 6}px`,
                                                                            width: '100%',
                                                                            minWidth: 0
                                                                        }}
                                                                    >
                                                                        {isA4
                                                                            ? getWeeklyCompactEntries(doc.schedule).map(
                                                                                  (entry, eIdx) => {
                                                                                      const isExecSlot = entry.slot
                                                                                          .toLowerCase()
                                                                                          .includes('executive');
                                                                                      return (
                                                                                          <AutoFitTimePill
                                                                                              key={eIdx}
                                                                                              slot={`${entry.dayLabel}: ${entry.slot}`}
                                                                                              baseFontPx={
                                                                                                  metrics.timePx *
                                                                                                  timeFontScale *
                                                                                                  (isExecSlot ? 0.92 : 1)
                                                                                              }
                                                                                              isExecSlot={isExecSlot}
                                                                                              isCompact={effectiveCols >= 2}
                                                                                              theme={theme}
                                                                                          />
                                                                                      );
                                                                                  }
                                                                              )
                                                                            : parseScheduleSlots(jamPraktek).map(
                                                                                  (slot, sIdx) => {
                                                                                      const isExecSlot = slot
                                                                                          .toLowerCase()
                                                                                          .includes('executive');
                                                                                      return (
                                                                                          <AutoFitTimePill
                                                                                              key={sIdx}
                                                                                              slot={slot}
                                                                                              baseFontPx={
                                                                                                  metrics.timePx *
                                                                                                  timeFontScale *
                                                                                                  (isExecSlot ? 0.9 : 1)
                                                                                              }
                                                                                              isExecSlot={isExecSlot}
                                                                                              isCompact={effectiveCols === 3}
                                                                                              theme={theme}
                                                                                          />
                                                                                      );
                                                                                  }
                                                                              )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                        </div>
                    );
                })()}

                {/* Full-width Bottom Tables for Dokter Umum & Medical Check Up (normal flow + marginTop:auto so it NEVER overlaps cards above) */}
                {bottomWideGroups.length > 0 && (
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: `${metrics.gap}px`,
                            marginTop: 'auto',
                            paddingTop: `${Math.max(16, metrics.gap)}px`,
                            flexShrink: 0
                        }}
                    >
                        {bottomWideGroups.map((group) => {
                            const wideCols = Math.min(group.doctors.length, Math.max(1, cols));
                            return (
                                <div
                                    key={group.specialty}
                                    style={{
                                        borderRadius: `${metrics.radius}px`,
                                        overflow: 'hidden',
                                        boxSizing: 'border-box',
                                        width: '100%',
                                        ...theme.cardStyle
                                    }}
                                >
                                    <div
                                        style={{
                                            padding: `${Math.max(6, Math.round(metrics.cardPadY * 0.65))}px ${metrics.cardPadX}px`,
                                            backgroundColor: theme.groupHeaderBg,
                                            borderBottom: `1px solid ${theme.rowDivider}`,
                                            fontFamily: FONT_HEADING,
                                            fontWeight: 800,
                                            fontSize: `${(metrics.specPx * specialtyFontScale).toFixed(1)}px`,
                                            lineHeight: 1.2,
                                            letterSpacing: '0.03em',
                                            textTransform: 'uppercase',
                                            color: theme.groupHeaderColor,
                                            textAlign: 'left'
                                        }}
                                    >
                                        {group.specialty}
                                    </div>
                                    <div
                                        style={{
                                            display: 'grid',
                                            gridTemplateColumns: `repeat(${wideCols}, minmax(0, 1fr))`
                                        }}
                                    >
                                        {group.doctors.map((doc, docIdx) => {
                                            const jamPraktek = doc.schedule?.[selectedDay] || '-';
                                            return (
                                                <div
                                                    key={doc.id}
                                                    onClick={(e) => {
                                                        if (!onSelectElement) return;
                                                        e.stopPropagation();
                                                        onSelectElement('table', doc.id);
                                                    }}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '14px',
                                                        padding: `${metrics.cardPadY}px ${metrics.cardPadX}px`,
                                                        borderLeft:
                                                            wideCols > 1 && docIdx % wideCols !== 0
                                                                ? `1px solid ${theme.rowDivider}`
                                                                : 'none',
                                                        borderTop:
                                                            docIdx >= wideCols
                                                                ? `1px solid ${theme.rowDivider}`
                                                                : 'none',
                                                        boxSizing: 'border-box',
                                                        minWidth: 0,
                                                        cursor: onSelectElement ? 'pointer' : 'default'
                                                    }}
                                                >
                                                    <DoctorAvatar
                                                        src={doc.image_url}
                                                        name={doc.name}
                                                        size={metrics.avatarSize}
                                                        photoStyle={config.photoStyle}
                                                        photoAdjust={doc.photoAdjust}
                                                        borderColor={theme.avatarBorder}
                                                        bgColor={theme.avatarBg}
                                                        textColor={theme.avatarText}
                                                    />
                                                    <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                                                        <div
                                                            style={{
                                                                fontFamily: FONT_HEADING,
                                                                fontWeight: 700,
                                                                color: theme.nameColor,
                                                                fontSize: `${(metrics.namePx * fontScale).toFixed(1)}px`,
                                                                lineHeight: 1.2,
                                                                letterSpacing: '-0.01em',
                                                                wordBreak: 'break-word'
                                                            }}
                                                        >
                                                            {doc.name}
                                                        </div>
                                                        <div
                                                            style={{
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                alignItems: 'flex-start',
                                                                gap: '4px',
                                                                marginTop: '6px',
                                                                width: '100%',
                                                                minWidth: 0
                                                            }}
                                                        >
                                                            {isA4
                                                                ? getWeeklyCompactEntries(doc.schedule).map(
                                                                      (entry, eIdx) => {
                                                                          const isExecSlot = entry.slot
                                                                              .toLowerCase()
                                                                              .includes('executive');
                                                                          return (
                                                                              <AutoFitTimePill
                                                                                  key={eIdx}
                                                                                  slot={`${entry.dayLabel}: ${entry.slot}`}
                                                                                  baseFontPx={
                                                                                      metrics.timePx *
                                                                                      timeFontScale *
                                                                                      (isExecSlot ? 0.92 : 1)
                                                                                  }
                                                                                  isExecSlot={isExecSlot}
                                                                                  isCompact={false}
                                                                                  theme={theme}
                                                                              />
                                                                          );
                                                                      }
                                                                  )
                                                                : parseScheduleSlots(jamPraktek).map((slot, sIdx) => {
                                                                      const isExecSlot = slot
                                                                          .toLowerCase()
                                                                          .includes('executive');
                                                                      return (
                                                                          <AutoFitTimePill
                                                                              key={sIdx}
                                                                              slot={slot}
                                                                              baseFontPx={
                                                                                  metrics.timePx *
                                                                                  timeFontScale *
                                                                                  (isExecSlot ? 0.9 : 1)
                                                                              }
                                                                              isExecSlot={isExecSlot}
                                                                              isCompact={false}
                                                                              theme={theme}
                                                                          />
                                                                      );
                                                                  })}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                </div>
            </div>

            {/* Lower Bound Wrapper (Custom Message + Footer) */}
            <div ref={lowerBoundRef} style={{ flexShrink: 0, position: 'relative', zIndex: 2 }}>
                {/* Optional Custom Message */}
                {config.customMessage && (
                    <div
                        data-editable-box="message"
                        onClick={handleElementClick('message')}
                        title="Klik untuk edit pesan tambahan"
                        style={{
                            textAlign: 'center',
                            marginTop: isSquare ? '14px' : '20px',
                            padding: isSquare ? '10px 20px' : '14px 28px',
                            borderRadius: '14px',
                            backgroundColor: theme.badgeBg,
                            fontWeight: 600,
                            fontSize: `${Math.round((isSquare ? 20 : 24) * Math.min(1.15, Math.max(0.85, fontScale)))}px`,
                            lineHeight: 1.35,
                            cursor: onSelectElement ? 'pointer' : 'default',
                            ...getSelectionOutline('message')
                        }}
                    >
                        {config.customMessage}
                    </div>
                )}

                {/* Footer */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: isSquare ? '12px' : '18px',
                        padding:
                            config.theme === 'solid-white' || String(config.theme).startsWith('white-dots')
                                ? '4px 0 0'
                                : '8px 14px',
                        borderRadius:
                            config.theme === 'solid-white' || String(config.theme).startsWith('white-dots')
                                ? '0px'
                                : '14px',
                        backgroundColor:
                            config.theme === 'solid-white' || String(config.theme).startsWith('white-dots')
                                ? 'transparent'
                                : 'rgba(255, 255, 255, 0.94)'
                    }}
                >
                    <img
                        src="/asset/logo/footer2.png"
                        alt="RSU Siloam Ambon Footer"
                        crossOrigin="anonymous"
                        style={{
                            width: '100%',
                            height: 'auto',
                            display: 'block',
                            objectFit: 'contain'
                        }}
                    />
                </div>
            </div>
        </div>
    );
};
