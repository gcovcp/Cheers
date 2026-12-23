// public/js/utils/exportData.js
// Builds a clean, JSON-serializable export of a user's drinking history for a given year (or 'ALL').

import { getAdjustedDate } from '../ui/shared.js';
import {
    getNormalizedABV,
    getDrinkCategory,
    toDateObj,
    toLocalDateKey
} from './alcohol.js';

export function buildDrinksExportPayload(allDrinks = [], profile = {}, user = null, year = 2026, extra = {}) {
    const isAll = String(year).toUpperCase() === 'ALL';
    const numericYear = isAll ? null : (Number.isInteger(Number(year)) ? Number(year) : new Date().getFullYear());

    const normalized = (Array.isArray(allDrinks) ? allDrinks : [])
        .map(d => {
            const rawDate = toDateObj(d.timestamp);
            const adjDate = getAdjustedDate(rawDate);
            const vol = Number(d.volume) || 0;
            const abvNorm = getNormalizedABV(d.abv, d);
            return {
                _time: rawDate.getTime(),
                _adjYear: adjDate.getFullYear(),
                entry: {
                    id: d.id || null,
                    drinkName: String(d.drinkName || 'Unknown').trim(),
                    category: getDrinkCategory(d.drinkName),
                    volumeMl: vol,
                    abvRaw: Number(d.abv) || 0,
                    abvPercent: Number(abvNorm.toFixed(2)),
                    pureAlcoholMl: Number((vol * (abvNorm / 100)).toFixed(2)),
                    food: d.food === true,
                    timestampISO: rawDate.toISOString(),
                    localDateTime: rawDate.toLocaleString('pt-PT'),
                    drinkingDay: toLocalDateKey(adjDate),
                    drinkingMonth: adjDate.getMonth() + 1,
                    hour: rawDate.getHours(),
                    weekday: adjDate.toLocaleDateString('pt-PT', { weekday: 'long' }),
                    ...(d.xpAwarded !== undefined ? { xpAwarded: d.xpAwarded } : {}),
                    ...(d.bossDamageDealt !== undefined ? { bossDamageDealt: d.bossDamageDealt } : {})
                }
            };
        })
        .filter(item => isAll || item._adjYear === numericYear)
        .sort((a, b) => a._time - b._time)
        .map(item => item.entry);

    const totalVolumeMl = normalized.reduce((sum, d) => sum + d.volumeMl, 0);
    const totalPureAlcoholMl = normalized.reduce((sum, d) => sum + d.pureAlcoholMl, 0);
    const activeDays = new Set(normalized.map(d => d.drinkingDay)).size;

    return {
        meta: {
            app: 'Cheers',
            exportedAt: new Date().toISOString(),
            year: isAll ? 'ALL' : numericYear,
            uid: user?.uid || null,
            displayName: user?.displayName || null,
            email: user?.email || null
        },
        totals: {
            totalDrinks: normalized.length,
            activeDays,
            totalVolumeMl,
            totalLiters: Number((totalVolumeMl / 1000).toFixed(3)),
            pureAlcoholLiters: Number((totalPureAlcoholMl / 1000).toFixed(3))
        },
        profile: {
            sex: profile?.sex || null,
            weight: profile?.weight || null,
            height: profile?.height || null,
            age: profile?.age || null,
            metabolism: profile?.metabolism || null,
            unlockedBadgesCount: Array.isArray(profile?.unlockedBadges) ? profile.unlockedBadges.length : 0,
            unlockedPersonasCount: Array.isArray(profile?.unlockedPersonas) ? profile.unlockedPersonas.length : 0
        },
        ...(extra.wrapped ? { wrapped: extra.wrapped } : {}),
        ...(extra.yearlyIdentity ? { yearlyIdentity: extra.yearlyIdentity } : {}),
        drinks: normalized
    };
}
