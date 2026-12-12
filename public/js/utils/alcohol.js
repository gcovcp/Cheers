// public/js/utils/alcohol.js
// Single source of truth for ABV normalization, Watson BAC engine, drink categories, and HTML escaping.

export const HARD_LIQUOR_KEYWORDS = [
    'whisky', 'whiskey', 'vodka', 'gin', 'tequila', 'rum',
    'absinto', 'aguardente', 'jägermeister', 'jagermeister', 'goldstrike', 'brandy', 'cognac'
];
export const SOFT_LIQUOR_KEYWORDS = [
    'bagaço', 'bagaco', 'jeropiga', 'jerupiga', 'jerupica', 'beirão', 'beirao',
    'licor', 'liqueur', 'porto', 'moscatel', 'macieira', 'favaios', 'borradinha',
    'amêndoa', 'amendoa', 'ginjinha'
];
export const SHOT_KEYWORDS = ['shot', 'dose'];
export const BEER_KEYWORDS = [
    'fino', 'mini', 'caneca', 'príncipe', 'principe', '33cl', '20cl', '50cl', '1l',
    'cerveja', 'beer', 'imperial', 'super bock', 'sagres', 'ipa', 'lager', 'stout'
];
export const WINE_KEYWORDS = ['wine', 'vinho', 'sangria', 'tinto', 'branco', 'rosé', 'rose', 'espumante', 'champagne'];
export const COCKTAIL_KEYWORDS = [
    'cocktail', 'caipirinha', 'mojito', 'margarita', 'martini',
    'daiquiri', 'piña colada', 'pina colada', 'caipi', 'cuba libre', 'spritz', 'negroni'
];
export const CIDER_KEYWORDS = ['cider', 'sidra', 'somersby', 'bandida', 'kopparberg', 'magners'];

export const SPIRIT_KEYWORDS = [...HARD_LIQUOR_KEYWORDS, ...SOFT_LIQUOR_KEYWORDS, ...SHOT_KEYWORDS];

/**
 * Escapes HTML special characters to prevent XSS in template literals.
 */
export function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

/**
 * Normalizes ABV to a 0-100 percentage scale.
 * - Drinks saved with `abvFormat === 'percent'` are returned as-is (so 0.5% NA beer stays 0.5%).
 * - Legacy drinks (pre-v4) stored ABV as decimals (e.g. 0.054 for 5.4%, 0.40 for 40%).
 *   Uses `< 1.0` so an exact 1.0% ABV drink is not turned into 100%.
 */
export function getNormalizedABV(abvValue, drink = null) {
    const abv = Number(abvValue) || 0;
    if (abv <= 0) return 0;
    if (drink && drink.abvFormat === 'percent') return abv;
    if (abv < 1.0) return abv * 100;
    return abv;
}

/**
 * Converts a Firestore Timestamp, Date, number, or string into a valid Date object.
 */
export function toDateObj(ts) {
    if (!ts) return new Date(0);
    if (typeof ts.toDate === 'function') return ts.toDate();
    return ts instanceof Date ? ts : new Date(ts);
}

/**
 * Builds a local YYYY-MM-DD key without UTC shifting.
 */
export function toLocalDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/**
 * Drink category helpers (null-safe).
 */
export function isBeer(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return BEER_KEYWORDS.some(k => n.includes(k));
}

export function isWine(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return WINE_KEYWORDS.some(k => n.includes(k));
}

export function isHardLiquor(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return HARD_LIQUOR_KEYWORDS.some(k => n.includes(k));
}

export function isSoftLiquor(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return SOFT_LIQUOR_KEYWORDS.some(k => n.includes(k));
}

export function isShot(drinkName, volume = null) {
    const n = String(drinkName || '').toLowerCase();
    if (SHOT_KEYWORDS.some(k => n.includes(k))) return true;
    if (volume !== null && Number(volume) > 0 && Number(volume) <= 50) return true;
    return false;
}

export function isSpirit(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return SPIRIT_KEYWORDS.some(k => n.includes(k));
}

export function isCocktail(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return COCKTAIL_KEYWORDS.some(k => n.includes(k));
}

export function isCider(drinkName) {
    const n = String(drinkName || '').toLowerCase();
    return CIDER_KEYWORDS.some(k => n.includes(k));
}

export function getDrinkCategory(drinkName) {
    if (isBeer(drinkName)) return 'Beer';
    if (isCocktail(drinkName)) return 'Cocktails';
    if (isHardLiquor(drinkName)) return 'Spirits';
    if (isWine(drinkName)) return 'Wine';
    if (isSoftLiquor(drinkName)) return 'Liquor';
    if (isCider(drinkName)) return 'Cider';
    if (isShot(drinkName)) return 'Shots';
    return 'Other';
}

/**
 * Unified Watson Formula parameters for Blood Alcohol Content (g/L).
 */
export function getWatsonParams(profile = {}) {
    const weightKg = parseFloat(profile?.weight) || 75;
    const sex = profile?.sex || 'male';
    const age = parseFloat(profile?.age) || 30;
    const heightCm = parseFloat(profile?.height) || 180;

    let tbw = sex === 'male'
        ? 2.447 - (0.09156 * age) + (0.1074 * heightCm) + (0.3362 * weightKg)
        : -2.097 + (0.1069 * heightCm) + (0.2466 * weightKg);
    if (!Number.isFinite(tbw) || tbw <= 10) tbw = 40;

    // Water fraction of blood is ~80.6% -> Volume of distribution (L)
    const volumeOfDistribution = tbw / 0.806;

    // Profile stores metabolism in %/hr (e.g. 0.015), which equals 0.15 g/L per hour
    const userMetabolismPct = parseFloat(profile?.metabolism) || 0.015;
    const burnRateGLPerHour = userMetabolismPct * 10;
    const burnRateGramsPerHour = burnRateGLPerHour * volumeOfDistribution;

    return {
        tbw,
        volumeOfDistribution,
        burnRateGLPerHour,
        burnRateGramsPerHour
    };
}

/**
 * Calculates ethanol grams absorbed for a single drink.
 * When `respectDrinkFood` is true, applies 0.75 absorption factor if drink.food === true.
 */
export function getDrinkAlcoholGrams(drink, respectDrinkFood = true, overrideFood = null) {
    const vol = Number(drink?.volume) || 0;
    const abv = getNormalizedABV(drink?.abv, drink);
    if (vol <= 0 || abv <= 0) return 0;

    let hasFood = false;
    if (overrideFood !== null) {
        hasFood = Boolean(overrideFood);
    } else if (respectDrinkFood) {
        hasFood = drink?.food === true;
    }
    const absorptionFactor = hasFood ? 0.75 : 1.0;
    return vol * (abv / 100) * 0.789 * absorptionFactor;
}

/**
 * Simulates a chronologically sorted array of drinks in a single session
 * using the unified Watson formula.
 * Returns { peakBac, endBac, points: [{ time, bacAfter, drink }] }.
 */
export function simulateSessionBAC(sessionDrinks, profile = {}, { respectDrinkFood = true } = {}) {
    if (!sessionDrinks || sessionDrinks.length === 0) {
        return { peakBac: 0, endBac: 0, points: [] };
    }

    const { volumeOfDistribution, burnRateGramsPerHour } = getWatsonParams(profile);

    const sorted = [...sessionDrinks]
        .map(d => ({
            drink: d,
            time: d._time ?? d.time ?? toDateObj(d.timestamp).getTime()
        }))
        .sort((a, b) => a.time - b.time);

    let poolGrams = 0;
    let lastTime = null;
    let peakBac = 0;
    const points = [];

    for (const item of sorted) {
        if (lastTime !== null) {
            const gapHours = Math.max(0, (item.time - lastTime) / 3600000);
            poolGrams = Math.max(0, poolGrams - (gapHours * burnRateGramsPerHour));
        }

        poolGrams += getDrinkAlcoholGrams(item.drink, respectDrinkFood);
        const bacAfter = poolGrams / volumeOfDistribution;
        if (bacAfter > peakBac) peakBac = bacAfter;
        points.push({ time: item.time, bacAfter, drink: item.drink });
        lastTime = item.time;
    }

    return {
        peakBac,
        endBac: poolGrams / volumeOfDistribution,
        points
    };
}

/**
 * Computes current live BAC (g/L) at `nowMs` from ALL drinks in the last 24h.
 * Ignores future-dated drinks (time > nowMs) so negative decay can never inflate BAC.
 * Honors each drink's individual `d.food` flag.
 */
export function computeLiveBAC(allDrinks, profile = {}, nowMs = Date.now()) {
    const { volumeOfDistribution, burnRateGramsPerHour } = getWatsonParams(profile);
    const cutoffMs = nowMs - (24 * 3600 * 1000);

    const recent = (allDrinks || [])
        .map(d => ({ drink: d, time: toDateObj(d.timestamp).getTime() }))
        .filter(item => item.time > cutoffMs && item.time <= nowMs)
        .sort((a, b) => a.time - b.time);

    let poolGrams = 0;
    let lastTime = null;

    for (const item of recent) {
        if (lastTime !== null) {
            const gapHours = Math.max(0, (item.time - lastTime) / 3600000);
            poolGrams = Math.max(0, poolGrams - (gapHours * burnRateGramsPerHour));
        }
        poolGrams += getDrinkAlcoholGrams(item.drink, true);
        lastTime = item.time;
    }

    if (lastTime !== null) {
        const finalGapHours = Math.max(0, (nowMs - lastTime) / 3600000);
        poolGrams = Math.max(0, poolGrams - (finalGapHours * burnRateGramsPerHour));
    }

    const currentBAC = poolGrams / volumeOfDistribution;
    const hoursToZero = currentBAC > 0.01 ? (poolGrams / burnRateGramsPerHour) : 0;

    return {
        currentBAC,
        hoursToZero,
        poolGrams
    };
}
