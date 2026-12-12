import { SCHEDULE_DAYS } from '../../hooks/useScheduleDoctors';

export const UPDATE_SNAPSHOT_KEY = 'siloam_story_update_snapshot_v1';

export const UPDATE_WINDOW_OPTIONS = [
    { days: 3, label: '3 Hari' },
    { days: 7, label: '7 Hari' },
    { days: 14, label: '14 Hari' },
    { days: 30, label: '30 Hari' }
];

export const STORY_UPDATE_FORMATS = {
    story: { width: 1080, height: 1920, label: 'Story (9:16)', sub: '1080 × 1920' },
    portrait: { width: 1080, height: 1350, label: 'Feed (4:5)', sub: '1080 × 1350' },
    square: { width: 1080, height: 1080, label: 'Square (1:1)', sub: '1080 × 1080' }
};

const SHORT_DAY = {
    Senin: 'Sen',
    Selasa: 'Sel',
    Rabu: 'Rab',
    Kamis: 'Kam',
    Jumat: 'Jum',
    Sabtu: 'Sab',
    Minggu: 'Min'
};

export function getDoctorScheduleSignature(doc) {
    if (!doc) return '';
    const schedStr = SCHEDULE_DAYS.map((d) => `${d}:${(doc.schedule?.[d] || '').trim()}`).join('|');
    return `${(doc.specialty || '').trim()}|${schedStr}`;
}

export function loadScheduleSnapshot() {
    try {
        const raw = localStorage.getItem(UPDATE_SNAPSHOT_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function saveScheduleSnapshot(doctors) {
    try {
        const map = {};
        (doctors || []).forEach((doc) => {
            map[doc.id] = {
                sig: getDoctorScheduleSignature(doc),
                updatedAt: doc.updatedAt || null
            };
        });
        localStorage.setItem(
            UPDATE_SNAPSHOT_KEY,
            JSON.stringify({
                savedAt: new Date().toISOString(),
                doctors: map
            })
        );
    } catch {
        // ignore storage quota errors
    }
}

export function formatIndonesianShortDate(isoStr) {
    if (!isoStr) return '';
    const ts = Date.parse(isoStr);
    if (Number.isNaN(ts)) return '';
    const d = new Date(ts);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatRelativeUpdate(isoStr) {
    if (!isoStr) return '';
    const ts = Date.parse(isoStr);
    if (Number.isNaN(ts)) return '';
    const diffMs = Date.now() - ts;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return 'Baru saja';
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays === 1) return 'Kemarin';
    if (diffDays <= 30) return `${diffDays} hari lalu`;
    return formatIndonesianShortDate(isoStr);
}

/**
 * Annotates doctors with `isNew`, `isChangedLocally`, `isRecentByDate`, `updatedLabel`, `updatedDateStr`.
 * Sorts newly updated doctors to the top, then by most recent `updatedAt`, then alphabetically.
 */
export function annotateDoctorUpdates(doctors, recentDays = 7, snapshot = null) {
    const now = Date.now();
    const cutoffMs = recentDays * 24 * 60 * 60 * 1000;
    const snapDoctors = snapshot?.doctors || null;

    return (doctors || [])
        .map((doc) => {
            const ts = doc.updatedAt ? Date.parse(doc.updatedAt) : NaN;
            const isRecentByDate = !Number.isNaN(ts) && now - ts <= cutoffMs && now - ts >= -86400000;

            let isChangedLocally = false;
            if (snapDoctors) {
                const prev = snapDoctors[doc.id];
                const currentSig = getDoctorScheduleSignature(doc);
                if (!prev || prev.sig !== currentSig) {
                    isChangedLocally = true;
                }
            }

            const isNew = isRecentByDate || isChangedLocally;
            const updateReason = isChangedLocally
                ? 'Jadwal Berubah'
                : isRecentByDate
                  ? 'Update Baru'
                  : '';

            return {
                ...doc,
                isNew,
                isChangedLocally,
                isRecentByDate,
                updateReason,
                updatedTs: Number.isNaN(ts) ? 0 : ts,
                updatedLabel: formatRelativeUpdate(doc.updatedAt),
                updatedDateStr: formatIndonesianShortDate(doc.updatedAt)
            };
        })
        .sort((a, b) => {
            if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
            if (a.isNew && b.isNew && a.updatedTs !== b.updatedTs) {
                return b.updatedTs - a.updatedTs;
            }
            return (a.name || '').localeCompare(b.name || '', 'id', { sensitivity: 'base' });
        });
}

function parseSlots(rawValue) {
    if (!rawValue || !String(rawValue).trim()) return [];
    const lines = String(rawValue)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

    const slots = [];
    lines.forEach((line) => {
        const execMatch = line.match(/^(.*?)(\s*\([^)]*executive[^)]*\))$/i);
        const mainPart = execMatch ? execMatch[1].trim() : line;
        const execLabel = execMatch ? execMatch[2].trim() : '';

        const parts = mainPart
            .split(/\s*(?:\/|;|&|,)\s*/)
            .map((p) => p.trim())
            .filter(Boolean);

        if (parts.length > 1 && parts.every((p) => /\d/.test(p))) {
            parts.forEach((p) => slots.push({ time: p, execLabel }));
        } else {
            slots.push({ time: mainPart, execLabel });
        }
    });
    return slots;
}

/**
 * Groups consecutive/identical days into readable entries:
 * e.g. [{ dayLabel: 'Sen - Jum', slots: [{ time: '10:00 - 17:00', execLabel: '' }] }]
 */
export function buildCompactWeeklyEntries(schedule) {
    const entries = [];
    SCHEDULE_DAYS.forEach((day) => {
        const slots = parseSlots(schedule?.[day]);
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
        if (dayArr.length === 1) return SHORT_DAY[dayArr[0]] || dayArr[0];
        if (dayArr.length === 2) return `${SHORT_DAY[dayArr[0]]}, ${SHORT_DAY[dayArr[1]]}`;
        const indices = dayArr.map((d) => SCHEDULE_DAYS.indexOf(d));
        const isConsecutive = indices.every((val, i) => i === 0 || val === indices[i - 1] + 1);
        if (isConsecutive) {
            return `${SHORT_DAY[dayArr[0]]} - ${SHORT_DAY[dayArr[dayArr.length - 1]]}`;
        }
        return dayArr.map((d) => SHORT_DAY[d]).join(', ');
    };

    return entries.map((entry) => ({
        dayLabel: formatDayGroup(entry.days),
        slots: entry.slots
    }));
}
