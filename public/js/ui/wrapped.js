// public/js/ui/wrapped.js
// RULE: NO ?v= tags — causes Firebase double-init black screen on F5
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { auth } from "../auth.js";
import { getLocalClan } from "../db.js";
import { getAdjustedDate } from "./shared.js";
import { BADGES_CONFIG } from "./badges.js";

let cachedDrinks = [];
let cachedProfile = {};
let currentSlides = [];
let currentSlideIndex = 0;
let slideDirection = 'next';

// Story Playback State
const SLIDE_DURATION_MS = 6500;
let rafId = null;
let slideStartTime = 0;
let elapsedBeforePause = 0;
let isPaused = false;
let holdTimer = null;
let wasLongHold = false;

function getNormalizedABV(abvValue) {
    const abv = Number(abvValue) || 0;
    return (abv > 0 && abv <= 1.0) ? abv * 100 : abv;
}

function toDateObj(ts) {
    return ts?.toDate ? ts.toDate() : new Date(ts || 0);
}

function formatHour(h) {
    return `${String(h).padStart(2, '0')}h00`;
}

function clamp100(val) {
    return Math.max(0, Math.min(100, val));
}

function getDrinksByYear(drinks, year) {
    return drinks.filter(d => {
        const adj = getAdjustedDate(toDateObj(d.timestamp));
        return adj.getFullYear() === year;
    }).map(d => {
        const dt = toDateObj(d.timestamp);
        return { ...d, _date: dt, _time: dt.getTime(), _adj: getAdjustedDate(dt) };
    }).sort((a, b) => a._time - b._time);
}

function calcPeakBAC(yearDrinks, profile) {
    if (!yearDrinks.length) return 0;
    const weight = profile.weight || 75;
    const sex = profile.sex || 'male';
    const age = profile.age || 30;
    const height = profile.height || 180;
    const metabolism = (profile.metabolism || 0.015) * 10;
    let tbw = sex === 'male'
        ? 2.447 - (0.09156 * age) + (0.1074 * height) + (0.3362 * weight)
        : -2.097 + (0.1069 * height) + (0.2466 * weight);
    if (tbw <= 0) tbw = 40;
    const bacMult = 0.8 / (tbw * 1.055);

    const sessions = {};
    yearDrinks.forEach(d => {
        const key = d._adj.toDateString();
        if (!sessions[key]) sessions[key] = [];
        sessions[key].push(d);
    });

    let maxBac = 0;
    for (const key in sessions) {
        const list = sessions[key].sort((a, b) => a._time - b._time);
        let cur = 0, lastT = list[0]._time;
        for (const d of list) {
            cur -= ((d._time - lastT) / 3600000) * metabolism;
            if (cur < 0) cur = 0;
            cur += (Number(d.volume) || 0) * (getNormalizedABV(d.abv) / 100) * 0.789 * bacMult;
            if (cur > maxBac) maxBac = cur;
            lastT = d._time;
        }
    }
    return maxBac;
}

function calcEnduranceAndSpeed(yearDrinks) {
    // 1. Longest Session (drinks grouped by adjusted day)
    const sessions = {};
    yearDrinks.forEach(d => {
        const key = d._adj.toDateString();
        if (!sessions[key]) sessions[key] = [];
        sessions[key].push(d);
    });

    let longestHours = 0;
    let longestDateKey = yearDrinks[0]._adj.toDateString();
    let longestDrinksCount = 1;

    for (const key in sessions) {
        const list = sessions[key];
        const spanHours = list.length > 1
            ? (list[list.length - 1]._time - list[0]._time) / 3600000
            : 0.5;
        if (spanHours > longestHours || (spanHours === longestHours && list.length > longestDrinksCount)) {
            longestHours = spanHours;
            longestDateKey = key;
            longestDrinksCount = list.length;
        }
    }

    // 2. Peak Velocity (sliding 60-minute window across all sorted drinks)
    let maxBurstCount = 1;
    let burstStartTime = yearDrinks[0]._time;
    let burstDateKey = yearDrinks[0]._adj.toDateString();

    for (let i = 0; i < yearDrinks.length; i++) {
        let count = 1;
        for (let j = i + 1; j < yearDrinks.length; j++) {
            if (yearDrinks[j]._time - yearDrinks[i]._time <= 3600000) {
                count++;
            } else {
                break;
            }
        }
        if (count > maxBurstCount) {
            maxBurstCount = count;
            burstStartTime = yearDrinks[i]._time;
            burstDateKey = yearDrinks[i]._adj.toDateString();
        }
    }

    const burstStart = new Date(burstStartTime);
    const burstEnd = new Date(burstStartTime + 3600000);
    const fmtTime = (dt) => dt.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    return {
        longestHours,
        longestDateStr: new Date(longestDateKey).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }),
        longestDrinksCount,
        maxBurstCount,
        burstWindowStr: `${fmtTime(burstStart)} – ${fmtTime(burstEnd)}`,
        burstDateStr: new Date(burstDateKey).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }),
        sameNight: longestDateKey === burstDateKey && maxBurstCount >= 3
    };
}

function evaluateYearlyIdentity(m) {
    // Each archetype computes a normalized 0-100 baseScore, multiplied by its exclusivity weight
    const roster = [
        {
            id: 'warlord',
            title: 'The Warlord',
            trait: 'Clan Dominator',
            icon: '⚔️',
            color: '#FFD700',
            weight: 1.6,
            desc: 'Dominaste a tabela do clã ao longo do ano.',
            baseScore: clamp100((m.top1Months * 28) + (m.clanRank === 1 ? 35 : m.clanRank === 2 ? 15 : 0))
        },
        {
            id: 'completionist',
            title: 'The Completionist',
            trait: 'Trophy Hunter',
            icon: '🏆',
            color: '#EA80FC',
            weight: 1.8,
            desc: 'Caçador implacável de badges e conquistas raras.',
            baseScore: clamp100((m.badgesCount * 5.5) + (m.maxBadgeRarity * 6))
        },
        {
            id: 'nocturnal',
            title: 'Nocturnal Sovereign',
            trait: 'Night Owl',
            icon: '🦉',
            color: '#7B68EE',
            weight: 1.3,
            desc: 'A noite só começa verdadeiramente depois da meia-noite.',
            baseScore: clamp100((m.afterMidnightPct / 0.50) * 100)
        },
        {
            id: 'berserker',
            title: 'The Berserker',
            trait: 'Chaos Agent',
            icon: '🔥',
            color: '#FF1744',
            weight: 1.4,
            desc: 'Picos explosivos de ritmo e intensidade máxima.',
            baseScore: clamp100(((m.peakBac / 2.2) * 55) + ((m.maxBurstCount / 6) * 45))
        },
        {
            id: 'marathoner',
            title: 'The Marathoner',
            trait: 'Endurance Engine',
            icon: '⏳',
            color: '#00E5FF',
            weight: 1.3,
            desc: 'Resistência pura: sessões longas e streaks imparáveis.',
            baseScore: clamp100(((m.longestHours / 12) * 55) + ((m.maxStreak / 10) * 45))
        },
        {
            id: 'connoisseur',
            title: 'The Connoisseur',
            trait: 'Explorer',
            icon: '🧪',
            color: '#B388FF',
            weight: 1.3,
            desc: 'Curiosidade sem limites e variedade constante no copo.',
            baseScore: clamp100((m.uniqueCount / 18) * 100)
        },
        {
            id: 'loyalist',
            title: 'The Loyalist',
            trait: 'Purist',
            icon: '⚓',
            color: '#4FC3F7',
            weight: 1.2,
            desc: 'Fidelidade inabalável à tua bebida de eleição.',
            baseScore: m.totalDrinks >= 10 ? clamp100(((m.topSharePct - 0.25) / 0.50) * 100) : 0
        },
        {
            id: 'sniper',
            title: 'High-Octane Sniper',
            trait: 'Heavy Hitter',
            icon: '🎯',
            color: '#FF5252',
            weight: 1.4,
            desc: 'Menos água, mais octanas: preferência clara por destilados.',
            baseScore: clamp100(((m.highAbvPct / 0.45) * 60) + (((m.avgAbv - 5) / 15) * 40))
        },
        {
            id: 'gastronome',
            title: 'The Gastronome',
            trait: 'Tactical Eater',
            icon: '🍽️',
            color: '#FF8A80',
            weight: 1.2,
            desc: 'Nunca entras em campo sem reforço no estômago.',
            baseScore: clamp100((m.foodOnPct / 0.75) * 100)
        },
        {
            id: 'sunseeker',
            title: 'The Sunseeker',
            trait: 'Seasonal Spike',
            icon: '☀️',
            color: '#FFAB40',
            weight: 1.2,
            desc: 'O calor e o sol foram o teu maior combustível em 2026.',
            baseScore: clamp100(((m.summerPct / 0.55) * 60) + ((m.daytimePct / 0.55) * 40))
        },
        {
            id: 'tavern',
            title: 'Tavern Legend',
            trait: 'Volume Titan',
            icon: '🍻',
            color: '#FF9800',
            weight: 1.0,
            desc: 'Volume bruto de respeito do primeiro ao último mês.',
            baseScore: clamp100((m.totalLiters / 120) * 100)
        }
    ];

    const scored = roster.map(a => ({
        ...a,
        finalScore: a.baseScore * a.weight
    })).sort((a, b) => b.finalScore - a.finalScore);

    // Fallback to The Casual if no archetype reaches a meaningful threshold
    if (scored[0].baseScore < 35) {
        return {
            main: {
                id: 'casual',
                title: 'The Casual',
                trait: 'Social Sipper',
                icon: '🥂',
                color: '#64FFDA',
                desc: 'Presença descontraída, sem pressas e sempre na boa onda.'
            },
            secondaries: scored.filter(a => a.baseScore >= 25).slice(0, 2)
        };
    }

    const main = scored[0];
    const secondaries = scored
        .slice(1)
        .filter(a => a.baseScore >= 40)
        .slice(0, 3);

    return { main, secondaries };
}

function getScaleComparison(liters) {
    if (liters >= 150) return `Equivalente a ${(liters / 150).toFixed(1)} banheiras cheias 🛁`;
    if (liters >= 50)  return `Equivalente a ${(liters / 50).toFixed(1)} barris de cerveja 🛢️`;
    if (liters >= 5)   return `Equivalente a ${(liters / 5).toFixed(1)} garrafões de 5L 🏺`;
    return `Um ano tranquilo e controlado 💧`;
}

function stopStoryTimer() {
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }
}

function startStoryTimer(reset = true) {
    stopStoryTimer();
    if (reset) {
        elapsedBeforePause = 0;
    }
    isPaused = false;
    slideStartTime = performance.now();

    const tick = (now) => {
        if (isPaused) return;
        const totalElapsed = elapsedBeforePause + (now - slideStartTime);
        const pct = Math.min(100, (totalElapsed / SLIDE_DURATION_MS) * 100);

        const activeFill = document.querySelector('.wrapped-bar.active .wrapped-bar-fill');
        if (activeFill) activeFill.style.width = `${pct}%`;

        if (totalElapsed >= SLIDE_DURATION_MS) {
            if (currentSlideIndex < currentSlides.length - 1) {
                nextSlide(true);
            } else {
                stopStoryTimer();
            }
            return;
        }
        rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
}

function pauseStoryTimer() {
    if (isPaused) return;
    isPaused = true;
    elapsedBeforePause += performance.now() - slideStartTime;
    stopStoryTimer();
}

function resumeStoryTimer() {
    if (!isPaused) return;
    startStoryTimer(false);
}

function animateCountUps(container) {
    const els = container.querySelectorAll('[data-countup]');
    els.forEach(el => {
        const target = parseFloat(el.getAttribute('data-countup')) || 0;
        const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
        const suffix = el.getAttribute('data-suffix') || '';
        const duration = 850;
        const start = performance.now();

        const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            // Ease-out cubic
            const eased = 1 - Math.pow(1 - p, 3);
            const val = target * eased;
            el.textContent = `${val.toFixed(decimals)}${suffix}`;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    });
}

function ensureWrappedModal() {
    if (document.getElementById('wrappedModal')) return;

    const style = document.createElement('style');
    style.id = 'wrapped-styles';
    style.innerHTML = `
        .wrapped-overlay {
            position: fixed; inset: 0; z-index: 99999;
            background: #000; display: none; justify-content: center; align-items: center;
            font-family: 'Roboto', sans-serif; user-select: none; -webkit-user-select: none;
        }
        .wrapped-overlay.open { display: flex; }
        .wrapped-stage {
            position: relative; width: 100%; max-width: 440px; height: 100%; max-height: 840px;
            overflow: hidden; display: flex; flex-direction: column;
            border-radius: 0;
        }
        @media (min-width: 500px) {
            .wrapped-stage { height: 92vh; border-radius: 24px; border: 1px solid rgba(255,255,255,0.14); }
        }
        .wrapped-bars {
            position: absolute; top: 14px; left: 14px; right: 14px; z-index: 10;
            display: flex; gap: 5px;
        }
        .wrapped-bar {
            flex: 1; height: 3px; background: rgba(255,255,255,0.22); border-radius: 2px; overflow: hidden;
        }
        .wrapped-bar-fill {
            height: 100%; width: 0%; background: #fff;
        }
        .wrapped-bar.done .wrapped-bar-fill { width: 100% !important; }
        .wrapped-close {
            position: absolute; top: 28px; right: 16px; z-index: 12;
            background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.18);
            color: #fff; width: 34px; height: 34px; border-radius: 50%;
            cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center;
        }
        .wrapped-slide {
            flex: 1; padding: 62px 24px 36px; display: flex; flex-direction: column;
            justify-content: center; color: #fff; position: relative;
        }
        .wrapped-slide.dir-next {
            animation: wrappedSlideNext 0.34s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .wrapped-slide.dir-prev {
            animation: wrappedSlidePrev 0.34s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @keyframes wrappedSlideNext {
            from { opacity: 0.25; transform: translateX(36px) scale(0.97); }
            to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes wrappedSlidePrev {
            from { opacity: 0.25; transform: translateX(-36px) scale(0.97); }
            to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        .wrapped-stagger-1 { animation: wrappedPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.06s; }
        .wrapped-stagger-2 { animation: wrappedPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.16s; }
        .wrapped-stagger-3 { animation: wrappedPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.28s; }
        @keyframes wrappedPopUp {
            from { opacity: 0; transform: translateY(14px); }
            to   { opacity: 1; transform: translateY(0); }
        }
        .wrapped-tag {
            font-size: 11px; font-weight: 700; text-transform: uppercase;
            letter-spacing: 2px; opacity: 0.8; margin-bottom: 10px;
        }
        .wrapped-big {
            font-size: 46px; font-weight: 900; line-height: 1.05; letter-spacing: -1px; margin: 6px 0;
        }
        .wrapped-card {
            background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.13);
            border-radius: 16px; padding: 14px 16px; margin-top: 12px; backdrop-filter: blur(8px);
        }
        .wrapped-trait-pill {
            display: inline-flex; align-items: center; gap: 5px;
            background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
            padding: 5px 10px; border-radius: 20px; font-size: 11px; font-weight: 700;
        }
        .wrapped-nav-hint {
            position: absolute; bottom: 12px; left: 0; right: 0; text-align: center;
            font-size: 10px; color: rgba(255,255,255,0.38); letter-spacing: 1px; text-transform: uppercase;
            pointer-events: none;
        }
    `;
    document.head.appendChild(style);

    const modal = document.createElement('div');
    modal.id = 'wrappedModal';
    modal.className = 'wrapped-overlay';
    modal.innerHTML = `
        <div class="wrapped-stage" id="wrappedStage">
            <div class="wrapped-bars" id="wrappedBars"></div>
            <button class="wrapped-close" id="wrappedCloseBtn">✕</button>
            <div id="wrappedSlideSlot" style="flex:1; display:flex;"></div>
            <div class="wrapped-nav-hint">Toca para avançar · Mantém premido para pausar</div>
        </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => {
        stopStoryTimer();
        modal.classList.remove('open');
    };

    document.getElementById('wrappedCloseBtn').onclick = (e) => {
        e.stopPropagation();
        closeModal();
    };

    const stage = document.getElementById('wrappedStage');

    // Hold-to-pause handlers (touch + mouse)
    const onHoldStart = (e) => {
        if (e.target.closest('button')) return;
        wasLongHold = false;
        holdTimer = setTimeout(() => {
            wasLongHold = true;
            pauseStoryTimer();
        }, 180);
    };

    const onHoldEnd = () => {
        clearTimeout(holdTimer);
        if (wasLongHold) {
            resumeStoryTimer();
        }
    };

    stage.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
        onHoldStart(e);
    }, { passive: true });

    let touchStartX = 0;
    stage.addEventListener('touchend', (e) => {
        onHoldEnd();
        const diff = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(diff) > 45) {
            wasLongHold = true; // Prevent click from firing after swipe
            if (diff < 0) nextSlide();
            else prevSlide();
        }
    }, { passive: true });

    stage.addEventListener('mousedown', onHoldStart);
    stage.addEventListener('mouseup', onHoldEnd);
    stage.addEventListener('mouseleave', onHoldEnd);

    stage.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        if (wasLongHold) {
            wasLongHold = false;
            return;
        }
        const rect = stage.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (clickX < rect.width * 0.32) prevSlide();
        else nextSlide();
    });
}

function renderCurrentSlide() {
    const barsEl = document.getElementById('wrappedBars');
    const slotEl = document.getElementById('wrappedSlideSlot');
    if (!barsEl || !slotEl) return;

    barsEl.innerHTML = currentSlides.map((_, idx) => {
        const cls = idx < currentSlideIndex ? 'done' : idx === currentSlideIndex ? 'active' : '';
        return `<div class="wrapped-bar ${cls}"><div class="wrapped-bar-fill"></div></div>`;
    }).join('');

    slotEl.innerHTML = currentSlides[currentSlideIndex];

    const slideEl = slotEl.querySelector('.wrapped-slide');
    if (slideEl) {
        slideEl.classList.add(slideDirection === 'prev' ? 'dir-prev' : 'dir-next');
        animateCountUps(slideEl);
    }

    const shareBtn = document.getElementById('wrappedShareBtn');
    if (shareBtn && window._wrappedSharePayload) {
        shareBtn.onclick = (e) => {
            e.stopPropagation();
            pauseStoryTimer();
            const text = window._wrappedSharePayload;
            if (navigator.share) {
                navigator.share({ title: 'Cheers Wrapped 2026', text }).catch(() => {});
            } else {
                navigator.clipboard.writeText(text).then(() => {
                    shareBtn.innerText = '✅ Copiado!';
                    setTimeout(() => { shareBtn.innerText = '📤 Partilhar Wrapped'; }, 2000);
                });
            }
        };
    }

    startStoryTimer(true);
}

function nextSlide(auto = false) {
    if (currentSlideIndex < currentSlides.length - 1) {
        slideDirection = 'next';
        currentSlideIndex++;
        renderCurrentSlide();
    } else if (!auto) {
        stopStoryTimer();
        document.getElementById('wrappedModal').classList.remove('open');
    }
}

function prevSlide() {
    if (currentSlideIndex > 0) {
        slideDirection = 'prev';
        currentSlideIndex--;
        renderCurrentSlide();
    } else {
        // Restart current first slide
        slideDirection = 'prev';
        renderCurrentSlide();
    }
}

export function initWrapped(drinks, profile) {
    cachedDrinks = drinks || [];
    cachedProfile = profile || {};
    ensureWrappedModal();
}

export async function openWrapped(year = 2026) {
    ensureWrappedModal();
    if (window.toggleMenu && document.getElementById('sideMenu')?.classList.contains('open')) {
        window.toggleMenu();
    }

    const yearDrinks = getDrinksByYear(cachedDrinks, year);
    const prevDrinks = getDrinksByYear(cachedDrinks, year - 1);

    if (yearDrinks.length === 0) {
        currentSlides = [`
            <div class="wrapped-slide" style="background:linear-gradient(155deg,#141414,#2a1a00); text-align:center;">
                <div style="font-size:64px; margin-bottom:16px;">🌵</div>
                <div class="wrapped-tag">Cheers Wrapped ${year}</div>
                <div style="font-size:24px; font-weight:900;">Sem registos em ${year}</div>
                <p style="opacity:0.7; font-size:14px; margin-top:10px;">Regista algumas bebidas para desbloquear a tua retrospetiva anual.</p>
            </div>
        `];
        currentSlideIndex = 0;
        slideDirection = 'next';
        renderCurrentSlide();
        document.getElementById('wrappedModal').classList.add('open');
        return;
    }

    // --- 1. CORE VOLUME & DRINK STATS ---
    const totalDrinks = yearDrinks.length;
    const totalVolMl = yearDrinks.reduce((s, d) => s + (Number(d.volume) || 0), 0);
    const totalLiters = totalVolMl / 1000;
    const pureAlcLiters = yearDrinks.reduce((s, d) => s + (Number(d.volume) || 0) * (getNormalizedABV(d.abv) / 100), 0) / 1000;
    const avgAbv = yearDrinks.reduce((s, d) => s + getNormalizedABV(d.abv), 0) / totalDrinks;
    const highAbvCount = yearDrinks.filter(d => getNormalizedABV(d.abv) >= 20).length;
    const highAbvPct = highAbvCount / totalDrinks;

    // First drink
    const first = yearDrinks[0];
    const firstDateStr = first._date.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

    // Top 5 & Relationship Status
    const nameCounts = {};
    yearDrinks.forEach(d => {
        const key = (d.drinkName || 'Bebida').trim();
        nameCounts[key] = (nameCounts[key] || 0) + 1;
    });
    const top5 = Object.entries(nameCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const uniqueCount = Object.keys(nameCounts).length;
    const topSharePct = top5[0][1] / totalDrinks;
    const top2SharePct = ((top5[0][1] + (top5[1]?.[1] || 0)) / totalDrinks);

    let relStatus = 'Relação Estável 🍻';
    if (topSharePct > 0.5) relStatus = 'Casamento Feliz 💍';
    else if (top2SharePct > 0.65) relStatus = 'Triângulo Amoroso 🔺';
    else if (uniqueCount >= 15) relStatus = 'Espírito Livre 🦋';

    // --- 2. PEAK CHAOS & ENDURANCE VS. SPRINT ---
    const dayVols = {}, dayCounts = {};
    yearDrinks.forEach(d => {
        const k = d._adj.toDateString();
        dayVols[k] = (dayVols[k] || 0) + (Number(d.volume) || 0);
        dayCounts[k] = (dayCounts[k] || 0) + 1;
    });
    const bestDayEntry = Object.entries(dayVols).sort((a, b) => b[1] - a[1])[0];
    const bestDayDate = new Date(bestDayEntry[0]).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });
    const bestDayL = (bestDayEntry[1] / 1000).toFixed(2);
    const bestDayCnt = dayCounts[bestDayEntry[0]];
    const peakBac = calcPeakBAC(yearDrinks, cachedProfile);
    const stamina = calcEnduranceAndSpeed(yearDrinks);

    // --- 3. CLOCK, STREAKS, DRY SPELL & SEASONALITY ---
    const hourCounts = {}, weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
    let afterMidnight = 0, daytimeDrinks = 0, summerVolMl = 0, foodOn = 0;

    yearDrinks.forEach(d => {
        const h = d._date.getHours();
        const m = d._adj.getMonth(); // 0-11
        hourCounts[h] = (hourCounts[h] || 0) + 1;
        weekdayCounts[d._adj.getDay()]++;
        if (h >= 0 && h < 7) afterMidnight++;
        if (h >= 6 && h < 20) daytimeDrinks++;
        if (m >= 5 && m <= 7) summerVolMl += (Number(d.volume) || 0); // Jun, Jul, Aug
        if (d.food === true) foodOn++;
    });

    const peakHour = parseInt(Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0][0], 10);
    const weekdaysPT = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const favWeekday = weekdaysPT[weekdayCounts.indexOf(Math.max(...weekdayCounts))];
    const foodOnPct = foodOn / totalDrinks;
    const afterMidnightPct = afterMidnight / totalDrinks;
    const daytimePct = daytimeDrinks / totalDrinks;
    const summerPct = totalVolMl > 0 ? summerVolMl / totalVolMl : 0;

    // Longest Streak & Longest Dry Spell
    const sortedDays = Object.keys(dayVols).map(k => new Date(k)).sort((a, b) => a - b);
    let maxStreak = 1, curStreak = 1, maxDryDays = 0;
    for (let i = 1; i < sortedDays.length; i++) {
        const diffDays = Math.round((sortedDays[i] - sortedDays[i - 1]) / 86400000);
        if (diffDays === 1) {
            curStreak++;
            if (curStreak > maxStreak) maxStreak = curStreak;
        } else {
            curStreak = 1;
            const dryGap = diffDays - 1;
            if (dryGap > maxDryDays) maxDryDays = dryGap;
        }
    }

    // --- 4. SMART TIME MACHINE (2025 vs 2026 OR H1 vs H2 2026) ---
    const hasPrevYear = prevDrinks.length > 0;
    const prevLiters = prevDrinks.reduce((s, d) => s + (Number(d.volume) || 0), 0) / 1000;
    const prevAvgAbv = hasPrevYear ? prevDrinks.reduce((s, d) => s + getNormalizedABV(d.abv), 0) / prevDrinks.length : 0;

    const h1Drinks = yearDrinks.filter(d => d._adj.getMonth() < 6);
    const h2Drinks = yearDrinks.filter(d => d._adj.getMonth() >= 6);
    const h1Liters = h1Drinks.reduce((s, d) => s + (Number(d.volume) || 0), 0) / 1000;
    const h2Liters = h2Drinks.reduce((s, d) => s + (Number(d.volume) || 0), 0) / 1000;

    // --- 5. BADGES IN 2026 ---
    const unlockDates = cachedProfile.badgeUnlockDates || {};
    const unlocked = cachedProfile.unlockedBadges || [];
    const rarityRank = { common: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
    const badgesThisYear = unlocked
        .filter(id => unlockDates[id] && new Date(unlockDates[id]).getFullYear() === year)
        .map(id => BADGES_CONFIG.find(b => b.id === id))
        .filter(Boolean)
        .sort((a, b) => (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0));
    const rarestBadge = badgesThisYear[0] || null;
    const maxBadgeRarity = rarestBadge ? (rarityRank[rarestBadge.rarity] || 1) : 0;

    // --- 6. FULL-YEAR CLAN METRICS (1 single Firestore read on open) ---
    let clanRank = 0;
    let clanSize = 0;
    let top1Months = 0;
    let clanSharePct = 0;
    let rivalLine = '';
    const clanCode = getLocalClan();

    if (clanCode && auth.currentUser) {
        try {
            const snap = await getDoc(doc(db, "clans", clanCode));
            if (snap.exists()) {
                const cData = snap.data();
                const myUid = auth.currentUser.uid;
                const members = cData.members || {};
                const yearStats = cData.stats?.[year] || {};
                const yearTotals = yearStats.total || {};

                const ranked = Object.entries(yearTotals).sort((a, b) => b[1] - a[1]);
                clanSize = ranked.length;
                const myIdx = ranked.findIndex(([uid]) => uid === myUid);

                if (myIdx >= 0) {
                    clanRank = myIdx + 1;
                    const myClanMl = Number(ranked[myIdx][1]) || 0;
                    const totalClanMl = ranked.reduce((s, [, v]) => s + (Number(v) || 0), 0);
                    clanSharePct = totalClanMl > 0 ? Math.round((myClanMl / totalClanMl) * 100) : 0;

                    // Rival comparison (person right above, or right below if #1)
                    if (myIdx > 0) {
                        const [aboveUid, aboveMl] = ranked[myIdx - 1];
                        const aboveName = members[aboveUid]?.name || 'o rival acima';
                        const diffL = ((Number(aboveMl) - myClanMl) / 1000).toFixed(1);
                        rivalLine = `Ficaste a apenas <b>${diffL} L</b> de apanhar <b>${aboveName}</b> (#${myIdx}).`;
                    } else if (ranked.length > 1) {
                        const [belowUid, belowMl] = ranked[1];
                        const belowName = members[belowUid]?.name || 'o 2.º lugar';
                        const diffL = ((myClanMl - Number(belowMl)) / 1000).toFixed(1);
                        rivalLine = `Lideraste o clã com <b>+${diffL} L</b> de vantagem sobre <b>${belowName}</b>.`;
                    }
                }

                // Count months finished #1
                for (let m = 1; m <= 12; m++) {
                    const monthMap = yearStats[String(m)] || yearStats[String(m).padStart(2, '0')];
                    if (monthMap && typeof monthMap === 'object') {
                        const mRanked = Object.entries(monthMap).sort((a, b) => b[1] - a[1]);
                        if (mRanked.length && mRanked[0][0] === myUid && Number(mRanked[0][1]) > 0) {
                            top1Months++;
                        }
                    }
                }
            }
        } catch (e) {
            console.warn("Wrapped clan fetch skipped:", e);
        }
    }

    // --- 7. EVALUATE YEARLY IDENTITY (MAIN PERSONA + UP TO 3 SECONDARY TRAITS) ---
    const identity = evaluateYearlyIdentity({
        totalDrinks,
        totalLiters,
        avgAbv,
        highAbvPct,
        afterMidnightPct,
        daytimePct,
        summerPct,
        foodOnPct,
        topSharePct,
        uniqueCount,
        peakBac,
        maxBurstCount: stamina.maxBurstCount,
        longestHours: stamina.longestHours,
        maxStreak,
        badgesCount: badgesThisYear.length,
        maxBadgeRarity,
        clanRank,
        top1Months
    });

    const { main, secondaries } = identity;

    window._wrappedSharePayload = [
        `🍻 Cheers Wrapped ${year}`,
        `${main.icon} ${main.title}${secondaries.length ? ` (${secondaries.map(s => s.trait).join(' · ')})` : ''}`,
        `💧 Volume: ${totalLiters.toFixed(1)} L (${totalDrinks} bebidas)`,
        `🏆 Top Bebida: ${top5[0][0]} (x${top5[0][1]})`,
        `🔥 Pico de TAS: ${peakBac.toFixed(2)} g/L`,
        clanRank > 0 ? `⚔️ Clã: #${clanRank} de ${clanSize} (${clanSharePct}% do volume)` : ''
    ].filter(Boolean).join('\n');

    // --- BUILD 9 SLIDES ---
    currentSlides = [
        // 1. Abertura
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#120a2e,#2c1654,#0d0d1a);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#B388FF;">Cheers Wrapped ${year}</div>
            <div class="wrapped-stagger-1" style="font-size:28px; font-weight:900; line-height:1.2;">Tudo começou com o primeiro copo...</div>
            <div class="wrapped-card wrapped-stagger-2" style="margin-top:24px; text-align:center; padding:24px 16px;">
                <div style="font-size:48px; margin-bottom:8px;">🥂</div>
                <div style="font-size:24px; font-weight:900;">${first.drinkName}</div>
                <div style="font-size:14px; color:#B388FF; font-weight:bold; margin-top:4px;">${first.volume}ml · ${getNormalizedABV(first.abv).toFixed(1)}% ABV</div>
                <div style="font-size:12px; opacity:0.65; margin-top:10px;">${firstDateStr}</div>
            </div>
        </div>`,

        // 2. Os Números
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#241000,#4d2200,#140a00);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#FF9800;">Os Teus Números</div>
            <div class="wrapped-big wrapped-stagger-1" style="color:#FF9800;" data-countup="${totalLiters.toFixed(1)}" data-decimals="1" data-suffix=" L">0.0 L</div>
            <div class="wrapped-stagger-2" style="font-size:16px; opacity:0.85;">distribuídos por <b>${totalDrinks} bebidas</b> em ${year}.</div>
            <div class="wrapped-card wrapped-stagger-2" style="margin-top:20px;">
                <div style="font-size:11px; text-transform:uppercase; opacity:0.6;">Álcool Puro Estimado</div>
                <div style="font-size:26px; font-weight:900; margin-top:4px;" data-countup="${pureAlcLiters.toFixed(2)}" data-decimals="2" data-suffix=" L">0.00 L</div>
            </div>
            <div class="wrapped-card wrapped-stagger-3">
                <div style="font-size:14px; font-weight:bold;">${getScaleComparison(totalLiters)}</div>
            </div>
        </div>`,

        // 3. Top 5 & Estado de Relação
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#001f1f,#004d40,#001212);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#00E5FF;">Top 5 Bebidas</div>
            <div class="wrapped-stagger-1" style="font-size:22px; font-weight:900; margin-bottom:4px;">${relStatus}</div>
            <div class="wrapped-stagger-1" style="font-size:12px; opacity:0.7; margin-bottom:10px;">${uniqueCount} bebidas diferentes ao longo do ano</div>
            <div class="wrapped-card wrapped-stagger-2">
                ${top5.map(([n, c], i) => `
                    <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:${i < top5.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 'none'};">
                        <span style="font-weight:bold;"><span style="color:#00E5FF; margin-right:8px;">#${i + 1}</span>${n}</span>
                        <span style="opacity:0.85; font-weight:bold;">x${c}</span>
                    </div>
                `).join('')}
            </div>
        </div>`,

        // 4. Pico de Caos
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#2b0010,#590020,#140008);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#FF4081;">Pico de Caos</div>
            <div class="wrapped-stagger-1" style="font-size:22px; font-weight:900;">O dia em que o fígado pediu férias</div>
            <div class="wrapped-card wrapped-stagger-2" style="margin-top:18px;">
                <div style="font-size:11px; text-transform:uppercase; opacity:0.6;">Dia Mais Pesado</div>
                <div style="font-size:24px; font-weight:900; color:#FF4081; margin-top:4px;">${bestDayDate}</div>
                <div style="font-size:14px; margin-top:4px;"><b>${bestDayL} L</b> em ${bestDayCnt} bebidas</div>
            </div>
            <div class="wrapped-card wrapped-stagger-3">
                <div style="font-size:11px; text-transform:uppercase; opacity:0.6;">TAS Máxima Estimada</div>
                <div style="font-size:32px; font-weight:900; margin-top:4px;"><span data-countup="${peakBac.toFixed(2)}" data-decimals="2">0.00</span> <span style="font-size:14px; opacity:0.7;">g/L</span></div>
            </div>
        </div>`,

        // 5. Maratona vs. Sprint (New Combined Slide)
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#001d2e,#003d5b,#000e17);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#40C4FF;">Resistência vs. Velocidade</div>
            <div class="wrapped-stagger-1" style="font-size:22px; font-weight:900;">O teu motor em ${year}</div>
            <div class="wrapped-card wrapped-stagger-2" style="margin-top:16px;">
                <div style="font-size:11px; text-transform:uppercase; opacity:0.6;">⏳ Noite Maratona</div>
                <div style="font-size:24px; font-weight:900; color:#40C4FF; margin-top:4px;">${stamina.longestHours.toFixed(1)} horas seguidas</div>
                <div style="font-size:13px; opacity:0.8; margin-top:4px;">${stamina.longestDrinksCount} bebidas a ${stamina.longestDateStr}</div>
            </div>
            <div class="wrapped-card wrapped-stagger-3">
                <div style="font-size:11px; text-transform:uppercase; opacity:0.6;">⚡ Velocidade Máxima (1h)</div>
                <div style="font-size:24px; font-weight:900; color:#FFAB40; margin-top:4px;">${stamina.maxBurstCount} bebidas em 60 min</div>
                <div style="font-size:13px; opacity:0.8; margin-top:4px;">${stamina.burstWindowStr} · ${stamina.burstDateStr}</div>
            </div>
            ${stamina.sameNight ? `<div class="wrapped-stagger-3" style="font-size:11px; color:#40C4FF; text-align:center; margin-top:10px; font-weight:bold;">Sim, ambos os recordes aconteceram na mesma noite.</div>` : ''}
        </div>`,

        // 6. Relógio & Disciplina
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#0a192f,#172a45,#060d19);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#64FFDA;">Relógio & Disciplina</div>
            <div class="wrapped-stagger-1" style="font-size:22px; font-weight:900; margin-bottom:10px;">Os teus hábitos em ${year}</div>
            <div class="wrapped-stagger-2" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <div class="wrapped-card" style="margin:0;">
                    <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Hora de Pico</div>
                    <div style="font-size:22px; font-weight:900; color:#64FFDA; margin-top:4px;">${formatHour(peakHour)}</div>
                </div>
                <div class="wrapped-card" style="margin:0;">
                    <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Dia Favorito</div>
                    <div style="font-size:20px; font-weight:900; margin-top:4px;">${favWeekday}</div>
                </div>
                <div class="wrapped-card" style="margin:0;">
                    <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Streak vs. Seca</div>
                    <div style="font-size:18px; font-weight:900; margin-top:4px;">${maxStreak}d 🔥 / ${maxDryDays}d 🏜️</div>
                </div>
                <div class="wrapped-card" style="margin:0;">
                    <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Com Comida</div>
                    <div style="font-size:22px; font-weight:900; margin-top:4px;">${Math.round(foodOnPct * 100)}% 🥖</div>
                </div>
            </div>
        </div>`,

        // 7. Máquina do Tempo Dinâmica (2025 vs 2026 OU 1.º Semestre vs 2.º Semestre)
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#1a1a00,#3d3600,#121200);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#FFD700;">Máquina do Tempo</div>
            ${hasPrevYear ? `
                <div class="wrapped-stagger-1" style="font-size:24px; font-weight:900;">${year - 1} vs. ${year}</div>
                <div class="wrapped-card wrapped-stagger-2" style="margin-top:18px;">
                    <div style="font-size:11px; opacity:0.6; text-transform:uppercase;">Volume Total</div>
                    <div style="font-size:22px; font-weight:900; margin-top:4px;">${prevLiters.toFixed(1)} L → <span style="color:#FFD700;">${totalLiters.toFixed(1)} L</span></div>
                </div>
                <div class="wrapped-card wrapped-stagger-2">
                    <div style="font-size:11px; opacity:0.6; text-transform:uppercase;">Total de Bebidas</div>
                    <div style="font-size:22px; font-weight:900; margin-top:4px;">${prevDrinks.length} → <span style="color:#FFD700;">${totalDrinks}</span></div>
                </div>
                <div class="wrapped-card wrapped-stagger-3">
                    <div style="font-size:11px; opacity:0.6; text-transform:uppercase;">ABV Médio</div>
                    <div style="font-size:22px; font-weight:900; margin-top:4px;">${prevAvgAbv.toFixed(1)}% → <span style="color:#FFD700;">${avgAbv.toFixed(1)}%</span></div>
                </div>
            ` : `
                <div class="wrapped-stagger-1" style="font-size:24px; font-weight:900;">1.ª Metade vs. 2.ª Metade</div>
                <div class="wrapped-stagger-1" style="font-size:12px; opacity:0.7; margin-top:2px;">Como evoluiu o teu ano de ${year}</div>
                <div class="wrapped-card wrapped-stagger-2" style="margin-top:18px;">
                    <div style="font-size:11px; opacity:0.6; text-transform:uppercase;">Jan – Jun (1.º Semestre)</div>
                    <div style="font-size:22px; font-weight:900; margin-top:4px;">${h1Liters.toFixed(1)} L <span style="font-size:14px; opacity:0.75;">(${h1Drinks.length} bebidas)</span></div>
                </div>
                <div class="wrapped-card wrapped-stagger-3">
                    <div style="font-size:11px; opacity:0.6; text-transform:uppercase;">Jul – Dez (2.º Semestre)</div>
                    <div style="font-size:22px; font-weight:900; color:#FFD700; margin-top:4px;">${h2Liters.toFixed(1)} L <span style="font-size:14px; opacity:0.85; color:#fff;">(${h2Drinks.length} bebidas)</span></div>
                </div>
            `}
        </div>`,

        // 8. Troféus & Rivalidade no Clã
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#1f0029,#3b0052,#110017);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:#EA80FC;">Troféus & Clã</div>
            <div class="wrapped-stagger-1" style="font-size:24px; font-weight:900;">O teu impacto em ${year}</div>
            <div class="wrapped-card wrapped-stagger-2" style="margin-top:14px;">
                <div style="font-size:11px; opacity:0.6; text-transform:uppercase;">Badges em ${year}</div>
                <div style="font-size:22px; font-weight:900; color:#EA80FC; margin-top:4px;">${badgesThisYear.length} desbloqueados</div>
                ${rarestBadge ? `<div style="font-size:12px; margin-top:5px;">Mais raro: <b>${rarestBadge.icon} ${rarestBadge.name}</b> (${rarestBadge.rarity})</div>` : ''}
            </div>
            ${clanRank > 0 ? `
                <div class="wrapped-stagger-2" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px;">
                    <div class="wrapped-card" style="margin:0;">
                        <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Rank no Clã</div>
                        <div style="font-size:20px; font-weight:900; margin-top:4px;">#${clanRank} <span style="font-size:12px; opacity:0.7;">de ${clanSize}</span></div>
                    </div>
                    <div class="wrapped-card" style="margin:0;">
                        <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Quota do Clã</div>
                        <div style="font-size:20px; font-weight:900; margin-top:4px;">${clanSharePct}% ${top1Months > 0 ? `(${top1Months}x 👑)` : ''}</div>
                    </div>
                </div>
                ${rivalLine ? `<div class="wrapped-card wrapped-stagger-3" style="font-size:13px; line-height:1.4;">${rivalLine}</div>` : ''}
            ` : `
                <div class="wrapped-card wrapped-stagger-2" style="font-size:13px; opacity:0.8;">Junta-te a um clã para comparar o teu ranking anual com os teus amigos.</div>
            `}
        </div>`,

        // 9. Cartão Final: Identidade Anual (Main Persona + Secondary Traits)
        `<div class="wrapped-slide" style="background:linear-gradient(155deg,#0f0f14,#1c1c26,#09090d);">
            <div class="wrapped-tag wrapped-stagger-1" style="color:${main.color};">Identidade ${year}</div>
            <div class="wrapped-stagger-1" style="text-align:center; margin:4px 0 10px;">
                <div style="font-size:56px; line-height:1;">${main.icon}</div>
                <div style="font-size:25px; font-weight:900; margin-top:6px; letter-spacing:-0.5px;">${main.title}</div>
                <div style="font-size:12px; opacity:0.75; margin-top:3px;">${main.desc}</div>
            </div>

            ${secondaries.length ? `
                <div class="wrapped-stagger-2" style="display:flex; flex-wrap:wrap; justify-content:center; gap:6px; margin-bottom:10px;">
                    ${secondaries.map(s => `<span class="wrapped-trait-pill">${s.icon} ${s.trait}</span>`).join('')}
                </div>
            ` : ''}

            <div class="wrapped-card wrapped-stagger-2" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:6px;">
                <div><div style="font-size:10px; opacity:0.6;">VOLUME</div><div style="font-size:17px; font-weight:900;">${totalLiters.toFixed(1)} L</div></div>
                <div><div style="font-size:10px; opacity:0.6;">BEBIDAS</div><div style="font-size:17px; font-weight:900;">${totalDrinks}</div></div>
                <div><div style="font-size:10px; opacity:0.6;">TOP BEBIDA</div><div style="font-size:15px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${top5[0][0]}</div></div>
                <div><div style="font-size:10px; opacity:0.6;">TAS MÁX</div><div style="font-size:17px; font-weight:900;">${peakBac.toFixed(2)} g/L</div></div>
            </div>

            <button id="wrappedShareBtn" class="wrapped-stagger-3" style="width:100%; margin-top:14px; padding:13px; border-radius:12px; border:none; background:${main.color}; color:#000; font-weight:900; font-size:15px; cursor:pointer;">
                📤 Partilhar Wrapped
            </button>
        </div>`
    ];

    currentSlideIndex = 0;
    slideDirection = 'next';
    renderCurrentSlide();
    document.getElementById('wrappedModal').classList.add('open');
}

window.openWrapped = openWrapped;