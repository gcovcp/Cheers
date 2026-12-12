// public/js/ui/wrappedData.js

import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { auth } from "../auth.js";
import { getLocalClan } from "../db.js";

import { getAdjustedDate } from "./shared.js";
import { BADGES_CONFIG } from "./badges.js";
import {
    getNormalizedABV,
    toDateObj,
    escapeHtml,
    simulateSessionBAC
} from "../utils/alcohol.js";

export const MONTH_NAMES_PT = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
];

const RARITY_RANK = {
    common: 1,
    rare: 2,
    epic: 3,
    legendary: 4,
    mythic: 5
};

function formatHour(hour) {
    return `${String(hour).padStart(2, '0')}h00`;
}

function formatDatePT(date) {
    return date.toLocaleDateString('pt-PT', {
        day: 'numeric',
        month: 'long'
    });
}

function formatDateTimePT(date) {
    return date.toLocaleDateString('pt-PT', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getScaleComparison(liters) {
    if (liters >= 150) {
        return `Equivalente a ${(liters / 150).toFixed(1)} banheiras cheias 🛁`;
    }

    if (liters >= 50) {
        return `Equivalente a ${(liters / 50).toFixed(1)} barris de cerveja 🛢️`;
    }

    if (liters >= 5) {
        return `Equivalente a ${(liters / 5).toFixed(1)} garrafões de 5L 🏺`;
    }

    return `Um ano tranquilo e controlado 💧`;
}

function getDrinksByYear(drinks, year) {
    return drinks
        .filter(drink => {
            const adj = getAdjustedDate(
                toDateObj(drink.timestamp)
            );

            return adj.getFullYear() === year;
        })
        .map(drink => {
            const date = toDateObj(drink.timestamp);

            return {
                ...drink,
                _date: date,
                _time: date.getTime(),
                _adj: getAdjustedDate(date)
            };
        })
        .sort((a, b) => a._time - b._time);
}

function calcSessionIntensityStats(yearDrinks, profile) {
    if (!yearDrinks.length) {
        return {
            peakBac: 0,
            totalSessions: 0,
            heavySessionsCount: 0,
            heavySessionPct: 0
        };
    }

    const sessions = {};
    yearDrinks.forEach(drink => {
        const key = drink._adj.toDateString();
        if (!sessions[key]) sessions[key] = [];
        sessions[key].push(drink);
    });

    const sessionKeys = Object.keys(sessions);
    let maxBac = 0;
    let heavySessionsCount = 0;

    for (const key of sessionKeys) {
        const { peakBac } = simulateSessionBAC(sessions[key], profile, { respectDrinkFood: true });
        if (peakBac > maxBac) maxBac = peakBac;
        if (peakBac >= 1.2) heavySessionsCount += 1;
    }

    return {
        peakBac: maxBac,
        totalSessions: sessionKeys.length,
        heavySessionsCount,
        heavySessionPct: sessionKeys.length > 0 ? heavySessionsCount / sessionKeys.length : 0
    };
}

function calcEnduranceAndSpeed(yearDrinks) {

    if (!yearDrinks.length) {
        return {
            longestHours: 0,
            longestDateStr: '-',
            longestDrinksCount: 0,
            longSessionsCount: 0,
            longSessionPct: 0,
            maxBurstCount: 0,
            burstWindowStr: '-',
            burstDateStr: '-',
            sameNight: false
        };
    }

    const sessions = {};

    yearDrinks.forEach(drink => {

        const key =
            drink._adj.toDateString();

        if (!sessions[key]) {
            sessions[key] = [];
        }

        sessions[key].push(drink);
    });

    let longestHours = 0;
    let longestDateKey =
        yearDrinks[0]._adj.toDateString();

    let longestDrinksCount = 1;
    let longSessionsCount = 0;
    const totalSessions = Object.keys(sessions).length;

    for (const key in sessions) {

        const list = sessions[key];

        const spanHours =
            list.length > 1
                ? (
                    list[list.length - 1]._time
                    -
                    list[0]._time
                ) / 3600000
                : 0.5;

        if (spanHours >= 4) {
            longSessionsCount += 1;
        }

        if (
            spanHours > longestHours ||
            (
                spanHours === longestHours &&
                list.length > longestDrinksCount
            )
        ) {
            longestHours = spanHours;
            longestDateKey = key;
            longestDrinksCount = list.length;
        }
    }

    let maxBurstCount = 1;

    let burstStartTime =
        yearDrinks[0]._time;

    let burstDateKey =
        yearDrinks[0]._adj.toDateString();

    for (let i = 0; i < yearDrinks.length; i++) {

        let count = 1;

        for (let j = i + 1; j < yearDrinks.length; j++) {

            if (
                yearDrinks[j]._time -
                yearDrinks[i]._time
                <= 3600000
            ) {
                count++;
            } else {
                break;
            }
        }

        if (count > maxBurstCount) {
            maxBurstCount = count;
            burstStartTime = yearDrinks[i]._time;
            burstDateKey =
                yearDrinks[i]._adj.toDateString();
        }
    }

    const burstStart =
        new Date(burstStartTime);

    const burstEnd =
        new Date(burstStartTime + 3600000);

    const fmtTime = dt =>
        dt.toLocaleTimeString('pt-PT', {
            hour: '2-digit',
            minute: '2-digit'
        });

    return {
        longestHours,
        longestDateStr: formatDatePT(
            new Date(longestDateKey)
        ),
        longestDrinksCount,
        longSessionsCount,
        longSessionPct: totalSessions > 0 ? longSessionsCount / totalSessions : 0,
        maxBurstCount,
        burstWindowStr:
            `${fmtTime(burstStart)} – ${fmtTime(burstEnd)}`,
        burstDateStr:
            formatDatePT(new Date(burstDateKey)),
        sameNight:
            longestDateKey === burstDateKey
            &&
            maxBurstCount >= 3
    };
}

function buildMonthVolumes(yearDrinks) {

    const monthVolumes = Array(12).fill(0);
    const monthCounts = Array(12).fill(0);

    yearDrinks.forEach(drink => {

        const month =
            drink._adj.getMonth();

        monthVolumes[month] +=
            Number(drink.volume) || 0;

        monthCounts[month] += 1;
    });

    return {
        monthVolumes,
        monthCounts
    };
}

function buildTotals(yearDrinks) {
    const totalDrinks = yearDrinks.length;

    const totalVolMl = yearDrinks.reduce(
        (sum, drink) => sum + (Number(drink.volume) || 0),
        0
    );

    const totalLiters = totalVolMl / 1000;

    const pureAlcLiters = yearDrinks.reduce((sum, drink) => {
        const volumeMl = Number(drink.volume) || 0;
        const normalizedAbv = getNormalizedABV(drink.abv, drink);

        return sum + (
            volumeMl *
            (normalizedAbv / 100)
        );
    }, 0) / 1000;

    const avgAbv = totalDrinks > 0
        ? yearDrinks.reduce(
            (sum, drink) =>
                sum + getNormalizedABV(drink.abv, drink),
            0
        ) / totalDrinks
        : 0;

    const highAbvCount = yearDrinks.filter(
        drink => getNormalizedABV(drink.abv, drink) >= 20
    ).length;

    const highAbvPct = totalDrinks > 0
        ? highAbvCount / totalDrinks
        : 0;

    return {
        totalDrinks,
        totalVolMl,
        totalLiters,
        pureAlcLiters,
        avgAbv,
        highAbvCount,
        highAbvPct,
        scaleComparison: getScaleComparison(totalLiters)
    };
}


function buildFirstDrink(yearDrinks) {
    const firstDrink = yearDrinks[0];

    return {
        drinkName:
            String(firstDrink.drinkName || 'Bebida').trim(),
        volume:
            Number(firstDrink.volume) || 0,
        abv:
            getNormalizedABV(firstDrink.abv, firstDrink),
        dateStr:
            formatDateTimePT(firstDrink._date)
    };
}


function buildTopSection(yearDrinks) {
    const nameStats = {};

    yearDrinks.forEach(drink => {
        const name = String(
            drink.drinkName || 'Bebida'
        ).trim() || 'Bebida';

        if (!nameStats[name]) {
            nameStats[name] = {
                count: 0,
                totalVolumeMl: 0
            };
        }

        nameStats[name].count += 1;
        nameStats[name].totalVolumeMl +=
            Number(drink.volume) || 0;
    });

    const rankedDrinks = Object.entries(nameStats)
        .sort((a, b) => {
            const countDifference =
                b[1].count - a[1].count;

            if (countDifference !== 0) {
                return countDifference;
            }

            return (
                b[1].totalVolumeMl -
                a[1].totalVolumeMl
            );
        });

    const top5 = rankedDrinks
        .slice(0, 5)
        .map(([name, stats]) => [
            name,
            stats.count
        ]);

    const uniqueCount = rankedDrinks.length;

    const top1Name =
        rankedDrinks[0]?.[0] || 'Bebida';

    const top1Count =
        rankedDrinks[0]?.[1]?.count || 0;

    const top2Count =
        rankedDrinks[1]?.[1]?.count || 0;

    const totalDrinks = yearDrinks.length;

    /*
     * wrapped.js expects top1SharePct as a percentage from 0 to 100.
     * personaMetrics will convert this back to a 0–1 ratio.
     */
    const top1SharePct = totalDrinks > 0
        ? (top1Count / totalDrinks) * 100
        : 0;

    const top2CombinedShareRatio = totalDrinks > 0
        ? (top1Count + top2Count) / totalDrinks
        : 0;

    const favoriteStats =
        rankedDrinks[0]?.[1] || null;

    const allValidVolumes = yearDrinks
        .map(drink => Number(drink.volume) || 0)
        .filter(volume => volume > 0);

    const overallAvgVol = allValidVolumes.length > 0
        ? allValidVolumes.reduce(
            (sum, volume) => sum + volume,
            0
        ) / allValidVolumes.length
        : 200;

    const favDrinkAvgVol =
        favoriteStats &&
        favoriteStats.count > 0 &&
        favoriteStats.totalVolumeMl > 0
            ? (
                favoriteStats.totalVolumeMl /
                favoriteStats.count
            )
            : overallAvgVol;

    let relStatus = 'Relação Estável 🍻';

    if ((top1SharePct / 100) > 0.5) {
        relStatus = 'Casamento Feliz 💍';
    } else if (top2CombinedShareRatio > 0.65) {
        relStatus = 'Triângulo Amoroso 🔺';
    } else if (uniqueCount >= 15) {
        relStatus = 'Espírito Livre 🦋';
    }

    return {
        top5,
        uniqueCount,
        top1Name,
        top1Count,
        top1SharePct,
        top2CombinedSharePct:
            top2CombinedShareRatio * 100,
        favDrinkAvgVol:
            Math.max(1, favDrinkAvgVol),
        relStatus
    };
}


function buildGoldenMonth(
    monthVolumes,
    monthCounts,
    totalVolMl
) {
    let bestMonthIndex = 0;

    for (
        let monthIndex = 1;
        monthIndex < 12;
        monthIndex++
    ) {
        const currentVolume =
            monthVolumes[monthIndex] || 0;

        const bestVolume =
            monthVolumes[bestMonthIndex] || 0;

        const currentCount =
            monthCounts[monthIndex] || 0;

        const bestCount =
            monthCounts[bestMonthIndex] || 0;

        if (
            currentVolume > bestVolume ||
            (
                currentVolume === bestVolume &&
                currentCount > bestCount
            )
        ) {
            bestMonthIndex = monthIndex;
        }
    }

    const bestMonthVolMl =
        monthVolumes[bestMonthIndex] || 0;

    const bestMonthCount =
        monthCounts[bestMonthIndex] || 0;

    return {
        index: bestMonthIndex,
        name: MONTH_NAMES_PT[bestMonthIndex],
        volumeMl: bestMonthVolMl,
        liters: bestMonthVolMl / 1000,
        count: bestMonthCount,
        pctOfYear: totalVolMl > 0
            ? (bestMonthVolMl / totalVolMl) * 100
            : 0
    };
}


function buildChaosSection(
    yearDrinks,
    totals,
    profile
) {
    const dayVolumes = {};
    const dayCounts = {};

    yearDrinks.forEach(drink => {
        const key = drink._adj.toDateString();

        dayVolumes[key] =
            (dayVolumes[key] || 0) +
            (Number(drink.volume) || 0);

        dayCounts[key] =
            (dayCounts[key] || 0) + 1;
    });

    const bestDayEntry = Object.entries(dayVolumes)
        .sort((a, b) => {
            const volumeDifference = b[1] - a[1];

            if (volumeDifference !== 0) {
                return volumeDifference;
            }

            return (
                (dayCounts[b[0]] || 0) -
                (dayCounts[a[0]] || 0)
            );
        })[0];

    const bestDayKey =
        bestDayEntry?.[0] ||
        yearDrinks[0]._adj.toDateString();

    const bestDayVolMl =
        Number(bestDayEntry?.[1]) || 0;

    const bestDayCount =
        dayCounts[bestDayKey] || 0;

    const intensity = calcSessionIntensityStats(yearDrinks, profile);

    return {
        dayVolumes,
        dayCounts,
        bestDayKey,
        bestDayDate:
            formatDatePT(new Date(bestDayKey)),
        bestDayVolumeMl:
            bestDayVolMl,
        bestDayLiters:
            bestDayVolMl / 1000,
        bestDayCount,
        bestDayPct:
            totals.totalVolMl > 0
                ? (
                    bestDayVolMl /
                    totals.totalVolMl
                ) * 100
                : 0,
        peakBac: intensity.peakBac,
        totalSessions: intensity.totalSessions,
        heavySessionsCount: intensity.heavySessionsCount,
        heavySessionPct: intensity.heavySessionPct
    };
}


function buildLatestPour(yearDrinks) {
    let latestDrink = yearDrinks[0];
    let latestLogicalMinutes = -1;

    yearDrinks.forEach(drink => {
        const hour = drink._date.getHours();
        const minute = drink._date.getMinutes();

        /*
         * Drinking day begins at 07:00.
         *
         * Examples:
         * 23:55 -> 1015 minutes after 07:00
         * 02:30 -> 1170 minutes after 07:00
         * 05:42 -> 1362 minutes after 07:00
         */
        const logicalMinutes =
            (
                (
                    hour < 7
                        ? hour + 24
                        : hour
                ) - 7
            ) * 60 + minute;

        if (
            logicalMinutes > latestLogicalMinutes ||
            (
                logicalMinutes === latestLogicalMinutes &&
                drink._time > latestDrink._time
            )
        ) {
            latestDrink = drink;
            latestLogicalMinutes = logicalMinutes;
        }
    });

    const hour = latestDrink._date.getHours();

    let dynamicLine =
        'O último brinde antes de fechar a tasca.';

    if (hour >= 4 && hour < 7) {
        dynamicLine =
            'Alguns estavam a acordar. Tu ainda estavas a jogar prolongamento.';
    } else if (hour >= 2 && hour < 4) {
        dynamicLine =
            'Quando a maioria já dormia, tu ainda estavas de pé.';
    }

    return {
        drinkName:
            String(
                latestDrink.drinkName || 'Bebida'
            ).trim(),
        timeStr:
            latestDrink._date.toLocaleTimeString(
                'pt-PT',
                {
                    hour: '2-digit',
                    minute: '2-digit'
                }
            ),
        dateStr:
            formatDatePT(latestDrink._date),
        hour,
        minute:
            latestDrink._date.getMinutes(),
        logicalMinutes:
            latestLogicalMinutes,
        dynamicLine
    };
}


function calculateLongestStreakAndDrySpell(
    year,
    dayVolumes
) {
    const drinkingDays = Object.keys(dayVolumes)
        .map(key => {
            const date = new Date(key);

            /*
             * Normalizing to midday reduces DST-related errors
             * when calculating differences between calendar days.
             */
            return new Date(
                date.getFullYear(),
                date.getMonth(),
                date.getDate(),
                12,
                0,
                0,
                0
            );
        })
        .sort((a, b) => a - b);

    if (!drinkingDays.length) {
        return {
            maxStreak: 0,
            maxDryDays: 0
        };
    }

    let maxStreak = 1;
    let currentStreak = 1;

    let maxDryDays = 0;

    for (
        let index = 1;
        index < drinkingDays.length;
        index++
    ) {
        const diffDays = Math.round(
            (
                drinkingDays[index] -
                drinkingDays[index - 1]
            ) / 86400000
        );

        if (diffDays === 1) {
            currentStreak += 1;
            maxStreak = Math.max(
                maxStreak,
                currentStreak
            );
        } else {
            currentStreak = 1;

            maxDryDays = Math.max(
                maxDryDays,
                diffDays - 1
            );
        }
    }

    /*
     * Include dry days before the first registration
     * and after the last registration, bounded to the
     * selected calendar year.
     */
    const yearStart = new Date(
        year,
        0,
        1,
        12,
        0,
        0,
        0
    );

    const rawYearEnd = new Date(
        year,
        11,
        31,
        12,
        0,
        0,
        0
    );

    // Clamp to today if analyzing the current year so future days aren't counted as dry spells
    const todayAdj = getAdjustedDate(new Date());
    const todayMidday = new Date(
        todayAdj.getFullYear(),
        todayAdj.getMonth(),
        todayAdj.getDate(),
        12,
        0,
        0,
        0
    );
    const yearEnd = todayMidday < rawYearEnd ? todayMidday : rawYearEnd;

    const dryBeforeFirst = Math.max(
        0,
        Math.round(
            (
                drinkingDays[0] -
                yearStart
            ) / 86400000
        )
    );

    const dryAfterLast = Math.max(
        0,
        Math.round(
            (
                yearEnd -
                drinkingDays[drinkingDays.length - 1]
            ) / 86400000
        )
    );

    maxDryDays = Math.max(
        maxDryDays,
        dryBeforeFirst,
        dryAfterLast
    );

    return {
        maxStreak,
        maxDryDays
    };
}


function calculateMonthlyConsistency(
    monthVolumes,
    activeMonthIndexes
) {
    if (activeMonthIndexes.length <= 1) {
        return 0;
    }

    const activeVolumes = activeMonthIndexes.map(
        monthIndex =>
            monthVolumes[monthIndex] || 0
    );

    const mean = activeVolumes.reduce(
        (sum, volume) => sum + volume,
        0
    ) / activeVolumes.length;

    if (mean <= 0) {
        return 0;
    }

    const variance = activeVolumes.reduce(
        (sum, volume) =>
            sum + Math.pow(volume - mean, 2),
        0
    ) / activeVolumes.length;

    const standardDeviation =
        Math.sqrt(variance);

    const coefficientOfVariation =
        standardDeviation / mean;

    /*
     * Returned as a 0–1 ratio.
     *
     * Identical active-month volumes -> 1
     * Highly irregular monthly volumes -> approaches 0
     */
    return Math.max(
        0,
        Math.min(
            1,
            1 - coefficientOfVariation
        )
    );
}


function buildHabits(
    yearDrinks,
    year,
    dayVolumes,
    monthVolumes
) {
    const hourCounts = {};
    const weekdayCounts =
        [0, 0, 0, 0, 0, 0, 0];

    let afterMidnightCount = 0;
    let daytimeCount = 0;
    let foodOnCount = 0;

    yearDrinks.forEach(drink => {
        const actualHour =
            drink._date.getHours();

        const adjustedWeekday =
            drink._adj.getDay();

        hourCounts[actualHour] =
            (hourCounts[actualHour] || 0) + 1;

        weekdayCounts[adjustedWeekday] += 1;

        if (
            actualHour >= 0 &&
            actualHour < 7
        ) {
            afterMidnightCount += 1;
        }

        if (
            actualHour >= 6 &&
            actualHour < 20
        ) {
            daytimeCount += 1;
        }

        if (drink.food === true) {
            foodOnCount += 1;
        }
    });

    const peakHourEntry = Object.entries(hourCounts)
        .sort((a, b) => {
            const countDifference = b[1] - a[1];

            if (countDifference !== 0) {
                return countDifference;
            }

            /*
             * When two hours are tied, prefer the later hour
             * in the logical 07:00-to-06:59 drinking day.
             */
            const hourA = Number(a[0]);
            const hourB = Number(b[0]);

            const logicalA =
                hourA < 7 ? hourA + 24 : hourA;

            const logicalB =
                hourB < 7 ? hourB + 24 : hourB;

            return logicalB - logicalA;
        })[0];

    const peakHour =
        Number(peakHourEntry?.[0]) || 0;

    const weekdaysPT = [
        'Domingo',
        'Segunda',
        'Terça',
        'Quarta',
        'Quinta',
        'Sexta',
        'Sábado'
    ];

    const maxWeekdayCount =
        Math.max(...weekdayCounts);

    const favWeekdayIndex =
        weekdayCounts.indexOf(maxWeekdayCount);

    const totalDrinks = yearDrinks.length;

    const {
        maxStreak,
        maxDryDays
    } = calculateLongestStreakAndDrySpell(
        year,
        dayVolumes
    );

    const activeMonthIndexes = monthVolumes
        .map((volume, monthIndex) => ({
            volume,
            monthIndex
        }))
        .filter(item => item.volume > 0)
        .map(item => item.monthIndex);

    const activeMonths =
        activeMonthIndexes.length;

    const monthlyConsistency =
        calculateMonthlyConsistency(
            monthVolumes,
            activeMonthIndexes
        );

    return {
        peakHour,
        peakHourStr:
            formatHour(peakHour),
        favWeekday:
            weekdaysPT[favWeekdayIndex],
        maxStreak,
        maxDryDays,

        /*
         * foodOnPct is deliberately returned as 0–100
         * because wrapped.js renders Math.round(foodOnPct).
         */
        foodOnPct:
            totalDrinks > 0
                ? (
                    foodOnCount /
                    totalDrinks
                ) * 100
                : 0,

        /*
         * Persona metrics use 0–1 ratios.
         */
        foodOnRatio:
            totalDrinks > 0
                ? foodOnCount / totalDrinks
                : 0,
        afterMidnightPct:
            totalDrinks > 0
                ? afterMidnightCount / totalDrinks
                : 0,
        daytimePct:
            totalDrinks > 0
                ? daytimeCount / totalDrinks
                : 0,

        activeMonths,
        activeMonthIndexes,
        monthlyConsistency
    };
}


function buildTimeMachine(
    yearDrinks,
    prevDrinks,
    year,
    totals
) {
    const hasPrevYear =
        prevDrinks.length > 0;

    const prevTotalVolMl = prevDrinks.reduce(
        (sum, drink) =>
            sum + (Number(drink.volume) || 0),
        0
    );

    const prevLiters =
        prevTotalVolMl / 1000;

    const prevAvgAbv = hasPrevYear
        ? prevDrinks.reduce(
            (sum, drink) =>
                sum + getNormalizedABV(drink.abv, drink),
            0
        ) / prevDrinks.length
        : 0;

    /*
     * If previous year volume is zero, percentage growth
     * is undefined. Returning zero prevents Infinity/NaN
     * from reaching the UI.
     */
    const volDeltaPct =
        prevTotalVolMl > 0
            ? (
                (
                    totals.totalVolMl -
                    prevTotalVolMl
                ) /
                prevTotalVolMl
            ) * 100
            : 0;

    const drinksDelta =
        totals.totalDrinks -
        prevDrinks.length;

    const abvDelta =
        totals.avgAbv -
        prevAvgAbv;

    const h1Drinks = yearDrinks.filter(
        drink => drink._adj.getMonth() < 6
    );

    const h2Drinks = yearDrinks.filter(
        drink => drink._adj.getMonth() >= 6
    );

    const h1Liters = h1Drinks.reduce(
        (sum, drink) =>
            sum + (Number(drink.volume) || 0),
        0
    ) / 1000;

    const h2Liters = h2Drinks.reduce(
        (sum, drink) =>
            sum + (Number(drink.volume) || 0),
        0
    ) / 1000;

    return {
        hasPrevYear,
        prevYear: year - 1,
        prevLiters,
        prevDrinksCount:
            prevDrinks.length,
        prevAvgAbv,
        volDeltaPct,
        drinksDelta,
        abvDelta,
        h1Liters,
        h1Count:
            h1Drinks.length,
        h2Liters,
        h2Count:
            h2Drinks.length
    };
}


function parseUnlockDate(value) {
    if (!value) {
        return null;
    }

    if (
        typeof value === 'object' &&
        typeof value.toDate === 'function'
    ) {
        const firestoreDate = value.toDate();

        return Number.isNaN(
            firestoreDate.getTime()
        )
            ? null
            : firestoreDate;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}


function buildTrophies(profile, year) {
    const unlockDates =
        profile.badgeUnlockDates || {};

    const unlockedBadges =
        Array.isArray(profile.unlockedBadges)
            ? profile.unlockedBadges
            : [];

    const badgesThisYear = unlockedBadges
        .filter(badgeId => {
            const unlockDate =
                parseUnlockDate(
                    unlockDates[badgeId]
                );

            return (
                unlockDate &&
                unlockDate.getFullYear() === year
            );
        })
        .map(badgeId =>
            BADGES_CONFIG.find(
                badge => badge.id === badgeId
            )
        )
        .filter(Boolean)
        .sort((a, b) => {
            const rarityDifference =
                (
                    RARITY_RANK[b.rarity] || 0
                ) -
                (
                    RARITY_RANK[a.rarity] || 0
                );

            if (rarityDifference !== 0) {
                return rarityDifference;
            }

            const dateA =
                parseUnlockDate(
                    unlockDates[a.id]
                )?.getTime() || 0;

            const dateB =
                parseUnlockDate(
                    unlockDates[b.id]
                )?.getTime() || 0;

            return dateB - dateA;
        });

    const rarestBadge =
        badgesThisYear[0] || null;

    const maxBadgeRarity = rarestBadge
        ? (
            RARITY_RANK[rarestBadge.rarity] ||
            1
        )
        : 0;

    return {
        badgesThisYear,
        badgesCount:
            badgesThisYear.length,
        rarestBadge,
        maxBadgeRarity
    };
}

function getEmptyClanData() {
    return {
        rank: 0,
        size: 0,
        sharePct: 0,
        top1Months: 0,
        rivalLine: '',
        bossKills: 0
    };
}


async function buildClanSection(
    year,
    topDrinkName,
    favDrinkAvgVol
) {
    const clan = getEmptyClanData();

    const clanCode = getLocalClan();
    const currentUser = auth.currentUser;

    if (!clanCode || !currentUser) {
        return clan;
    }

    try {
        /*
         * This is the single Firestore read performed when
         * the Wrapped modal is opened.
         */
        const clanSnapshot = await getDoc(
            doc(db, 'clans', clanCode)
        );

        if (!clanSnapshot.exists()) {
            return clan;
        }

        const clanData = clanSnapshot.data() || {};

        const currentUid =
            currentUser.uid;

        const memberNames =
            clanData.memberNames &&
            typeof clanData.memberNames === 'object'
                ? clanData.memberNames
                : {};

        const yearStats =
            clanData.stats?.[year] ||
            clanData.stats?.[String(year)] ||
            {};

        const yearTotals =
            yearStats.total &&
            typeof yearStats.total === 'object'
                ? yearStats.total
                : {};

        /*
         * Firestore clan stats store annual volume in ml.
         * Ignore invalid, negative and non-finite values.
         */
        const ranked = Object.entries(yearTotals)
            .map(([uid, rawVolume]) => {
                const parsedVolume =
                    Number(rawVolume);

                return [
                    uid,
                    Number.isFinite(parsedVolume)
                        ? Math.max(0, parsedVolume)
                        : 0
                ];
            })
            .filter(([, volumeMl]) => volumeMl > 0)
            .sort((a, b) => {
                const volumeDifference =
                    b[1] - a[1];

                if (volumeDifference !== 0) {
                    return volumeDifference;
                }

                /*
                 * Stable deterministic tie-breaker.
                 * It does not imply one tied member
                 * drank more than another.
                 */
                return String(a[0]).localeCompare(
                    String(b[0])
                );
            });

        clan.size = ranked.length;

        const myIndex = ranked.findIndex(
            ([uid]) => uid === currentUid
        );

        if (myIndex >= 0) {
            clan.rank = myIndex + 1;

            const myClanVolumeMl =
                ranked[myIndex][1];

            const totalClanVolumeMl =
                ranked.reduce(
                    (sum, [, volumeMl]) =>
                        sum + volumeMl,
                    0
                );

            clan.sharePct =
                totalClanVolumeMl > 0
                    ? Math.round(
                        (
                            myClanVolumeMl /
                            totalClanVolumeMl
                        ) * 100
                    )
                    : 0;

            const safeAverageVolume =
                Number.isFinite(
                    Number(favDrinkAvgVol)
                ) &&
                Number(favDrinkAvgVol) > 0
                    ? Number(favDrinkAvgVol)
                    : 200;

            const safeDrinkName =
                escapeHtml(
                    topDrinkName || 'bebidas'
                );

            /*
             * If the user is not #1, compare with the
             * member immediately above.
             */
            if (myIndex > 0) {
                const [
                    aboveUid,
                    aboveVolumeMl
                ] = ranked[myIndex - 1];

                const aboveName =
                    escapeHtml(
                        memberNames[aboveUid] ||
                        'o rival acima'
                    );

                const differenceMl = Math.max(
                    0,
                    aboveVolumeMl - myClanVolumeMl
                );

                const differenceLiters =
                    differenceMl / 1000;

                const equivalentDrinks = Math.max(
                    1,
                    Math.round(
                        differenceMl /
                        safeAverageVolume
                    )
                );

                const rivalRank = myIndex;

                clan.rivalLine =
                    `Ficaste a apenas <b>${differenceLiters.toFixed(1)} L</b> ` +
                    `(~${equivalentDrinks} ${safeDrinkName} de diferença) ` +
                    `de apanhar <b>${aboveName}</b> (#${rivalRank}).`;
            }

            /*
             * If the user is #1, compare the lead against
             * the member in second place.
             */
            if (
                myIndex === 0 &&
                ranked.length > 1
            ) {
                const [
                    belowUid,
                    belowVolumeMl
                ] = ranked[1];

                const belowName =
                    escapeHtml(
                        memberNames[belowUid] ||
                        'o 2.º lugar'
                    );

                const differenceMl = Math.max(
                    0,
                    myClanVolumeMl - belowVolumeMl
                );

                const differenceLiters =
                    differenceMl / 1000;

                const equivalentDrinks = Math.max(
                    1,
                    Math.round(
                        differenceMl /
                        safeAverageVolume
                    )
                );

                clan.rivalLine =
                    `Lideraste o clã com <b>+${differenceLiters.toFixed(1)} L</b> ` +
                    `de vantagem (~${equivalentDrinks} ${safeDrinkName}) ` +
                    `sobre <b>${belowName}</b>.`;
            }
        }

        /*
         * Count the months in which the current user
         * finished first.
         *
         * Firestore stores months 0-indexed ("0" = Jan .. "11" = Dec) via Date.getMonth().
         */
        for (let month = 0; month < 12; month++) {
            const monthMap =
                yearStats[String(month)] ||
                yearStats[
                    String(month).padStart(2, '0')
                ];

            if (
                !monthMap ||
                typeof monthMap !== 'object'
            ) {
                continue;
            }

            const monthRanking = Object.entries(
                monthMap
            )
                .map(([uid, rawVolume]) => {
                    const parsedVolume =
                        Number(rawVolume);

                    return [
                        uid,
                        Number.isFinite(parsedVolume)
                            ? Math.max(
                                0,
                                parsedVolume
                            )
                            : 0
                    ];
                })
                .filter(
                    ([, volumeMl]) =>
                        volumeMl > 0
                )
                .sort((a, b) => {
                    const volumeDifference =
                        b[1] - a[1];

                    if (volumeDifference !== 0) {
                        return volumeDifference;
                    }

                    return String(a[0]).localeCompare(
                        String(b[0])
                    );
                });

            if (
                monthRanking.length > 0 &&
                monthRanking[0][0] === currentUid
            ) {
                clan.top1Months += 1;
            }
        }

        /*
         * bossKills is not currently rendered in the new
         * 11-slide deck, but keeping it in the returned
         * data makes future slides possible without
         * another Firestore read.
         */
        const bossKills =
            clanData.bossKills &&
            typeof clanData.bossKills === 'object'
                ? clanData.bossKills
                : {};

        clan.bossKills = Object.values(
            bossKills
        ).reduce((sum, rawKills) => {
            const parsedKills =
                Number(rawKills);

            return sum + (
                Number.isFinite(parsedKills)
                    ? Math.max(0, parsedKills)
                    : 0
            );
        }, 0);

        return clan;
    } catch (error) {
        console.warn(
            'Wrapped clan fetch skipped:',
            error
        );

        return clan;
    }
}


function buildPersonaMetrics({
    totals,
    top,
    chaos,
    stamina,
    habits,
    trophies,
    clan
}) {
    return {
        totalDrinks:
            totals.totalDrinks,

        totalLiters:
            totals.totalLiters,

        avgAbv:
            totals.avgAbv,

        highAbvPct:
            totals.highAbvPct,

        afterMidnightPct:
            habits.afterMidnightPct,

        daytimePct:
            habits.daytimePct,

        /*
         * yearlyPersonas.js expects foodOnPct
         * as a 0–1 ratio, not the 0–100 display value.
         */
        foodOnPct:
            habits.foodOnRatio,

        /*
         * wrapped.js displays top.top1SharePct as 0–100,
         * while yearlyPersonas.js expects topSharePct
         * as a 0–1 ratio.
         */
        topSharePct:
            top.top1SharePct / 100,

        uniqueCount:
            top.uniqueCount,

        peakBac:
            chaos.peakBac,

        totalSessions:
            chaos.totalSessions,

        heavySessionsCount:
            chaos.heavySessionsCount,

        heavySessionPct:
            chaos.heavySessionPct,

        maxBurstCount:
            stamina.maxBurstCount,

        longestHours:
            stamina.longestHours,

        longSessionsCount:
            stamina.longSessionsCount,

        longSessionPct:
            stamina.longSessionPct,

        maxStreak:
            habits.maxStreak,

        maxDryDays:
            habits.maxDryDays,

        activeMonths:
            habits.activeMonths,

        monthlyConsistency:
            habits.monthlyConsistency,

        badgesCount:
            trophies.badgesCount,

        maxBadgeRarity:
            trophies.maxBadgeRarity,

        clanRank:
            clan.rank,

        clanSize:
            clan.size,

        clanSharePct:
            clan.sharePct,

        top1Months:
            clan.top1Months
    };
}


/**
 * Builds all values consumed by wrapped.js.
 *
 * The function performs no Firestore reads except the
 * single clan document read inside buildClanSection().
 *
 * @param {Array<object>} drinks
 * @param {object} profile
 * @param {number} year
 * @returns {Promise<object>}
 */
export async function computeWrappedData(
    drinks,
    profile,
    year
) {
    const safeDrinks =
        Array.isArray(drinks)
            ? drinks
            : [];

    const safeProfile =
        profile &&
        typeof profile === 'object'
            ? profile
            : {};

    const numericYear =
        Number.isInteger(Number(year))
            ? Number(year)
            : new Date().getFullYear();

    const yearDrinks = getDrinksByYear(
        safeDrinks,
        numericYear
    );

    const prevDrinks = getDrinksByYear(
        safeDrinks,
        numericYear - 1
    );

    if (yearDrinks.length === 0) {
        return {
            empty: true,
            year: numericYear
        };
    }

    const totals =
        buildTotals(yearDrinks);

    const first =
        buildFirstDrink(yearDrinks);

    const top =
        buildTopSection(yearDrinks);

    const {
        monthVolumes,
        monthCounts
    } = buildMonthVolumes(yearDrinks);

    const goldenMonth =
        buildGoldenMonth(
            monthVolumes,
            monthCounts,
            totals.totalVolMl
        );

    const chaos =
        buildChaosSection(
            yearDrinks,
            totals,
            safeProfile
        );

    const stamina =
        calcEnduranceAndSpeed(
            yearDrinks
        );

    const latestPour =
        buildLatestPour(
            yearDrinks
        );

    const habits =
        buildHabits(
            yearDrinks,
            numericYear,
            chaos.dayVolumes,
            monthVolumes
        );

    const timeMachine =
        buildTimeMachine(
            yearDrinks,
            prevDrinks,
            numericYear,
            totals
        );

    const trophies =
        buildTrophies(
            safeProfile,
            numericYear
        );

    /*
     * Waiting for the one clan read is necessary before
     * evaluating The Warlord and building the clan slide.
     */
    const clan =
        await buildClanSection(
            numericYear,
            top.top1Name,
            top.favDrinkAvgVol
        );

    const personaMetrics =
        buildPersonaMetrics({
            totals,
            top,
            chaos,
            stamina,
            habits,
            trophies,
            clan
        });

    return {
        empty: false,
        year: numericYear,

        first,
        totals,
        top,
        goldenMonth,
        chaos,
        stamina,
        latestPour,
        habits,
        timeMachine,
        trophies,
        clan,
        personaMetrics
    };
}