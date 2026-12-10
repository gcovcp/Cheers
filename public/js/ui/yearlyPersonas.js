// public/js/ui/yearlyPersonas.js

function clamp100(val) {
    return Math.max(0, Math.min(100, val));
}

export function evaluateYearlyIdentity(m) {
    const roster = [
        {
            id: 'warlord',
            title: 'The Warlord',
            trait: 'Clan Dominator',
            icon: '⚔️',
            color: '#FFD700',
            weight: 1.6,
            desc: 'Dominaste a tabela do clã ao longo do ano.',
            reason: `${m.top1Months || 0} meses em #1`,
            baseScore: clamp100(
                ((m.top1Months || 0) * 28) +
                (m.clanRank === 1 ? 35 : m.clanRank === 2 ? 15 : 0)
            )
        },

        {
            id: 'completionist',
            title: 'The Completionist',
            trait: 'Trophy Hunter',
            icon: '🏆',
            color: '#EA80FC',
            weight: 1.35,
            desc: 'Caçador implacável de badges e conquistas raras.',
            reason: `${m.badgesCount || 0} badges desbloqueados`,
            baseScore: clamp100(
                (Math.sqrt(m.badgesCount || 0) * 16) +
                ((m.maxBadgeRarity || 0) * 5)
            )
        },

        {
            id: 'nocturnal',
            title: 'Nocturnal Sovereign',
            trait: 'Night Owl',
            icon: '🦉',
            color: '#7B68EE',
            desc: 'A noite só começa verdadeiramente depois da meia-noite.',
            weight: 1.3,
            reason: `${Math.round((m.afterMidnightPct || 0) * 100)}% das bebidas após meia-noite`,
            baseScore: clamp100(
                ((m.afterMidnightPct || 0) / 0.50) * 100
            )
        },

        {
            id: 'berserker',
            title: 'The Berserker',
            trait: 'Chaos Agent',
            icon: '🔥',
            color: '#FF1744',
            desc: 'Picos explosivos de ritmo e intensidade máxima.',
            weight: 1.4,
            reason: `${(m.peakBac || 0).toFixed(2)} g/L de TAS máxima`,
            baseScore: clamp100(
                (((m.peakBac || 0) / 2.2) * 55) +
                (((m.maxBurstCount || 0) / 6) * 45)
            )
        },

        {
            id: 'marathoner',
            title: 'The Marathoner',
            trait: 'Endurance Engine',
            icon: '⏳',
            color: '#00E5FF',
            desc: 'Resistência pura: sessões longas e streaks imparáveis.',
            weight: 1.3,
            reason: `${(m.longestHours || 0).toFixed(1)}h na sessão mais longa`,
            baseScore: clamp100(
                (((m.longestHours || 0) / 12) * 55) +
                (((m.maxStreak || 0) / 10) * 45)
            )
        },

        {
            id: 'connoisseur',
            title: 'The Connoisseur',
            trait: 'Explorer',
            icon: '🧪',
            color: '#B388FF',
            desc: 'Curiosidade sem limites e variedade constante no copo.',
            weight: 1.3,
            reason: `${m.uniqueCount || 0} bebidas diferentes`,
            baseScore: clamp100(
                ((m.uniqueCount || 0) / 18) * 100
            )
        },

        {
            id: 'loyalist',
            title: 'The Loyalist',
            trait: 'Purist',
            icon: '⚓',
            color: '#4FC3F7',
            desc: 'Fidelidade inabalável à tua bebida de eleição.',
            weight: 1.2,
            reason: `${Math.round((m.topSharePct || 0) * 100)}% de fidelidade à bebida favorita`,
            baseScore:
                (m.totalDrinks || 0) >= 10
                    ? clamp100(
                        ((((m.topSharePct || 0) - 0.25) / 0.50) * 100)
                    )
                    : 0
        },

        {
            id: 'sniper',
            title: 'High-Octane Sniper',
            trait: 'Heavy Hitter',
            icon: '🎯',
            color: '#FF5252',
            desc: 'Menos água, mais octanas: preferência clara por destilados.',
            weight: 1.4,
            reason: `${Math.round((m.highAbvPct || 0) * 100)}% bebidas fortes`,
            baseScore: clamp100(
                (((m.highAbvPct || 0) / 0.45) * 60) +
                ((((m.avgAbv || 0) - 5) / 15) * 40)
            )
        },

        {
            id: 'gastronome',
            title: 'The Gastronome',
            trait: 'Tactical Eater',
            icon: '🍽️',
            color: '#FF8A80',
            desc: 'Nunca entras em campo sem reforço no estômago.',
            weight: 1.2,
            reason: `${Math.round((m.foodOnPct || 0) * 100)}% dos registos com comida`,
            baseScore: clamp100(
                ((m.foodOnPct || 0) / 0.75) * 100
            )
        },

        {
            id: 'tidebringer',
            title: 'The Tidebringer',
            trait: 'Steady Force',
            icon: '🌊',
            color: '#26C6DA',
            weight: 1.2,
            desc: 'Não houve época baixa. Estiveste presente o ano inteiro.',
            reason: `Ativo em ${m.activeMonths || 0} de 12 meses`,
            baseScore: (() => {

                const activeMonthsScore =
                    ((m.activeMonths || 0) / 12) * 55;

                const consistencyScore =
                    (m.monthlyConsistency || 0) * 35;

                const dryPenalty =
                    Math.min((m.maxDryDays || 0), 60) * 0.5;

                return clamp100(
                    activeMonthsScore +
                    consistencyScore -
                    dryPenalty
                );
            })()
        },

        {
            id: 'tavern',
            title: 'Tavern Legend',
            trait: 'Volume Titan',
            icon: '🍻',
            color: '#FF9800',
            desc: 'Volume bruto de respeito do primeiro ao último mês.',
            weight: 1.0,
            reason: `${(m.totalLiters || 0).toFixed(1)} L consumidos`,
            baseScore: clamp100(
                ((m.totalLiters || 0) / 120) * 100
            )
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