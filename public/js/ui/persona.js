// public/js/ui/persona.js
// NO ?v= tags. No external dependencies.
import { getAdjustedDate } from './shared.js';
import { auth } from '../auth.js';
import { saveUserProfile } from '../db.js';

// ============================================================
// PERSONA DEFINITIONS (All 15 Archetypes!)
// ============================================================
const PERSONAS = [
    {
        id: 'night_owl',
        title: 'The Night Owl',
        subtitle: 'Creature of the Dark',
        tagline: 'You come alive when everyone else goes to bed. Darkness is just ambiance.',
        icon: '🦉',
        gradient: 'linear-gradient(145deg, #0a0a1a, #1a1a3e, #0d0d2b)',
        accent: '#7B68EE',
        criteria: 'Log a high percentage of your drinks after midnight and start your sessions after 9 PM.',
        score: (s) => (s.drinkAfterMidnightPct * 40) + (s.peakHour >= 22 || s.peakHour <= 4 ? 40 : 0) + (s.avgSessionStart >= 21 ? 20 : 0),
    },
    {
        id: 'weekend_warrior',
        title: 'Weekend Warrior',
        subtitle: 'Mon–Thu: Professional. Fri–Sun: Legend.',
        tagline: 'You save yourself all week for the grand finale. Respect.',
        icon: '⚔️',
        gradient: 'linear-gradient(145deg, #1a0a00, #3d1a00, #1a0a00)',
        accent: '#FF6B35',
        criteria: 'Consume the majority of your weekly volume on Fridays, Saturdays, and Sundays.',
        score: (s) => {
            const wkPct = s.weekendDrinkPct;
            return (wkPct * 50) + (wkPct > 0.7 ? 40 : 0) + (s.activeDays <= 3 ? 15 : 0);
        },
    },
    {
        id: 'methodical',
        title: 'Methodical Sipper',
        subtitle: 'Precision Drinking',
        tagline: 'Every drink is a considered decision. You don\'t drink — you curate.',
        icon: '🎯',
        gradient: 'linear-gradient(145deg, #001a0a, #003d1a, #001a0a)',
        accent: '#00C853',
        criteria: 'Keep your ABV low, eat food with your drinks, and maintain a highly consistent drinking schedule.',
        score: (s) => {
            const lowAbv = s.avgAbv < 8 ? 30 : s.avgAbv < 15 ? 15 : 0;
            const foodBonus = s.foodOnPct > 0.6 ? 30 : s.foodOnPct > 0.3 ? 15 : 0;
            const consistent = s.hourStdDev < 3 ? 25 : s.hourStdDev < 5 ? 10 : 0;
            return lowAbv + foodBonus + consistent;
        },
    },
    {
        id: 'chaos',
        title: 'The Chaos Agent',
        subtitle: 'No Rules. No Regrets.',
        tagline: 'Predictability is for beginners. You drink on your own timeline.',
        icon: '🌪️',
        gradient: 'linear-gradient(145deg, #1a001a, #3d003d, #1a001a)',
        accent: '#E91E63',
        criteria: 'Drink higher ABV, skip the food, and log drinks at completely random, erratic hours.',
        score: (s) => {
            const highAbv = s.avgAbv > 20 ? 35 : s.avgAbv > 12 ? 15 : 0;
            const noFood  = s.foodOnPct < 0.1 ? 30 : s.foodOnPct < 0.3 ? 10 : 0;
            const erratic = s.hourStdDev > 6 ? 30 : s.hourStdDev > 4 ? 15 : 0;
            return highAbv + noFood + erratic;
        },
    },
    {
        id: 'social',
        title: 'Social Catalyst',
        subtitle: 'The Party Starts With You',
        tagline: 'You\'re not drinking — you\'re facilitating human connection. Mostly.',
        icon: '🥂',
        gradient: 'linear-gradient(145deg, #1a1a00, #3d3d00, #1a1a00)',
        accent: '#FFD700',
        criteria: 'Log a wide variety of unique drinks during long sessions that peak in the evening.',
        score: (s) => {
            const variety = s.uniqueDrinkNames > 6 ? 35 : s.uniqueDrinkNames > 3 ? 15 : 0;
            const longSess = s.avgSessionSpanHrs > 4 ? 30 : s.avgSessionSpanHrs > 2 ? 10 : 0;
            const evening  = s.peakHour >= 19 && s.peakHour <= 23 ? 25 : 0;
            return variety + longSess + evening;
        },
    },
    {
        id: 'early_bird',
        title: 'The Early Bird',
        subtitle: 'The Sun Is Still Up. So Are You.',
        tagline: 'Brunch is not a meal. It\'s a philosophy. And you\'ve fully committed.',
        icon: '☀️',
        gradient: 'linear-gradient(145deg, #1a0f00, #2d1f00, #1a1500)',
        accent: '#FFC107',
        criteria: 'Start your sessions early and hit your peak drinking hours during the daytime (10 AM - 4 PM).',
        score: (s) => (s.peakHour >= 10 && s.peakHour <= 16 ? 50 : 0) + (s.avgSessionStart <= 14 ? 40 : 0) + (s.foodOnPct > 0.5 ? 15 : 0),
    },
    {
        id: 'iron_liver',
        title: 'The Iron Liver',
        subtitle: 'Built Different',
        tagline: 'Your body has simply accepted alcohol as a food group. Respect.',
        icon: '🛡️',
        gradient: 'linear-gradient(145deg, #0a0000, #2d0000, #0a0000)',
        accent: '#FF1744',
        criteria: 'Log a massive amount of volume (5L+) across 5 or more active days in a week.',
        score: (s) => {
            const vol = s.totalVolMl >= 8000 ? 40 : s.totalVolMl >= 5000 ? 20 : 0;
            const days = s.activeDays >= 6 ? 40 : s.activeDays >= 5 ? 20 : 0;
            const abv  = s.avgAbv > 15 ? 20 : 0;
            return vol + days + abv;
        },
    },
    {
        id: 'ghost',
        title: 'The Ghost',
        subtitle: 'Were You Even Here?',
        tagline: 'One drink. Logged with precision. Gone before anyone noticed.',
        icon: '👻',
        gradient: 'linear-gradient(145deg, #111111, #1a1a1a, #111111)',
        accent: '#888888',
        criteria: 'Log a very small handful of drinks (1-3) with low overall volume for the entire week.',
        score: (s) => {
            const few    = s.totalDrinks <= 3 ? 50 : s.totalDrinks <= 6 ? 20 : 0;
            const lowVol = s.totalVolMl < 1000 ? 40 : s.totalVolMl < 2000 ? 15 : 0;
            return few + lowVol;
        },
    },
    {
        id: 'loyalist',
        title: 'The Loyalist',
        subtitle: 'Undying Devotion',
        tagline: 'Why mess with perfection? You know exactly what you like, and you refuse to stray.',
        icon: '⚓',
        gradient: 'linear-gradient(145deg, #001a33, #003366, #001a33)',
        accent: '#4FC3F7',
        criteria: 'Stick to exactly one type of drink for the entire week, logging at least 5 of them.',
        score: (s) => (s.uniqueDrinkNames === 1 && s.totalDrinks >= 5 ? 60 + s.totalDrinks : 0),
    },
    {
        id: 'mixologist',
        title: 'The Explorer',
        subtitle: 'A Liquid Journey',
        tagline: 'You treat the bar menu like a checklist. Life is too short to drink the same thing twice.',
        icon: '🧪',
        gradient: 'linear-gradient(145deg, #1a0033, #330066, #1a0033)',
        accent: '#B388FF',
        criteria: 'Drink a wide variety. Over 60% of your total drinks must be entirely unique.',
        score: (s) => (s.totalDrinks >= 5 && (s.uniqueDrinkNames / s.totalDrinks) > 0.6 ? 60 + (s.uniqueDrinkNames * 5) : 0),
    },
    {
        id: 'sprinter',
        title: 'The Sprinter',
        subtitle: 'Fast & Furious',
        tagline: 'You don\'t linger. You arrive, you conquer, and you leave the damage in your wake.',
        icon: '⚡',
        gradient: 'linear-gradient(145deg, #333300, #666600, #333300)',
        accent: '#FFFF00',
        criteria: 'Log a decent amount of volume (2L+) but keep your average sessions incredibly short (under 1.5h).',
        score: (s) => (s.avgSessionSpanHrs > 0 && s.avgSessionSpanHrs < 1.5 && s.totalVolMl >= 2000 ? 60 : 0),
    },
    {
        id: 'marathoner',
        title: 'The Marathoner',
        subtitle: 'Pacing is Everything',
        tagline: 'You aren\'t drinking to get drunk. You\'re drinking to maintain a 12-hour conversational buzz.',
        icon: '🐢',
        gradient: 'linear-gradient(145deg, #00331a, #006633, #00331a)',
        accent: '#69F0AE',
        criteria: 'Maintain very long drinking sessions (5+ hours) while keeping the average alcohol content relatively low.',
        score: (s) => (s.avgSessionSpanHrs >= 5 && s.avgAbv <= 8 ? 60 + s.avgSessionSpanHrs * 2 : 0),
    },
    {
        id: 'flash_flood',
        title: 'The Flash Flood',
        subtitle: '0 to 100 Real Quick',
        tagline: 'You were completely sober for 6 days... and then Friday happened.',
        icon: '🌊',
        gradient: 'linear-gradient(145deg, #001a4d, #003399, #001a4d)',
        accent: '#82B1FF',
        criteria: 'Drink an enormous amount of volume (4L+) all crammed into a single active day.',
        score: (s) => (s.activeDays === 1 && s.totalVolMl >= 4000 ? 70 + (s.totalVolMl / 1000) : 0),
    },
    {
        id: 'unwinder',
        title: 'The 9-to-5er',
        subtitle: 'Taking the Edge Off',
        tagline: 'A single drink after work to separate the spreadsheet from the sofa.',
        icon: '💼',
        gradient: 'linear-gradient(145deg, #331a00, #663300, #331a00)',
        accent: '#FFB74D',
        criteria: 'Drink steadily across 4+ days of the week, but avoid heavy volume and weekend binges.',
        score: (s) => (s.weekendDrinkPct < 0.3 && s.activeDays >= 4 && s.totalVolMl < 4000 ? 60 : 0),
    },
    {
        id: 'gastronome',
        title: 'The Gastronome',
        subtitle: 'Culinary Pairing',
        tagline: 'Alcohol is merely an accessory to a good meal. You rarely drink on an empty stomach.',
        icon: '🍽️',
        gradient: 'linear-gradient(145deg, #4d001a, #990033, #4d001a)',
        accent: '#FF8A80',
        criteria: 'Log the vast majority of your drinks (80%+) with the Food toggle ON.',
        score: (s) => (s.foodOnPct >= 0.8 && s.totalDrinks >= 3 ? 60 + (s.foodOnPct * 20) : 0),
    }
];

let cachedDrinks = [];
let cachedProfile = {};

// ============================================================
// STATS CALCULATION (7-Day Rolling Window)
// ============================================================
function calcWeekStats(drinks, referenceDate = Date.now()) {
    const now     = referenceDate;
    const sevenDaysAgo = now - 7 * 24 * 3600 * 1000;

    const week = drinks.filter(d => {
        const t = d.timestamp?.toDate ? d.timestamp.toDate().getTime() : new Date(d.timestamp).getTime();
        return t >= sevenDaysAgo && t <= now;
    }).map(d => ({
        ...d,
        _time: d.timestamp?.toDate ? d.timestamp.toDate().getTime() : new Date(d.timestamp).getTime(),
    })).sort((a, b) => a._time - b._time);

    if (week.length === 0) return null;

    const totalDrinks  = week.length;
    const totalVolMl   = week.reduce((s, d) => s + (Number(d.volume) || 0), 0);
    const avgAbv       = week.reduce((s, d) => {
        let abv = Number(d.abv) || 0;
        if (abv > 0 && abv < 1.0) abv *= 100; 
        return s + abv;
    }, 0) / totalDrinks;

    const foodOnCount  = week.filter(d => d.food === true).length;
    const foodOnPct    = foodOnCount / totalDrinks;

    const rawHours = week.map(d => new Date(d._time).getHours());
    const shiftedHours = rawHours.map(h => (h < 7) ? h + 24 : h);

    const meanHour = shiftedHours.reduce((s, h) => s + h, 0) / shiftedHours.length;
    const hourStdDev = Math.sqrt(shiftedHours.reduce((s, h) => s + (h - meanHour) ** 2, 0) / shiftedHours.length);

    const hourCounts = {};
    rawHours.forEach(h => hourCounts[h] = (hourCounts[h] || 0) + 1);
    const peakHour = parseInt(Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0][0]);

    const afterMidnight = rawHours.filter(h => h >= 0 && h < 7).length;
    const drinkAfterMidnightPct = afterMidnight / totalDrinks;

    const weekendDays  = new Set([0, 5, 6]);
    const weekendCount = week.filter(d => weekendDays.has(new Date(d._time).getDay())).length;
    const weekendDrinkPct = weekendCount / totalDrinks;

    const activeDaySet = new Set(week.map(d => getAdjustedDate(new Date(d._time)).toDateString()));
    const activeDays   = activeDaySet.size;

    const dayGroups = {};
    week.forEach(d => {
        const key = getAdjustedDate(new Date(d._time)).toDateString();
        if (!dayGroups[key]) dayGroups[key] = [];
        dayGroups[key].push(d._time);
    });

    let totalSpanHrs = 0, sessionCount = 0, totalStartHr = 0;
    for (const key in dayGroups) {
        const times = dayGroups[key];
        totalSpanHrs += (Math.max(...times) - Math.min(...times)) / 3600000;
        const sessionStartRaw = new Date(Math.min(...times)).getHours();
        totalStartHr += (sessionStartRaw < 7) ? sessionStartRaw + 24 : sessionStartRaw;
        sessionCount++;
    }
    const avgSessionSpanHrs = sessionCount > 0 ? totalSpanHrs / sessionCount : 0;
    const avgSessionStart   = sessionCount > 0 ? totalStartHr / sessionCount : 12;

    const uniqueDrinkNames = new Set(week.map(d => (d.drinkName || '').toLowerCase().trim())).size;

    const nameCounts = {};
    week.forEach(d => { const n = (d.drinkName||'Unknown').toLowerCase().trim(); nameCounts[n] = (nameCounts[n]||0)+1; });
    const favouriteDrinkRaw = Object.entries(nameCounts).sort((a,b) => b[1]-a[1])[0][0];
    const favouriteDrink = favouriteDrinkRaw.charAt(0).toUpperCase() + favouriteDrinkRaw.slice(1);
    const favouriteCount = nameCounts[favouriteDrinkRaw];

    const dayVolumes = {};
    week.forEach(d => {
        const key = getAdjustedDate(new Date(d._time)).toDateString();
        dayVolumes[key] = (dayVolumes[key]||0) + (Number(d.volume)||0);
    });
    const bestDay    = Object.entries(dayVolumes).sort((a,b)=>b[1]-a[1])[0];
    const bestDayStr = new Date(bestDay[0]).toLocaleDateString(undefined, { weekday: 'long' });
    const bestDayVol = bestDay[1];

    return {
        totalDrinks, totalVolMl, avgAbv, foodOnPct,
        peakHour, hourStdDev, drinkAfterMidnightPct,
        weekendDrinkPct, activeDays,
        avgSessionSpanHrs, avgSessionStart,
        uniqueDrinkNames, favouriteDrink, favouriteCount,
        bestDayStr, bestDayVol, week,
    };
}

function pickPersona(stats) {
    return PERSONAS
        .map(p => ({ ...p, _score: p.score(stats) }))
        .sort((a, b) => b._score - a._score)[0];
}

function formatHour(h) {
    if (h === 0)  return '12 AM';
    if (h === 12) return '12 PM';
    return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

// ============================================================
// MODALS AND UI
// ============================================================
function ensurePersonaModals() {
    if (document.getElementById('personaWrapModal')) return;

    const style = document.createElement('style');
    style.id = 'persona-styles';
    style.innerHTML = `
        .persona-modal-bg {
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.92);
            z-index: 99995;
            display: none;
            justify-content: center;
            align-items: center;
            padding: 16px;
            backdrop-filter: blur(8px);
        }
        .persona-modal-bg.open { display: flex; }
        
        .persona-card-in {
            width: 100%;
            max-width: 380px;
            animation: personaIn 0.45s cubic-bezier(.34,1.56,.64,1) forwards;
        }
        @keyframes personaIn {
            from { opacity:0; transform:scale(0.85) translateY(30px); }
            to   { opacity:1; transform:scale(1) translateY(0); }
        }
        .persona-close-btn {
            position:absolute; top:20px; right:20px;
            background:rgba(255,255,255,0.1); border:none;
            color:#fff; width:36px; height:36px; border-radius:50%;
            cursor:pointer; font-size:20px; display:flex;
            align-items:center; justify-content:center;
            z-index: 99996;
        }
        .album-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-top: 16px;
        }
        .album-card {
            border-radius: 12px;
            padding: 12px 6px;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            border: 1px solid rgba(255,255,255,0.1);
            position: relative;
            overflow: hidden;
            aspect-ratio: 1 / 1.1;
            cursor: pointer;
            transition: transform 0.15s ease;
        }
        .album-card:active {
            transform: scale(0.95);
        }
        .album-card.locked {
            background: #111 !important;
            border: 1px dashed rgba(255,255,255,0.1) !important;
            filter: grayscale(100%);
            opacity: 0.6;
        }
    `;
    document.head.appendChild(style);

    // 1. Wrap Modal
    const wrapModal = document.createElement('div');
    wrapModal.id = 'personaWrapModal';
    wrapModal.className = 'persona-modal-bg';
    wrapModal.innerHTML = `
        <button class="persona-close-btn" onclick="document.getElementById('personaWrapModal').classList.remove('open')">✕</button>
        <div id="personaWrapInner" class="persona-card-in">
            <div id="personaCardSlot"></div>
            <button id="personaShareBtn" style="width:100%; margin-top:12px; padding:14px; border-radius:12px; border:none; cursor:pointer; font-weight:bold; display:flex; align-items:center; justify-content:center; gap:8px;">
                <span class="material-symbols-rounded" style="font-size:18px;">share</span> Share Persona
            </button>
        </div>
    `;

    // 2. Album Modal (Now with dynamic out of 15 count)
    const albumModal = document.createElement('div');
    albumModal.id = 'personaAlbumModal';
    albumModal.className = 'persona-modal-bg';
    albumModal.innerHTML = `
        <button class="persona-close-btn" onclick="document.getElementById('personaAlbumModal').classList.remove('open')">✕</button>
        <div class="persona-card-in" style="max-width: 420px; background:var(--bg-card); padding:24px 16px; border-radius:20px; border:1px solid var(--border-color); max-height: 85vh; overflow-y: auto;">
            <div style="text-align:center;">
                <span class="material-symbols-rounded" style="font-size:40px; color:var(--accent-primary);">style</span>
                <h2 style="margin:5px 0 0 0;">Persona Album</h2>
                <div style="font-size:12px; color:var(--text-secondary); margin-top:5px;" id="albumCountText">
                    Collected: 0 / 15
                </div>
            </div>
            <div id="albumGridSlot" class="album-grid"></div>
        </div>
    `;

    // 3. Persona Details Modal (How to unlock)
    const detailsModal = document.createElement('div');
    detailsModal.id = 'personaDetailsModal';
    detailsModal.className = 'persona-modal-bg';
    detailsModal.style.zIndex = '99998'; 
    detailsModal.innerHTML = `
        <div class="persona-card-in" style="background:var(--bg-card); padding:30px 24px 24px; border-radius:20px; border:1px solid var(--border-color); position:relative; text-align:center;">
            <button class="persona-close-btn" style="top:12px; right:12px; width:30px; height:30px; font-size:16px;" onclick="document.getElementById('personaDetailsModal').classList.remove('open')">✕</button>
            
            <div id="pdIcon" style="font-size:64px; margin-bottom:12px; line-height:1;"></div>
            <div id="pdTitle" style="font-size:24px; font-weight:900; color:#fff; line-height:1.1; margin-bottom:6px; letter-spacing:-0.5px;"></div>
            <div id="pdSubtitle" style="font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1px; margin-bottom:16px;"></div>
            <div id="pdTagline" style="font-size:13px; color:rgba(255,255,255,0.6); font-style:italic; margin-bottom:24px; padding:0 10px; line-height:1.4;"></div>
            
            <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:16px; text-align:left;">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px;">
                    <span class="material-symbols-rounded" style="font-size:16px; color:var(--text-secondary);">key</span>
                    <span style="font-size:10px; color:var(--text-secondary); text-transform:uppercase; letter-spacing:1px; font-weight:bold;">How to Unlock</span>
                </div>
                <div id="pdCriteria" style="font-size:13px; color:#fff; font-weight:bold; line-height:1.4;"></div>
            </div>
        </div>
    `;

    document.querySelector('.app-container').appendChild(wrapModal);
    document.querySelector('.app-container').appendChild(albumModal);
    document.querySelector('.app-container').appendChild(detailsModal);

    wrapModal.addEventListener('click', (e) => { if (e.target === wrapModal) wrapModal.classList.remove('open'); });
    albumModal.addEventListener('click', (e) => { if (e.target === albumModal) albumModal.classList.remove('open'); });
    detailsModal.addEventListener('click', (e) => { if (e.target === detailsModal) detailsModal.classList.remove('open'); });

    window.showPersonaDetails = (id) => {
        const p = PERSONAS.find(x => x.id === id);
        if (!p) return;
        
        const unlocked = cachedProfile.unlockedPersonas || [];
        const isUnlocked = unlocked.includes(p.id);

        document.getElementById('pdIcon').innerText = isUnlocked ? p.icon : '🔒';
        document.getElementById('pdIcon').style.filter = isUnlocked ? `drop-shadow(0 0 16px ${p.accent}66)` : 'none';
        
        document.getElementById('pdTitle').innerText = isUnlocked ? p.title : 'Unknown Persona';
        
        document.getElementById('pdSubtitle').innerText = isUnlocked ? p.subtitle : 'Keep drinking to reveal';
        document.getElementById('pdSubtitle').style.color = isUnlocked ? p.accent : 'rgba(255,255,255,0.3)';
        
        document.getElementById('pdTagline').innerText = isUnlocked ? `"${p.tagline}"` : '"The algorithm is watching. Alter your drinking habits to discover new archetypes."';
        
        document.getElementById('pdCriteria').innerText = p.criteria;

        document.getElementById('personaDetailsModal').classList.add('open');
    };
}

function buildPersonaCard(persona, stats) {
    const totalLitres  = (stats.totalVolMl / 1000).toFixed(1);
    const peakHourStr  = formatHour(stats.peakHour);
    const sessionStr   = stats.avgSessionSpanHrs >= 1 ? `${stats.avgSessionSpanHrs.toFixed(1)}h avg` : `${Math.round(stats.avgSessionSpanHrs * 60)}m avg`;
    const foodStr      = `${Math.round(stats.foodOnPct * 100)}% food`;
    const weekStr      = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

    return `
        <div style="background:${persona.gradient}; border-radius:20px; padding:28px 22px 24px; min-height:480px; display:flex; flex-direction:column; position:relative; overflow:hidden; font-family:'Roboto',sans-serif;">
            <div style="position:absolute; top:-40px; right:-40px; width:180px; height:180px; background:${persona.accent}22; border-radius:50%; filter:blur(40px); pointer-events:none;"></div>
            <div style="position:absolute; bottom:-60px; left:-40px; width:220px; height:220px; background:${persona.accent}11; border-radius:50%; filter:blur(60px); pointer-events:none;"></div>

            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:20px;">
                <div>
                    <div style="font-size:10px; font-weight:bold; letter-spacing:2px; text-transform:uppercase; color:${persona.accent}; margin-bottom:4px;">Weekly Persona</div>
                    <div style="font-size:10px; color:rgba(255,255,255,0.4);">${weekStr}</div>
                </div>
                <div style="font-size:11px; font-weight:bold; color:rgba(255,255,255,0.3); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:4px 8px;">🍻 Cheers</div>
            </div>

            <div style="text-align:center; margin:10px 0 24px;">
                <div style="font-size:64px; line-height:1; margin-bottom:12px; filter:drop-shadow(0 0 20px ${persona.accent}66);">${persona.icon}</div>
                <div style="font-size:24px; font-weight:900; color:#fff; letter-spacing:-0.5px; line-height:1.1; margin-bottom:6px;">${persona.title}</div>
                <div style="font-size:13px; font-weight:bold; color:${persona.accent}; text-transform:uppercase; letter-spacing:1px; margin-bottom:12px;">${persona.subtitle}</div>
                <div style="font-size:12px; color:rgba(255,255,255,0.55); line-height:1.5; max-width:280px; margin:0 auto; font-style:italic;">"${persona.tagline}"</div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:16px;">
                ${[
                    { label: 'Volume', value: totalLitres + ' L', icon: '💧' },
                    { label: 'Drinks', value: stats.totalDrinks, icon: '🍺' },
                    { label: 'Peak Hour', value: peakHourStr, icon: '⏰' },
                    { label: 'Active', value: stats.activeDays + ' / 7 d', icon: '📅' },
                    { label: 'Avg Session', value: sessionStr, icon: '⏱️' },
                    { label: 'Discipline', value: foodStr, icon: '🥖' },
                ].map(item => `
                    <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:10px 12px;">
                        <div style="font-size:9px; color:rgba(255,255,255,0.4); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">${item.icon} ${item.label}</div>
                        <div style="font-size:15px; font-weight:bold; color:#fff;">${item.value}</div>
                    </div>
                `).join('')}
            </div>

            <div style="background:rgba(255,255,255,0.05); border:1px solid ${persona.accent}33; border-radius:12px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <div style="font-size:9px; color:rgba(255,255,255,0.4); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:3px;">⭐ Drink of the Week</div>
                    <div style="font-size:15px; font-weight:bold; color:#fff;">${stats.favouriteDrink}</div>
                </div>
                <div style="font-size:11px; color:${persona.accent}; font-weight:bold; background:${persona.accent}22; border-radius:8px; padding:4px 8px;">×${stats.favouriteCount}</div>
            </div>
        </div>
    `;
}

// ============================================================
// PUBLIC EXPORTS
// ============================================================

export function initPersona(drinks, profile) {
    cachedDrinks = drinks || [];
    cachedProfile = profile || {};
    ensurePersonaModals();

    const stats = calcWeekStats(cachedDrinks);
    if (stats && auth.currentUser) {
        const currentPersona = pickPersona(stats);
        const unlocked = cachedProfile.unlockedPersonas || [];
        
        if (!unlocked.includes(currentPersona.id)) {
            unlocked.push(currentPersona.id);
            cachedProfile.unlockedPersonas = unlocked;
            saveUserProfile(auth.currentUser.uid, { unlockedPersonas: unlocked });
        }
    }
}

export function openPersonaCard() {
    ensurePersonaModals();
    const modal = document.getElementById('personaWrapModal');
    const slot  = document.getElementById('personaCardSlot');
    const stats = calcWeekStats(cachedDrinks); 

    if (!stats) {
        slot.innerHTML = `
            <div style="text-align:center; padding:40px 20px; color:rgba(255,255,255,0.5);">
                <div style="font-size:48px; margin-bottom:16px;">🌵</div>
                <div style="font-size:16px; font-weight:bold; color:#fff; margin-bottom:8px;">No drinks this week</div>
                <div style="font-size:13px;">Log some drinks and come back to discover your persona.</div>
            </div>
        `;
        document.getElementById('personaShareBtn').style.display = 'none';
        modal.classList.add('open');
        return;
    }

    const persona = pickPersona(stats);
    slot.innerHTML = buildPersonaCard(persona, stats);
    
    const shareBtn = document.getElementById('personaShareBtn');
    shareBtn.style.display = 'flex';
    shareBtn.style.background = persona.accent;
    shareBtn.style.color = '#000';
    shareBtn.onclick = () => sharePersona(persona, stats);

    modal.classList.add('open');
    if(window.toggleMenu) window.toggleMenu(); 
}

export function openPersonaAlbum() {
    ensurePersonaModals();
    const modal = document.getElementById('personaAlbumModal');
    const grid  = document.getElementById('albumGridSlot');
    const count = document.getElementById('albumCountText');
    
    const unlocked = cachedProfile.unlockedPersonas || [];
    count.innerText = `Collected: ${unlocked.length} / 15`;

    grid.innerHTML = PERSONAS.map(p => {
        const isUnlocked = unlocked.includes(p.id);
        
        if (isUnlocked) {
            return `
            <div class="album-card" style="background:${p.gradient}; border-color:${p.accent}55;" onclick="window.showPersonaDetails('${p.id}')">
                <div style="font-size:32px; margin-bottom:6px; filter:drop-shadow(0 0 10px ${p.accent}66);">${p.icon}</div>
                <div style="font-size:11px; font-weight:bold; color:#fff; line-height:1.2; text-transform:capitalize;">${p.title.replace('The ', '')}</div>
                <div style="font-size:8px; color:${p.accent}; margin-top:4px; text-transform:uppercase; font-weight:bold;">Unlocked</div>
            </div>`;
        } else {
            return `
            <div class="album-card locked" onclick="window.showPersonaDetails('${p.id}')">
                <span class="material-symbols-rounded" style="font-size:28px; color:rgba(255,255,255,0.3); margin-bottom:6px;">lock</span>
                <div style="font-size:11px; font-weight:bold; color:rgba(255,255,255,0.4);">???</div>
                <div style="font-size:8px; color:rgba(255,255,255,0.2); margin-top:4px;">Tap for hint</div>
            </div>`;
        }
    }).join('');

    modal.classList.add('open');
    if(window.toggleMenu) window.toggleMenu(); 
}

function sharePersona(persona, stats) {
    const totalL = (stats.totalVolMl / 1000).toFixed(1);
    const text = [
        `${persona.icon} I'm "${persona.title}" — ${persona.subtitle}`,
        ``,
        `This week on Cheers 🍻`,
        `📊 ${totalL} L across ${stats.activeDays} days`,
        `⏰ Peak hour: ${formatHour(stats.peakHour)}`,
        `⭐ Drink of the week: ${stats.favouriteDrink} ×${stats.favouriteCount}`,
        ``,
        `"${persona.tagline}"`,
    ].join('\n');

    if (navigator.share) {
        navigator.share({ title: 'My Weekly Drinking Persona', text }).catch(() => {});
    } else {
        navigator.clipboard.writeText(text).then(() => {
            const btn = document.getElementById('personaShareBtn');
            const orig = btn.innerHTML;
            btn.innerHTML = `<span class="material-symbols-rounded" style="font-size:18px;">check</span> Copied!`;
            setTimeout(() => { btn.innerHTML = orig; }, 2000);
        });
    }
}

// ============================================================
// RETROACTIVE TIME MACHINE
// ============================================================
export async function runPersonaTimeMachine() {
    if (!cachedDrinks || cachedDrinks.length === 0) {
        alert("No drinks found to analyze!");
        return;
    }

    alert("🕰️ Starting the Persona Time Machine... This might take a second.");

    const chronologicalDrinks = [...cachedDrinks].sort((a, b) => {
        const tA = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : new Date(a.timestamp).getTime();
        const tB = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : new Date(b.timestamp).getTime();
        return tA - tB;
    });

    const firstDrinkTime = chronologicalDrinks[0].timestamp?.toDate 
        ? chronologicalDrinks[0].timestamp.toDate().getTime() 
        : new Date(chronologicalDrinks[0].timestamp).getTime();
        
    const lastDrinkTime = Date.now();
    const ONE_DAY = 24 * 3600 * 1000;

    let unlockedSet = new Set(cachedProfile.unlockedPersonas || []);
    let initialCount = unlockedSet.size;

    for (let t = firstDrinkTime + (7 * ONE_DAY); t <= lastDrinkTime; t += ONE_DAY) {
        const stats = calcWeekStats(chronologicalDrinks, t);
        if (stats) {
            const persona = pickPersona(stats);
            unlockedSet.add(persona.id);
        }
    }

    const newCount = unlockedSet.size;
    const unlockedArray = Array.from(unlockedSet);

    if (auth.currentUser) {
        await saveUserProfile(auth.currentUser.uid, { unlockedPersonas: unlockedArray });
        cachedProfile.unlockedPersonas = unlockedArray; 
    }

    alert(`✨ Time Machine finished!\nYou started with ${initialCount} Personas.\nYou now have ${newCount}/15 Personas unlocked!`);
}