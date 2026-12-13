import { useState, useRef, useEffect } from 'react';
import '@fontsource/aileron/400.css';
import '@fontsource/aileron/600.css';
import '@fontsource/aileron/700.css';
import '@fontsource/aileron/800.css';
import { getDoctorInitials } from '../../utils/imageHelper';
import { STORY_JADWAL_THEMES } from '../StoryJadwal/storyJadwalConfig';
import { STORY_UPDATE_FORMATS, buildCompactWeeklyEntries } from './storyUpdateUtils';

const FONT_HEADING = "'Aileron', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const FONT_BODY = "'Helvetica Neue', 'Aileron', Helvetica, Arial, sans-serif";

function getPhotoFrameStyle(size, photoStyle) {
    if (photoStyle === 'rounded') {
        return {
            width: `${size}px`,
            height: `${Math.round(size * 1.12)}px`,
            borderRadius: `${Math.max(10, Math.round(size * 0.2))}px`
        };
    }
    if (photoStyle === 'arch') {
        return {
            width: `${size}px`,
            height: `${Math.round(size * 1.16)}px`,
            borderRadius: '9999px 9999px 12px 12px'
        };
    }
    return {
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px'
    };
}

function UpdateDoctorAvatar({ src, name, size, photoStyle, borderColor, bgColor, textColor }) {
    const [failed, setFailed] = useState(false);
    const frameStyle = getPhotoFrameStyle(size, photoStyle);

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
                    fontSize: `${Math.max(16, Math.round(size * 0.34))}px`,
                    flexShrink: 0,
                    boxSizing: 'border-box'
                }}
            >
                {getDoctorInitials(name)}
            </div>
        );
    }

    return (
        <div
            style={{
                ...frameStyle,
                overflow: 'hidden',
                border: `3px solid ${borderColor}`,
                backgroundColor: '#ffffff',
                flexShrink: 0,
                boxSizing: 'border-box'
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

export const StoryUpdateCanvas = ({
    doctors = [],
    doctorNotes = {},
    config,
    selectedElement = null,
    onSelectElement,
    onHeaderOffsetChange
}) => {
    const [logoHidden, setLogoHidden] = useState(false);
    const [autoScale, setAutoScale] = useState(1);
    const [isDraggingHeader, setIsDraggingHeader] = useState(false);
    const [isHoveringHeader, setIsHoveringHeader] = useState(false);
    const [isDraggingAnnouncement, setIsDraggingAnnouncement] = useState(false);
    const [isHoveringAnnouncement, setIsHoveringAnnouncement] = useState(false);
    const canvasRef = useRef(null);
    const viewportRef = useRef(null);
    const contentRef = useRef(null);

    const dims = STORY_UPDATE_FORMATS[config.format] || STORY_UPDATE_FORMATS.story;
    const isSquare = config.format === 'square';
    const isPortrait = config.format === 'portrait';
    const theme = STORY_JADWAL_THEMES.find((t) => t.id === config.theme) || STORY_JADWAL_THEMES[4];
    const isLightCanvas =
        config.theme === 'white-dots' ||
        config.theme === 'white-dots-white-header' ||
        config.theme === 'solid-white';

    const count = doctors.length;
    const cols =
        config.columnMode === 'auto'
            ? count >= (isSquare ? 4 : 5)
                ? 2
                : 1
            : Number(config.columnMode);

    const fontScale = (config.fontScale || 100) / 100;
    const tableScale = (config.tableScale || 100) / 100;
    const headerFontScale = (config.headerFontScale || 100) / 100;
    const footerFontScale = (config.footerFontScale || 100) / 100;
    const announcementFontScale = (config.announcementFontScale || 100) / 100;
    const headerOffsetX = Number(config.headerOffsetX) || 0;
    const headerOffsetY = Number(config.headerOffsetY) || 0;
    const announcementOffsetX = Number(config.announcementOffsetX) || 0;
    const announcementOffsetY = Number(config.announcementOffsetY) || 0;
    const contentOffsetY = Number(config.contentOffsetY) || 0;
    const effectiveScale = autoScale * fontScale;

    const handleAnnouncementPointerDown = (e) => {
        if (!onHeaderOffsetChange && !onSelectElement) return;
        e.stopPropagation();
        e.preventDefault();

        const startClientX = e.clientX;
        const startClientY = e.clientY;
        const startX = announcementOffsetX;
        const startY = announcementOffsetY;
        let didMove = false;

        const canvasRect = canvasRef.current?.getBoundingClientRect();
        const pxScale = canvasRect && canvasRect.width ? canvasRect.width / dims.width : 1;

        const handleMove = (ev) => {
            const dx = ev.clientX - startClientX;
            const dy = ev.clientY - startClientY;
            if (!didMove && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                didMove = true;
                setIsDraggingAnnouncement(true);
            }
            if (didMove && onHeaderOffsetChange) {
                const nextX = Math.max(-250, Math.min(250, Math.round(startX + dx / pxScale)));
                const nextY = Math.max(-200, Math.min(200, Math.round(startY + dy / pxScale)));
                onHeaderOffsetChange({ announcementOffsetX: nextX, announcementOffsetY: nextY });
            }
        };

        const handleUp = () => {
            setIsDraggingAnnouncement(false);
            window.removeEventListener('pointermove', handleMove);
            window.removeEventListener('pointerup', handleUp);
            window.removeEventListener('pointercancel', handleUp);
            if (!didMove && onSelectElement) {
                onSelectElement('announcement');
            }
        };

        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
        window.addEventListener('pointercancel', handleUp);
    };

    const handleHeaderPointerDown = (e) => {
        if (!onHeaderOffsetChange && !onSelectElement) return;
        e.stopPropagation();
        e.preventDefault();

        const startClientX = e.clientX;
        const startClientY = e.clientY;
        const startX = headerOffsetX;
        const startY = headerOffsetY;
        let didMove = false;

        const canvasRect = canvasRef.current?.getBoundingClientRect();
        const pxScale = canvasRect && canvasRect.width ? canvasRect.width / dims.width : 1;

        const handleMove = (ev) => {
            const dx = ev.clientX - startClientX;
            const dy = ev.clientY - startClientY;
            if (!didMove && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                didMove = true;
                setIsDraggingHeader(true);
            }
            if (didMove && onHeaderOffsetChange) {
                const nextX = Math.max(-250, Math.min(250, Math.round(startX + dx / pxScale)));
                const nextY = Math.max(-180, Math.min(260, Math.round(startY + dy / pxScale)));
                onHeaderOffsetChange({ headerOffsetX: nextX, headerOffsetY: nextY });
            }
        };

        const handleUp = () => {
            setIsDraggingHeader(false);
            window.removeEventListener('pointermove', handleMove);
            window.removeEventListener('pointerup', handleUp);
            window.removeEventListener('pointercancel', handleUp);
            if (!didMove && onSelectElement) {
                onSelectElement('header');
            }
        };

        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
        window.addEventListener('pointercancel', handleUp);
    };

    // Auto-fit content inside available vertical space so cards never clip or collide with footer
    useEffect(() => {
        const vp = viewportRef.current;
        const inner = contentRef.current;
        if (!vp || !inner) return;

        const frameId = requestAnimationFrame(() => {
            const availH = vp.clientHeight;
            const actualH = inner.scrollHeight;
            if (availH <= 80 || actualH <= 0) return;

            if (actualH > availH + 2) {
                const needed = Math.max(0.52, (availH / actualH) * autoScale * 0.975);
                if (Math.abs(needed - autoScale) > 0.01) {
                    setAutoScale(needed);
                }
            } else if (autoScale < 0.99 && actualH < availH * 0.9) {
                const grown = Math.min(1, (availH / actualH) * autoScale * 0.96);
                if (grown - autoScale > 0.015) {
                    setAutoScale(grown);
                }
            }
        });

        return () => cancelAnimationFrame(frameId);
    }, [
        autoScale,
        doctors,
        doctorNotes,
        cols,
        config.format,
        config.fontScale,
        config.tableScale,
        config.headerFontScale,
        config.headerOffsetY,
        config.contentOffsetY,
        config.announcementTitle,
        config.announcementText,
        config.announcementFontScale,
        config.effectiveDate,
        config.footerNote,
        config.footerFontScale,
        config.showNewBadge,
        config.showPhoto,
        config.photoStyle
    ]);

    const baseAvatar = cols === 2 ? (isSquare ? 56 : 64) : count <= 2 ? 84 : count <= 4 ? 72 : 62;
    const baseName = cols === 2 ? (isSquare ? 20 : 23) : count <= 2 ? 32 : count <= 4 ? 27 : 23;
    const baseSpec = cols === 2 ? (isSquare ? 15 : 17) : count <= 2 ? 22 : count <= 4 ? 19 : 17;
    const baseTime = cols === 2 ? (isSquare ? 14.5 : 16.5) : count <= 2 ? 22 : count <= 4 ? 19 : 16.5;

    const avatarSize = Math.max(32, Math.round(baseAvatar * effectiveScale));
    const namePx = Math.max(11, baseName * effectiveScale);
    const specPx = Math.max(9.5, baseSpec * effectiveScale);
    const timePx = Math.max(9.5, baseTime * effectiveScale);
    const cardPadY = Math.max(6, Math.round((cols === 2 ? 14 : 18) * effectiveScale));
    const cardPadX = Math.max(10, Math.round((cols === 2 ? 16 : 22) * effectiveScale));
    const gridGap = Math.max(6, Math.round((cols === 2 ? 12 : 14) * effectiveScale));
    const cardRadius = Math.max(12, Math.round(20 * Math.min(1, effectiveScale)));

    const padX = isSquare ? 40 : 44;
    const padY = isSquare ? 32 : isPortrait ? 38 : 44;

    const hasAnnouncement = Boolean(config.announcementText && config.announcementText.trim());

    return (
        <div
            ref={canvasRef}
            id="story-update-preview"
            style={{
                width: `${dims.width}px`,
                height: `${dims.height}px`,
                padding: `${padY}px ${padX}px`,
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'hidden',
                boxSizing: 'border-box',
                fontFamily: FONT_BODY,
                ...theme.canvasStyle
            }}
        >
            {/* Top Bar: Logo + Announcement Pill */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    marginBottom: isSquare ? '12px' : '18px',
                    flexShrink: 0
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', minHeight: isSquare ? '50px' : '64px' }}>
                    {!logoHidden && (
                        <img
                            key={config.logoUrl || '/asset/logo/logo.png'}
                            src={config.logoUrl || '/asset/logo/logo.png'}
                            alt="Logo"
                            crossOrigin="anonymous"
                            onError={() => setLogoHidden(true)}
                            onLoad={() => setLogoHidden(false)}
                            style={{
                                height: isSquare ? '58px' : '72px',
                                maxWidth: '300px',
                                objectFit: 'contain'
                            }}
                        />
                    )}
                </div>

                {config.badgeText && (
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            backgroundColor: isLightCanvas ? '#DC2626' : '#FDE68A',
                            color: isLightCanvas ? '#ffffff' : '#0B3E75',
                            padding: isSquare ? '9px 20px' : '11px 24px',
                            borderRadius: '9999px',
                            fontFamily: FONT_HEADING,
                            fontWeight: 800,
                            fontSize: isSquare ? '17px' : '20px',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            boxShadow: '0 6px 16px rgba(15, 23, 42, 0.16)',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <span>●</span>
                        <span>{config.badgeText}</span>
                    </div>
                )}
            </div>

            {/* Title Block (Draggable & Click-to-Edit) */}
            <div
                data-editable-box="header"
                onPointerDown={handleHeaderPointerDown}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (onHeaderOffsetChange) {
                        onHeaderOffsetChange({ headerOffsetX: 0, headerOffsetY: 0 });
                    }
                }}
                onMouseEnter={() => setIsHoveringHeader(true)}
                onMouseLeave={() => setIsHoveringHeader(false)}
                title="Klik untuk edit teks/font header, atau geser (drag) untuk pindah posisi (klik 2x untuk reset)"
                style={{
                    textAlign: 'center',
                    marginBottom: isSquare ? '14px' : '20px',
                    flexShrink: 0,
                    position: 'relative',
                    zIndex: 4,
                    transform: `translate(${headerOffsetX}px, ${headerOffsetY}px)`,
                    cursor: isDraggingHeader ? 'grabbing' : onHeaderOffsetChange ? 'grab' : 'default',
                    userSelect: 'none',
                    touchAction: 'none',
                    borderRadius: '16px',
                    outline:
                        selectedElement === 'header' || isDraggingHeader
                            ? '4px dashed #3b82f6'
                            : isHoveringHeader && onHeaderOffsetChange
                              ? '3px dashed rgba(59, 130, 246, 0.55)'
                              : 'none',
                    outlineOffset: '8px'
                }}
            >
                {(isHoveringHeader || isDraggingHeader) && onHeaderOffsetChange && (
                    <div
                        data-export-ignore="true"
                        style={{
                            position: 'absolute',
                            top: '-34px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            backgroundColor: '#1e3a8a',
                            color: '#ffffff',
                            padding: '4px 12px',
                            borderRadius: '9999px',
                            fontSize: '14px',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)'
                        }}
                    >
                        {isDraggingHeader
                            ? `Posisi: X ${headerOffsetX}px, Y ${headerOffsetY}px`
                            : 'Geser posisi header · Klik untuk edit teks'}
                    </div>
                )}

                <h1
                    style={{
                        margin: 0,
                        fontFamily: FONT_HEADING,
                        fontWeight: 800,
                        fontSize: `${Math.round((isSquare ? 40 : isPortrait ? 46 : 52) * headerFontScale)}px`,
                        lineHeight: 1.08,
                        letterSpacing: '0.02em',
                        textTransform: 'uppercase'
                    }}
                >
                    {config.headerTitle || 'PEMBARUAN JADWAL DOKTER'}
                </h1>

                {config.hospitalSubtitle && (
                    <p
                        style={{
                            margin: '6px 0 0',
                            fontFamily: FONT_HEADING,
                            fontWeight: 700,
                            fontSize: `${Math.round((isSquare ? 22 : 28) * headerFontScale)}px`,
                            letterSpacing: '0.04em',
                            color: theme.subtitleColor
                        }}
                    >
                        {config.hospitalSubtitle}
                    </p>
                )}

                {config.effectiveDate && (
                    <div style={{ marginTop: isSquare ? '8px' : '12px', display: 'flex', justifyContent: 'center' }}>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: theme.badgeBg,
                                color: theme.badgeColor,
                                padding: `${Math.round((isSquare ? 8 : 10) * headerFontScale)}px ${Math.round((isSquare ? 24 : 30) * headerFontScale)}px`,
                                borderRadius: '9999px',
                                fontFamily: FONT_HEADING,
                                fontWeight: 800,
                                fontSize: `${Math.round((isSquare ? 18 : 22) * headerFontScale)}px`,
                                letterSpacing: '0.04em'
                            }}
                        >
                            {config.effectiveDate}
                        </div>
                    </div>
                )}
            </div>

            {/* Updated Doctors List Viewport */}
            <div
                ref={viewportRef}
                style={{
                    flex: '1 1 auto',
                    minHeight: 0,
                    marginTop: `${contentOffsetY}px`,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: count > 0 && count <= 3 ? 'center' : 'flex-start'
                }}
            >
                {count === 0 ? (
                    <div
                        style={{
                            textAlign: 'center',
                            opacity: 0.65,
                            fontSize: '28px',
                            fontWeight: 700,
                            padding: '48px 24px'
                        }}
                    >
                        PILIH DOKTER YANG DI-UPDATE DI PANEL KIRI
                    </div>
                ) : (
                    <div
                        ref={contentRef}
                        style={{
                            display: 'grid',
                            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                            gap: `${gridGap}px`,
                            width: `${Math.round(tableScale * 100)}%`,
                            margin: '0 auto'
                        }}
                    >
                        {doctors.map((doc) => {
                            const weeklyEntries = buildCompactWeeklyEntries(doc.schedule);
                            const locationNote = (doctorNotes[doc.id] || '').trim();

                            return (
                                <div
                                    key={doc.id}
                                    style={{
                                        borderRadius: `${cardRadius}px`,
                                        padding: `${cardPadY}px ${cardPadX}px`,
                                        boxSizing: 'border-box',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'stretch',
                                        gap: `${Math.max(5, Math.round(9 * effectiveScale))}px`,
                                        position: 'relative',
                                        overflow: 'hidden',
                                        ...theme.cardStyle
                                    }}
                                >
                                    {/* Header Row: Avatar beside Specialty + Doctor Name */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: `${Math.max(10, Math.round(14 * effectiveScale))}px` }}>
                                        {config.showPhoto && (
                                            <UpdateDoctorAvatar
                                                src={doc.image_url}
                                                name={doc.name}
                                                size={avatarSize}
                                                photoStyle={config.photoStyle}
                                                borderColor={theme.avatarBorder}
                                                bgColor={theme.avatarBg}
                                                textColor={theme.avatarText}
                                            />
                                        )}
                                        <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <span
                                                    style={{
                                                        fontFamily: FONT_HEADING,
                                                        fontWeight: 800,
                                                        fontSize: `${specPx.toFixed(1)}px`,
                                                        color: theme.groupHeaderColor,
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.03em',
                                                        lineHeight: 1.15
                                                    }}
                                                >
                                                    {doc.specialty}
                                                </span>
                                                {config.showNewBadge && doc.isNew && (
                                                    <span
                                                        style={{
                                                            backgroundColor: '#EF4444',
                                                            color: '#ffffff',
                                                            fontFamily: FONT_HEADING,
                                                            fontWeight: 800,
                                                            fontSize: `${Math.max(10, specPx * 0.72).toFixed(1)}px`,
                                                            padding: '2px 9px',
                                                            borderRadius: '9999px',
                                                            letterSpacing: '0.05em',
                                                            lineHeight: 1.2
                                                        }}
                                                    >
                                                        NEW
                                                    </span>
                                                )}
                                                {locationNote && (
                                                    <span
                                                        style={{
                                                            backgroundColor: '#FEF3C7',
                                                            color: '#0B3E75',
                                                            fontFamily: FONT_HEADING,
                                                            fontWeight: 800,
                                                            fontSize: `${Math.max(11, specPx * 0.82).toFixed(1)}px`,
                                                            padding: '2px 10px',
                                                            borderRadius: '9999px',
                                                            lineHeight: 1.2
                                                        }}
                                                    >
                                                        📍 {locationNote}
                                                    </span>
                                                )}
                                            </div>
                                            <div
                                                style={{
                                                    fontFamily: FONT_HEADING,
                                                    fontWeight: 800,
                                                    fontSize: `${namePx.toFixed(1)}px`,
                                                    color: theme.nameColor,
                                                    lineHeight: 1.18,
                                                    marginTop: '3px',
                                                    wordBreak: 'break-word'
                                                }}
                                            >
                                                {doc.name}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Full-Width 3-Column Weekly Schedule Table (Hari | Jadwal Regular | Jadwal Executive) */}
                                    <div style={{ minWidth: 0, width: '100%', textAlign: 'left' }}>
                                        {weeklyEntries.length === 0 ? (
                                            <div
                                                style={{
                                                    fontSize: `${timePx.toFixed(1)}px`,
                                                    color: theme.timeColor,
                                                    opacity: 0.75,
                                                    paddingTop: `${Math.max(4, Math.round(7 * effectiveScale))}px`,
                                                    borderTop: `1px solid ${theme.rowDivider}`
                                                }}
                                            >
                                                Jadwal belum tersedia
                                            </div>
                                        ) : (
                                            <div
                                                style={{
                                                    width: '100%',
                                                    borderRadius: `${Math.max(8, Math.round(12 * Math.min(1, effectiveScale)))}px`,
                                                    overflow: 'hidden',
                                                    border: `1px solid ${theme.rowDivider}`
                                                }}
                                            >
                                                {/* 3-Column Table Header (clean white bar distinct from blue rows) */}
                                                <div
                                                    style={{
                                                        display: 'grid',
                                                        gridTemplateColumns: '22% 39% 39%',
                                                        backgroundColor: '#FFFFFF',
                                                        borderBottom: `1.5px solid ${theme.rowDivider}`
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            padding: `${Math.max(5, Math.round(7 * effectiveScale))}px ${Math.max(8, Math.round(12 * effectiveScale))}px`,
                                                            fontFamily: FONT_HEADING,
                                                            fontWeight: 800,
                                                            fontSize: `${Math.max(9, timePx * 0.84).toFixed(1)}px`,
                                                            color: '#0B3E75',
                                                            letterSpacing: '0.04em',
                                                            textTransform: 'uppercase',
                                                            textAlign: 'left'
                                                        }}
                                                    >
                                                        Hari
                                                    </div>
                                                    <div
                                                        style={{
                                                            padding: `${Math.max(5, Math.round(7 * effectiveScale))}px ${Math.max(6, Math.round(10 * effectiveScale))}px`,
                                                            borderLeft: '1px solid #CBD5E1',
                                                            fontFamily: FONT_HEADING,
                                                            fontWeight: 800,
                                                            fontSize: `${Math.max(9, timePx * 0.84).toFixed(1)}px`,
                                                            color: '#0B3E75',
                                                            letterSpacing: '0.04em',
                                                            textTransform: 'uppercase',
                                                            textAlign: 'center'
                                                        }}
                                                    >
                                                        Jadwal Regular
                                                    </div>
                                                    <div
                                                        style={{
                                                            padding: `${Math.max(5, Math.round(7 * effectiveScale))}px ${Math.max(6, Math.round(10 * effectiveScale))}px`,
                                                            borderLeft: '1px solid #CBD5E1',
                                                            fontFamily: FONT_HEADING,
                                                            fontWeight: 800,
                                                            fontSize: `${Math.max(9, timePx * 0.84).toFixed(1)}px`,
                                                            color: '#0B3E75',
                                                            letterSpacing: '0.04em',
                                                            textTransform: 'uppercase',
                                                            textAlign: 'center'
                                                        }}
                                                    >
                                                        Jadwal Executive
                                                    </div>
                                                </div>

                                                {/* 3-Column Table Rows */}
                                                {weeklyEntries.map((entry, eIdx) => {
                                                    const regularSlots = [];
                                                    const executiveSlots = [];
                                                    entry.slots.forEach((slot) => {
                                                        const isExec =
                                                            Boolean(slot.execLabel) ||
                                                            slot.time.toLowerCase().includes('executive');
                                                        const cleanTime = slot.time
                                                            .replace(/\s*\([^)]*executive[^)]*\)/gi, '')
                                                            .trim();
                                                        const hasTz = /\b(wit|wib|wita)\b/i.test(cleanTime);
                                                        const formattedTime = hasTz
                                                            ? cleanTime
                                                            : `${cleanTime} WIT`;

                                                        if (isExec) {
                                                            executiveSlots.push(formattedTime);
                                                        } else {
                                                            regularSlots.push(formattedTime);
                                                        }
                                                    });

                                                    const rowBg =
                                                        eIdx % 2 === 0
                                                            ? theme.timeBg
                                                            : config.theme === 'solid-white'
                                                              ? '#ffffff'
                                                              : 'rgba(255, 255, 255, 0.07)';

                                                    return (
                                                        <div
                                                            key={eIdx}
                                                            style={{
                                                                display: 'grid',
                                                                gridTemplateColumns: '22% 39% 39%',
                                                                alignItems: 'center',
                                                                backgroundColor: rowBg,
                                                                borderTop: eIdx > 0 ? `1px solid ${theme.rowDivider}` : 'none'
                                                            }}
                                                        >
                                                            {/* Col 1: Hari */}
                                                            <div
                                                                style={{
                                                                    padding: `${Math.max(4, Math.round(6 * effectiveScale))}px ${Math.max(8, Math.round(12 * effectiveScale))}px`,
                                                                    fontFamily: FONT_HEADING,
                                                                    fontWeight: 800,
                                                                    fontSize: `${timePx.toFixed(1)}px`,
                                                                    color: theme.groupHeaderColor,
                                                                    whiteSpace: 'nowrap',
                                                                    textAlign: 'left'
                                                                }}
                                                            >
                                                                {entry.dayLabel}
                                                            </div>

                                                            {/* Col 2: Jadwal Regular */}
                                                            <div
                                                                style={{
                                                                    padding: `${Math.max(4, Math.round(6 * effectiveScale))}px ${Math.max(6, Math.round(10 * effectiveScale))}px`,
                                                                    borderLeft: `1px solid ${theme.rowDivider}`,
                                                                    display: 'flex',
                                                                    flexWrap: 'wrap',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    gap: '4px 8px',
                                                                    height: '100%',
                                                                    boxSizing: 'border-box'
                                                                }}
                                                            >
                                                                {regularSlots.length > 0 ? (
                                                                    regularSlots.map((t, sIdx) => (
                                                                        <span
                                                                            key={sIdx}
                                                                            style={{
                                                                                fontWeight: 700,
                                                                                fontSize: `${timePx.toFixed(1)}px`,
                                                                                color: theme.timeColor,
                                                                                whiteSpace: 'nowrap'
                                                                            }}
                                                                        >
                                                                            {t}
                                                                            {sIdx < regularSlots.length - 1 ? ' ·' : ''}
                                                                        </span>
                                                                    ))
                                                                ) : (
                                                                    <span
                                                                        style={{
                                                                            fontWeight: 600,
                                                                            fontSize: `${timePx.toFixed(1)}px`,
                                                                            color: theme.timeColor,
                                                                            opacity: 0.4
                                                                        }}
                                                                    >
                                                                        —
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Col 3: Jadwal Executive */}
                                                            <div
                                                                style={{
                                                                    padding: `${Math.max(4, Math.round(6 * effectiveScale))}px ${Math.max(6, Math.round(10 * effectiveScale))}px`,
                                                                    borderLeft: `1px solid ${theme.rowDivider}`,
                                                                    display: 'flex',
                                                                    flexWrap: 'wrap',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    gap: '4px',
                                                                    height: '100%',
                                                                    boxSizing: 'border-box'
                                                                }}
                                                            >
                                                                {executiveSlots.length > 0 ? (
                                                                    executiveSlots.map((t, sIdx) => (
                                                                        <span
                                                                            key={sIdx}
                                                                            style={{
                                                                                display: 'inline-flex',
                                                                                alignItems: 'center',
                                                                                backgroundColor: theme.execTimeBg || '#FEF3C7',
                                                                                border: theme.execTimeBorder || '1px solid #FDE68A',
                                                                                color: theme.execTimeColor || '#0B3E75',
                                                                                borderRadius: '6px',
                                                                                padding: `${Math.max(1.5, Math.round(2.5 * effectiveScale))}px ${Math.max(6, Math.round(8 * effectiveScale))}px`,
                                                                                fontWeight: 700,
                                                                                fontSize: `${Math.max(10, timePx * 0.92).toFixed(1)}px`,
                                                                                whiteSpace: 'nowrap'
                                                                            }}
                                                                        >
                                                                            {t}
                                                                        </span>
                                                                    ))
                                                                ) : (
                                                                    <span
                                                                        style={{
                                                                            fontWeight: 600,
                                                                            fontSize: `${timePx.toFixed(1)}px`,
                                                                            color: theme.timeColor,
                                                                            opacity: 0.4
                                                                        }}
                                                                    >
                                                                        —
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Announcement Callout Box (Bottom, above Footer — Draggable & Click-to-Edit) */}
            {hasAnnouncement && (
                <div
                    data-editable-box="announcement"
                    onPointerDown={handleAnnouncementPointerDown}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (onHeaderOffsetChange) {
                            onHeaderOffsetChange({ announcementOffsetX: 0, announcementOffsetY: 0 });
                        }
                    }}
                    onMouseEnter={() => setIsHoveringAnnouncement(true)}
                    onMouseLeave={() => setIsHoveringAnnouncement(false)}
                    title="Klik untuk edit teks/font pengumuman, atau geser untuk pindah posisi (klik 2x untuk reset)"
                    style={{
                        flexShrink: 0,
                        position: 'relative',
                        zIndex: 4,
                        marginTop: isSquare ? '14px' : '18px',
                        transform: `translate(${announcementOffsetX}px, ${announcementOffsetY}px)`,
                        borderRadius: '18px',
                        padding: isSquare ? '14px 20px' : '18px 26px',
                        backgroundColor: isLightCanvas ? '#FEF3C7' : 'rgba(254, 243, 199, 0.95)',
                        border: '2px solid #F59E0B',
                        color: '#0B3E75',
                        boxShadow: '0 8px 22px rgba(245, 158, 11, 0.16)',
                        textAlign: 'left',
                        cursor: isDraggingAnnouncement
                            ? 'grabbing'
                            : onHeaderOffsetChange
                              ? 'grab'
                              : 'default',
                        userSelect: 'none',
                        touchAction: 'none',
                        outline:
                            selectedElement === 'announcement' || isDraggingAnnouncement
                                ? '4px dashed #3b82f6'
                                : isHoveringAnnouncement && onHeaderOffsetChange
                                  ? '3px dashed rgba(59, 130, 246, 0.55)'
                                  : 'none',
                        outlineOffset: '6px'
                    }}
                >
                    {(isHoveringAnnouncement || isDraggingAnnouncement) && onHeaderOffsetChange && (
                        <div
                            data-export-ignore="true"
                            style={{
                                position: 'absolute',
                                top: '-32px',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                backgroundColor: '#1e3a8a',
                                color: '#ffffff',
                                padding: '4px 12px',
                                borderRadius: '9999px',
                                fontSize: '14px',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                pointerEvents: 'none',
                                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)'
                            }}
                        >
                            {isDraggingAnnouncement
                                ? `Posisi: X ${announcementOffsetX}px, Y ${announcementOffsetY}px`
                                : 'Geser posisi pengumuman · Klik untuk edit teks'}
                        </div>
                    )}

                    {config.announcementTitle && (
                        <div
                            style={{
                                fontFamily: FONT_HEADING,
                                fontWeight: 800,
                                fontSize: `${Math.round((isSquare ? 17 : 20) * announcementFontScale)}px`,
                                letterSpacing: '0.04em',
                                textTransform: 'uppercase',
                                color: '#B45309',
                                marginBottom: '4px'
                            }}
                        >
                            {config.announcementTitle}
                        </div>
                    )}
                    <div
                        style={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: `${Math.round((isSquare ? 20 : 24) * announcementFontScale)}px`,
                            lineHeight: 1.32,
                            color: '#0F172A',
                            whiteSpace: 'pre-line'
                        }}
                    >
                        {config.announcementText}
                    </div>
                </div>
            )}

            {/* Footer */}
            {config.footerNote && (
                <div
                    style={{
                        flexShrink: 0,
                        marginTop: isSquare ? '12px' : '18px',
                        paddingTop: '10px',
                        borderTop: `1.5px solid ${isLightCanvas ? 'rgba(11, 62, 117, 0.15)' : 'rgba(255, 255, 255, 0.22)'}`,
                        textAlign: 'center',
                        fontFamily: FONT_HEADING,
                        fontWeight: 700,
                        fontSize: `${Math.round((isSquare ? 17 : 21) * footerFontScale)}px`,
                        lineHeight: 1.32,
                        whiteSpace: 'pre-line',
                        color: theme.footerColor,
                        letterSpacing: '0.01em'
                    }}
                >
                    {config.footerNote}
                </div>
            )}
        </div>
    );
};
