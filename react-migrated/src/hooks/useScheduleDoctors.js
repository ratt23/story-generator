import { useState, useEffect, useCallback } from 'react';
import { createDoctorSlug } from '../utils/imageHelper';

const API_BASE = 'https://dashdev2.netlify.app/.netlify/functions/api';

export const SCHEDULE_DAYS = [
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
    'Minggu'
];

const DAY_ALIASES = {
    Senin: ['senin', 'monday', 'mon'],
    Selasa: ['selasa', 'tuesday', 'tue'],
    Rabu: ['rabu', 'wednesday', 'wed'],
    Kamis: ['kamis', 'thursday', 'thu'],
    Jumat: ['jumat', "jum'at", 'friday', 'fri'],
    Sabtu: ['sabtu', 'saturday', 'sat'],
    Minggu: ['minggu', 'ahad', 'sunday', 'sun']
};

export function getTodayDayName() {
    const jsDay = new Date().getDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
    const mapping = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return mapping[jsDay] || 'Senin';
}

function cleanName(name) {
    if (!name) return '';
    let c = String(name).toLowerCase();
    c = c.replace(/^(dr\.|drg\.|dr |drg |dr\.\s*dr\.|dr\s+|drg\s+)/gi, '');
    c = c.split(',')[0].trim();
    c = c.replace(/\b[a-z]\b/g, '').trim();
    c = c.replace(/[^a-z0-9]/g, '');
    return c;
}

function formatScheduleValue(rawVal) {
    if (!rawVal) return '';
    if (typeof rawVal === 'string') {
        const trimmed = rawVal.trim();
        if (!trimmed || /^(-|–|—|none|null|libur|tutup|tidak praktek|off)$/i.test(trimmed)) {
            return '';
        }
        return trimmed;
    }
    if (Array.isArray(rawVal)) {
        const parts = rawVal.map(formatScheduleValue).filter(Boolean);
        return parts.join(', ');
    }
    if (typeof rawVal === 'object') {
        if (rawVal.jam) return formatScheduleValue(rawVal.jam);
        if (rawVal.time) return formatScheduleValue(rawVal.time);
        if (rawVal.hours) return formatScheduleValue(rawVal.hours);
        if (rawVal.start && rawVal.end) {
            return `${String(rawVal.start).trim()} - ${String(rawVal.end).trim()}`;
        }
        if (rawVal.mulai && rawVal.selesai) {
            return `${String(rawVal.mulai).trim()} - ${String(rawVal.selesai).trim()}`;
        }
    }
    return '';
}

export function normalizeSchedule(rawSchedule) {
    let parsed = rawSchedule;
    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed);
        } catch {
            parsed = {};
        }
    }
    if (!parsed || typeof parsed !== 'object') {
        parsed = {};
    }

    // Build lowercase key lookup for case-insensitive matching
    const lowerLookup = new Map();
    Object.entries(parsed).forEach(([key, val]) => {
        lowerLookup.set(String(key).trim().toLowerCase(), val);
    });

    const normalized = {};
    SCHEDULE_DAYS.forEach((day) => {
        const aliases = DAY_ALIASES[day] || [day.toLowerCase()];
        let foundVal = '';
        for (const alias of aliases) {
            if (lowerLookup.has(alias)) {
                foundVal = formatScheduleValue(lowerLookup.get(alias));
                if (foundVal) break;
            }
        }
        normalized[day] = foundVal;
    });

    return normalized;
}

function extractDoctorList(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.doctors)) return data.doctors;
    if (Array.isArray(data.data)) return data.data;
    if (typeof data === 'object') {
        return Object.values(data).flatMap((group) =>
            group && Array.isArray(group.doctors)
                ? group.doctors.map((d) => ({ ...d, specialty: d.specialty || group.title }))
                : []
        );
    }
    return [];
}

export function useScheduleDoctors() {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDoctors = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const timestamp = Date.now();
            const fetchJson = async (url) => {
                const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${timestamp}`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            };

            const [docsRes, cpRes, execRes] = await Promise.allSettled([
                fetchJson(`${API_BASE}/doctors?limit=200`),
                fetchJson(`${API_BASE}/company-profile/data`),
                fetchJson(`${API_BASE}/executive-doctors/grouped`)
            ]);

            let rawDocs = docsRes.status === 'fulfilled' ? extractDoctorList(docsRes.value) : [];
            const cpDocs = cpRes.status === 'fulfilled' ? extractDoctorList(cpRes.value) : [];
            const execDocs = execRes.status === 'fulfilled' ? extractDoctorList(execRes.value) : [];

            // Fallback to local Netlify function if remote failed
            if (rawDocs.length === 0 && cpDocs.length === 0 && execDocs.length === 0) {
                try {
                    const localData = await fetchJson('/.netlify/functions/getDoctors');
                    rawDocs = extractDoctorList(localData);
                } catch {
                    // handled below if still empty
                }
            }

            if (rawDocs.length === 0 && cpDocs.length === 0 && execDocs.length === 0) {
                throw new Error('Gagal memuat data dokter dari server.');
            }

            // Build photo & schedule map from company-profile slideshow data
            const cpPhotoMap = new Map();
            const cpScheduleMap = new Map();

            cpDocs.forEach((cpDoc) => {
                if (!cpDoc || !cpDoc.name) return;
                const key = cleanName(cpDoc.name);
                const slug = createDoctorSlug(cpDoc.name);
                const photoUrl = cpDoc.image_url || cpDoc.image_url_sstv;
                if (photoUrl && typeof photoUrl === 'string' && photoUrl.startsWith('http')) {
                    if (key) cpPhotoMap.set(key, photoUrl);
                    if (slug) cpPhotoMap.set(`slug-${slug}`, photoUrl);
                }
                if (key && cpDoc.schedule) {
                    const norm = normalizeSchedule(cpDoc.schedule);
                    if (Object.values(norm).some(Boolean)) {
                        cpScheduleMap.set(key, norm);
                    }
                }
            });

            const resolvePhoto = (doc) => {
                if (!doc) return null;
                const key = cleanName(doc.name || doc.nama);
                const slug = createDoctorSlug(doc.name || doc.nama);

                if (doc.image_url && typeof doc.image_url === 'string' && doc.image_url.startsWith('http')) {
                    return doc.image_url;
                }
                if (key && cpPhotoMap.has(key)) return cpPhotoMap.get(key);
                if (slug && cpPhotoMap.has(`slug-${slug}`)) return cpPhotoMap.get(`slug-${slug}`);
                if (doc.fotourl && typeof doc.fotourl === 'string') return doc.fotourl;
                if (slug) return `/asset/webp/${slug}.webp`;
                return null;
            };

            const pickLatestTimestamp = (a, b) => {
                if (!a) return b || null;
                if (!b) return a || null;
                const ta = Date.parse(a);
                const tb = Date.parse(b);
                if (Number.isNaN(ta)) return b;
                if (Number.isNaN(tb)) return a;
                return tb > ta ? b : a;
            };

            const mergedMap = new Map();

            const upsertDoctor = (doc, idx, prefix) => {
                if (!doc) return;
                const name = (doc.name || doc.nama || '').trim();
                if (!name || name === '.' || name === '-') return;

                const key = cleanName(name) || `${prefix}-${idx}`;
                const slug = createDoctorSlug(name);
                const schedule = normalizeSchedule(doc.schedule);
                const hasSchedule = Object.values(schedule).some(Boolean);
                const fallbackSched = cpScheduleMap.get(key);
                const finalSchedule = hasSchedule ? schedule : (fallbackSched || schedule);

                const photo = resolvePhoto(doc);
                const specialty = (doc.specialty || doc.spesialis || doc.department || 'Dokter Spesialis').trim();
                const updatedAt = doc.updated_at || doc.updatedAt || doc.modified_at || null;

                if (mergedMap.has(key)) {
                    const existing = mergedMap.get(key);
                    const mergedSchedule = { ...existing.schedule };
                    SCHEDULE_DAYS.forEach((day) => {
                        if (!mergedSchedule[day] && finalSchedule[day]) {
                            mergedSchedule[day] = finalSchedule[day];
                        }
                    });
                    mergedMap.set(key, {
                        ...existing,
                        specialty: existing.specialty || specialty,
                        image_url: existing.image_url || photo,
                        schedule: mergedSchedule,
                        updatedAt: pickLatestTimestamp(existing.updatedAt, updatedAt)
                    });
                } else {
                    mergedMap.set(key, {
                        id: `sched-${doc.id || idx}-${slug || idx}`,
                        rawId: doc.id,
                        name,
                        specialty,
                        image_url: photo,
                        schedule: finalSchedule,
                        updatedAt
                    });
                }
            };

            rawDocs.forEach((doc, idx) => upsertDoctor(doc, idx, 'doc'));
            cpDocs.forEach((doc, idx) => upsertDoctor(doc, idx, 'cp'));

            // Merge Executive Clinic schedules with "(Executive Clinic)" label
            execDocs.forEach((doc, idx) => {
                if (!doc) return;
                const name = (doc.name || doc.nama || '').trim();
                if (!name || name === '.' || name === '-') return;

                const key = cleanName(name) || `exec-${idx}`;
                const slug = createDoctorSlug(name);
                const rawExecSched = normalizeSchedule(doc.schedule);

                const taggedExecSched = {};
                SCHEDULE_DAYS.forEach((day) => {
                    const val = rawExecSched[day];
                    if (val) {
                        taggedExecSched[day] = val.toLowerCase().includes('executive clinic')
                            ? val
                            : `${val} (Executive Clinic)`;
                    } else {
                        taggedExecSched[day] = '';
                    }
                });

                const photo = resolvePhoto(doc);
                const specialty = (doc.specialty || doc.spesialis || doc.department || 'Dokter Spesialis').trim();
                const updatedAt = doc.updated_at || doc.updatedAt || doc.modified_at || null;

                if (mergedMap.has(key)) {
                    const existing = mergedMap.get(key);
                    const mergedSchedule = { ...existing.schedule };
                    SCHEDULE_DAYS.forEach((day) => {
                        const execTime = taggedExecSched[day];
                        if (!execTime) return;
                        if (mergedSchedule[day]) {
                            // Avoid duplicating if already present
                            if (!mergedSchedule[day].toLowerCase().includes('executive clinic')) {
                                mergedSchedule[day] = `${mergedSchedule[day]}\n${execTime}`;
                            }
                        } else {
                            mergedSchedule[day] = execTime;
                        }
                    });
                    mergedMap.set(key, {
                        ...existing,
                        specialty: existing.specialty || specialty,
                        image_url: existing.image_url || photo,
                        schedule: mergedSchedule,
                        updatedAt: pickLatestTimestamp(existing.updatedAt, updatedAt)
                    });
                } else {
                    mergedMap.set(key, {
                        id: `sched-exec-${doc.id || idx}-${slug || idx}`,
                        rawId: doc.id,
                        name,
                        specialty,
                        image_url: photo,
                        schedule: taggedExecSched,
                        updatedAt
                    });
                }
            });

            const list = Array.from(mergedMap.values()).sort((a, b) =>
                a.name.localeCompare(b.name, 'id')
            );

            setDoctors(list);
        } catch (err) {
            console.error('[useScheduleDoctors] Error:', err);
            setError(err.message || 'Gagal memuat data dokter.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDoctors();
    }, [fetchDoctors]);

    return {
        doctors,
        loading,
        error,
        refetch: fetchDoctors
    };
}
