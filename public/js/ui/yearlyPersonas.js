// public/js/ui/yearlyPersonas.js

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

function clamp100(val) {
    return clamp(val, 0, 100);
}

/**
 * Evaluates a user's yearly drinking identity across 11 balanced archetypes.
 *
 * Key design principles:
 * 1. Every sub-metric is individually clamped so a single outlier cannot overflow a score to 100.
 * 2. Weights stay in a tight range (0.98 - 1.08) so every archetype is genuinely winnable.
 * 3. Single-night peaks (peakBac, maxBurstCount, longestHours) are paired with year-long
 *    habitual consistency (heavySessionPct, longSessionPct) so one party night never turns
 *    every drinker into The Berserker.
 */
export function evaluateYearlyIdentity(m) {
    const totalDrinks = m.totalDrinks || 0;
    const totalLiters = m.totalLiters || 0;
    const avgAbv = m.avgAbv || 0;
    const highAbvPct = m.highAbvPct || 0;
    const afterMidnightPct = m.afterMidnightPct || 0;
    const foodOnPct = m.foodOnPct || 0;
    const topSharePct = m.topSharePct || 0;
    const uniqueCount = m.uniqueCount || 0;
    const peakBac = m.peakBac || 0;
    const heavySessionPct = m.heavySessionPct || 0;
    const heavySessionsCount = m.heavySessionsCount || 0;
    const maxBurstCount = m.maxBurstCount || 0;
    const longestHours = m.longestHours || 0;
    const longSessionPct = m.longSessionPct || 0;
    const maxStreak = m.maxStreak || 0;
    const maxDryDays = m.maxDryDays || 0;
    const activeMonths = m.activeMonths || 0;
    const monthlyConsistency = m.monthlyConsistency || 0;
    const badgesCount = m.badgesCount || 0;
    const maxBadgeRarity = m.maxBadgeRarity || 0;
    const clanRank = m.clanRank || 0;
    const clanSize = m.clanSize || 0;
    const clanSharePct = m.clanSharePct || 0;
    const top1Months = m.top1Months || 0;

    const roster = [
        {
            id: 'warlord',
            title: 'The Warlord',
            trait: 'Clan Dominator',
            icon: '⚔️',
            color: '#FFD700',
            weight: 1.08,
            desc: 'Dominaste a tabela do clã ao longo do ano.',
            reason: top1Months > 0
                ? `${top1Months} ${top1Months === 1 ? 'mês' : 'meses'} em #1 no clã`
                : `#${clanRank} de ${clanSize} no clã`,
            baseScore: (() => {
                if (clanRank <= 0 || clanSize < 2) return 0;
                const sizeFactor = clanSize >= 4 ? 1.0 : clanSize === 3 ? 0.88 : 0.72;
                const monthsPts = clamp(top1Months / 6, 0, 1) * 55;
                const rankPts = clanRank === 1 ? 30 : clanRank === 2 ? 12 : 0;
                const sharePts = clamp((clanSharePct - 20) / 35, 0, 1) * 15;
                return clamp100((monthsPts + rankPts + sharePts) * sizeFactor);
            })()
        },

        {
            id: 'completionist',
            title: 'The Completionist',
            trait: 'Trophy Hunter',
            icon: '🏆',
            color: '#EA80FC',
            weight: 0.98,
            desc: 'Caçador implacável de badges e conquistas raras.',
            reason: `${badgesCount} badges desbloqueados`,
            baseScore: (() => {
                if (badgesCount < 8) return 0;
                const countPts = clamp((badgesCount - 8) / 28, 0, 1) * 70;
                const rarityPts = maxBadgeRarity >= 5 ? 30
                    : maxBadgeRarity === 4 ? 18
                    : maxBadgeRarity === 3 ? 8
                    : 0;
                return clamp100(countPts + rarityPts);
            })()
        },

        {
            id: 'nocturnal',
            title: 'Nocturnal Sovereign',
            trait: 'Night Owl',
            icon: '🦉',
            color: '#7B68EE',
            desc: 'A noite só começa verdadeiramente depois da meia-noite.',
            weight: 1.04,
            reason: `${Math.round(afterMidnightPct * 100)}% das bebidas após meia-noite`,
            baseScore: (() => {
                if (totalDrinks < 10) return 0;
                const pctPts = clamp((afterMidnightPct - 0.10) / 0.40, 0, 1) * 100;
                return clamp100(pctPts);
            })()
        },

        {
            id: 'berserker',
            title: 'The Berserker',
            trait: 'Chaos Agent',
            icon: '🔥',
            color: '#FF1744',
            desc: 'Picos explosivos de ritmo e intensidade máxima.',
            reason: heavySessionsCount >= 3
                ? `${heavySessionsCount} noites intensas · ${peakBac.toFixed(2)} g/L pico`
                : `${peakBac.toFixed(2)} g/L de TAS máxima`,
            weight: 1.00,
            baseScore: (() => {
                if (totalDrinks < 10) return 0;
                // Habitual intensity (45 pts): % of sessions reaching >= 1.2 g/L
                // One crazy party night out of 30 sessions scores only ~4 pts instead of 100!
                const habitPts = clamp(heavySessionPct / 0.35, 0, 1) * 45;
                // Peak BAC (30 pts): scales from 1.0 g/L to 3.2 g/L
                const peakPts = clamp((peakBac - 1.0) / 2.2, 0, 1) * 30;
                // Max 1h burst (25 pts): scales from 3 to 10 drinks/h
                const burstPts = clamp((maxBurstCount - 3) / 7, 0, 1) * 25;
                return clamp100(habitPts + peakPts + burstPts);
            })()
        },

        {
            id: 'marathoner',
            title: 'The Marathoner',
            trait: 'Endurance Engine',
            icon: '⏳',
            color: '#00E5FF',
            desc: 'Resistência pura: sessões longas e streaks imparáveis.',
            weight: 1.02,
            reason: `${longestHours.toFixed(1)}h na sessão mais longa · ${maxStreak}d streak`,
            baseScore: (() => {
                if (totalDrinks < 10) return 0;
                const longHabitPts = clamp(longSessionPct / 0.35, 0, 1) * 40;
                const longestPts = clamp((longestHours - 3) / 11, 0, 1) * 35;
                const streakPts = clamp((maxStreak - 2) / 10, 0, 1) * 25;
                return clamp100(longHabitPts + longestPts + streakPts);
            })()
        },

        {
            id: 'connoisseur',
            title: 'The Connoisseur',
            trait: 'Explorer',
            icon: '🧪',
            color: '#B388FF',
            desc: 'Curiosidade sem limites e variedade constante no copo.',
            weight: 1.04,
            reason: `${uniqueCount} bebidas diferentes`,
            baseScore: (() => {
                if (totalDrinks < 12) return 0;
                const uniquePts = clamp((uniqueCount - 4) / 20, 0, 1) * 65;
                // Penalize false explorers whose #1 drink is still 80% of all drinks
                const diversityPts = clamp(((1 - topSharePct) - 0.35) / 0.45, 0, 1) * 35;
                return clamp100(uniquePts + diversityPts);
            })()
        },

        {
            id: 'loyalist',
            title: 'The Loyalist',
            trait: 'Purist',
            icon: '⚓',
            color: '#4FC3F7',
            desc: 'Fidelidade inabalável à tua bebida de eleição.',
            weight: 1.04,
            reason: `${Math.round(topSharePct * 100)}% de fidelidade à bebida favorita`,
            baseScore: (() => {
                if (totalDrinks < 15) return 0;
                const loyaltyPts = clamp((topSharePct - 0.35) / 0.45, 0, 1) * 85;
                const focusBonus = uniqueCount <= 4 ? 15 : uniqueCount <= 7 ? 7 : 0;
                return clamp100(loyaltyPts + focusBonus);
            })()
        },

        {
            id: 'sniper',
            title: 'High-Octane Sniper',
            trait: 'Heavy Hitter',
            icon: '🎯',
            color: '#FF5252',
            desc: 'Menos água, mais octanas: preferência clara por destilados.',
            weight: 1.06,
            reason: `${Math.round(highAbvPct * 100)}% bebidas fortes · ${avgAbv.toFixed(1)}% ABV médio`,
            baseScore: (() => {
                if (totalDrinks < 10) return 0;
                const highAbvPts = clamp(highAbvPct / 0.40, 0, 1) * 65;
                const avgAbvPts = clamp((avgAbv - 7) / 15, 0, 1) * 35;
                return clamp100(highAbvPts + avgAbvPts);
            })()
        },

        {
            id: 'gastronome',
            title: 'The Gastronome',
            trait: 'Tactical Eater',
            icon: '🍽️',
            color: '#FF8A80',
            desc: 'Nunca entras em campo sem reforço no estômago.',
            weight: 1.02,
            reason: `${Math.round(foodOnPct * 100)}% dos registos com comida`,
            baseScore: (() => {
                if (totalDrinks < 12) return 0;
                return clamp100(clamp((foodOnPct - 0.15) / 0.65, 0, 1) * 100);
            })()
        },

        {
            id: 'tidebringer',
            title: 'The Tidebringer',
            trait: 'Steady Force',
            icon: '🌊',
            color: '#26C6DA',
            weight: 1.02,
            desc: 'Não houve época baixa. Estiveste presente o ano inteiro.',
            reason: `Ativo em ${activeMonths} de 12 meses`,
            baseScore: (() => {
                if (activeMonths < 8) return 0;
                const activeMonthsScore = clamp((activeMonths - 6) / 6, 0, 1) * 50;
                const consistencyScore = clamp((monthlyConsistency - 0.45) / 0.45, 0, 1) * 50;
                const dryPenalty = clamp((maxDryDays - 14) / 45, 0, 1) * 25;
                return clamp100(activeMonthsScore + consistencyScore - dryPenalty);
            })()
        },

        {
            id: 'tavern',
            title: 'Tavern Legend',
            trait: 'Volume Titan',
            icon: '🍻',
            color: '#FF9800',
            desc: 'Volume bruto de respeito do primeiro ao último mês.',
            weight: 1.00,
            reason: `${totalLiters.toFixed(1)} L consumidos`,
            baseScore: (() => {
                const volPts = clamp((totalLiters - 15) / 115, 0, 1) * 80;
                const cntPts = clamp((totalDrinks - 40) / 360, 0, 1) * 20;
                return clamp100(volPts + cntPts);
            })()
        }
    ];

    const scored = roster
        .map(a => ({
            ...a,
            finalScore: a.baseScore * a.weight,
            strength: Math.round(a.baseScore)
        }))
        .sort((a, b) => b.finalScore - a.finalScore);

    if ((scored[0]?.baseScore || 0) < 35) {
        const fallbackStrength = Math.max(
            50,
            Math.round(100 - (scored[0]?.baseScore || 0))
        );

        return {
            main: {
                id: 'casual',
                title: 'The Casual',
                trait: 'Social Sipper',
                icon: '🥂',
                color: '#64FFDA',
                desc: 'Presença descontraída, sem pressas e sempre na boa onda.',
                reason: 'Sem padrões extremos este ano',
                strength: fallbackStrength,
                baseScore: fallbackStrength
            },
            secondaries: scored
                .filter(a => a.baseScore >= 25)
                .slice(0, 2)
        };
    }

    const main = {
        ...scored[0],
        strength: Math.round(scored[0].baseScore)
    };

    const secondaries = scored
        .slice(1)
        .filter(a => a.baseScore >= 40)
        .slice(0, 3)
        .map(s => ({
            id: s.id,
            title: s.title,
            trait: s.trait,
            icon: s.icon,
            color: s.color,
            reason: s.reason,
            strength: Math.round(s.baseScore)
        }));

    return {
        main,
        secondaries
    };
}
