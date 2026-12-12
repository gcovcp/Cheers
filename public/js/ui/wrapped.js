// public/js/ui/wrapped.js
// RULE: NO ?v= tags — causes Firebase double-init black screen on F5
import { computeWrappedData } from "./wrappedData.js";
import { evaluateYearlyIdentity } from "./yearlyPersonas.js";
import { escapeHtml } from "../utils/alcohol.js";
import { closeMenuIfOpen, getAdjustedDate } from "./shared.js";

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

function formatDelta(val, decimals = 0, suffix = '') {
    const num = Number(val) || 0;
    const sign = num > 0 ? '+' : '';
    return `${sign}${num.toFixed(decimals)}${suffix}`;
}

function buildDistributions(chaos) {
    const monthVolumes = Array(12).fill(0);
    const dayVolumes = chaos?.dayVolumes || {};
    for (const [dateStr, vol] of Object.entries(dayVolumes)) {
        const dt = new Date(dateStr);
        if (!Number.isNaN(dt.getTime())) {
            monthVolumes[dt.getMonth()] += Number(vol) || 0;
        }
    }

    // Monday (0) -> Sunday (6)
    const weekdayCounts = Array(7).fill(0);
    const dayCounts = chaos?.dayCounts || {};
    for (const [dateStr, cnt] of Object.entries(dayCounts)) {
        const dt = new Date(dateStr);
        if (!Number.isNaN(dt.getTime())) {
            const monIdx = (dt.getDay() + 6) % 7;
            weekdayCounts[monIdx] += Number(cnt) || 0;
        }
    }

    return { monthVolumes, weekdayCounts };
}

function computeDnaAxes(data) {
    const { totals, chaos, stamina, habits, trophies, clan, personaMetrics } = data;
    const m = personaMetrics || {};
    const hasClan = (clan?.rank || 0) > 0;

    const volumeRaw = Math.min(1, (m.totalLiters || 0) / 100);
    const chaosRaw = Math.min(
        1,
        (Math.min(1, (m.heavySessionPct || 0) / 0.35) * 0.45) +
        (Math.min(1, Math.max(0, (m.peakBac || 0) - 0.8) / 2.4) * 0.30) +
        (Math.min(1, Math.max(0, (m.maxBurstCount || 0) - 2) / 8) * 0.25)
    );
    const enduranceRaw = Math.min(
        1,
        (Math.min(1, (m.longSessionPct || 0) / 0.35) * 0.40) +
        (Math.min(1, Math.max(0, (m.longestHours || 0) - 2) / 12) * 0.35) +
        (Math.min(1, (m.maxStreak || 0) / 10) * 0.25)
    );
    const nightRaw = Math.min(1, (m.afterMidnightPct || 0) / 0.45);
    const fifthRaw = hasClan
        ? Math.min(1, ((m.top1Months || 0) * 0.22) + (m.clanRank === 1 ? 0.55 : m.clanRank === 2 ? 0.4 : m.clanRank === 3 ? 0.28 : 0.16))
        : Math.min(1, (m.badgesCount || 0) / 15);

    return [
        {
            label: 'Volume',
            score: Math.round(volumeRaw * 100),
            val: Math.max(0.14, volumeRaw),
            detail: `${totals.totalLiters.toFixed(1)} L em ${totals.totalDrinks} bebidas`
        },
        {
            label: 'Caos',
            score: Math.round(chaosRaw * 100),
            val: Math.max(0.14, chaosRaw),
            detail: `TAS ${chaos.peakBac.toFixed(2)} g/L · ${stamina.maxBurstCount} beb/h`
        },
        {
            label: 'Resistência',
            score: Math.round(enduranceRaw * 100),
            val: Math.max(0.14, enduranceRaw),
            detail: `${stamina.longestHours.toFixed(1)}h máx · ${habits.maxStreak}d streak`
        },
        {
            label: 'Noite',
            score: Math.round(nightRaw * 100),
            val: Math.max(0.14, nightRaw),
            detail: `${Math.round((m.afterMidnightPct || 0) * 100)}% após a meia-noite`
        },
        {
            label: hasClan ? 'Clã' : 'Troféus',
            score: Math.round(fifthRaw * 100),
            val: Math.max(0.14, fifthRaw),
            detail: hasClan
                ? `#${clan.rank} de ${clan.size}${clan.top1Months > 0 ? ` · ${clan.top1Months}x Líder` : ` · ${clan.sharePct}% quota`}`
                : `${trophies.badgesCount} badges desbloqueados`
        }
    ];
}

function ambientBackdrop(c1, c2, extra = '') {
    return `
        <div class="wrapped-ambient">
            <div class="wrapped-orb wrapped-orb-a" style="background:${c1};"></div>
            <div class="wrapped-orb wrapped-orb-b" style="background:${c2};"></div>
            ${extra}
        </div>
    `;
}

function starsLayer() {
    const coords = [
        [12, 14, 2, 0.0], [28, 8, 3, 0.4], [74, 12, 2, 0.8], [86, 22, 3, 0.2],
        [18, 34, 2, 1.1], [65, 28, 2, 0.5], [82, 42, 2, 1.4], [10, 56, 3, 0.7],
        [90, 68, 2, 0.3], [22, 78, 2, 0.9], [76, 82, 3, 1.2], [48, 16, 2, 0.6]
    ];
    return coords.map(([x, y, sz, d]) =>
        `<span class="wrapped-star" style="left:${x}%; top:${y}%; width:${sz}px; height:${sz}px; animation-delay:${d}s;"></span>`
    ).join('');
}

function confettiLayer(accent) {
    const pieces = [
        [10, 12, accent, 0.0], [24, 20, '#ffffff', 0.5], [42, 10, accent, 1.1],
        [64, 18, '#FFD700', 0.3], [82, 14, accent, 0.8], [16, 48, '#ffffff', 1.4],
        [88, 52, '#FFD700', 0.2], [30, 74, accent, 0.9], [72, 78, '#ffffff', 0.6]
    ];
    return pieces.map(([x, y, col, d]) =>
        `<span class="wrapped-spark" style="left:${x}%; top:${y}%; background:${col}; animation-delay:${d}s;"></span>`
    ).join('');
}

function buildArchetypeAtmosphere(archetypeId, color) {
    const rays = `
        <div class="wrapped-reveal-flash" style="background:radial-gradient(circle, ${color}66 0%, transparent 70%);"></div>
        <div class="wrapped-godrays" style="background:repeating-conic-gradient(from 0deg, ${color}14 0deg 12deg, transparent 12deg 30deg);"></div>
    `;

    if (archetypeId === 'berserker' || archetypeId === 'sniper') {
        const embers = [
            [14, 4, 0.0, 2.8], [26, 6, 0.7, 3.2], [41, 3, 1.2, 2.5], [58, 5, 0.3, 3.0],
            [72, 4, 1.5, 2.7], [84, 6, 0.9, 3.4], [20, 3, 1.8, 2.6], [66, 5, 0.5, 3.1]
        ].map(([x, sz, delay, dur]) =>
            `<span class="wrapped-ember" style="left:${x}%; width:${sz}px; height:${sz}px; background:${color}; box-shadow:0 0 10px ${color}; animation-delay:${delay}s; animation-duration:${dur}s;"></span>`
        ).join('');
        return rays + embers;
    }

    if (archetypeId === 'tidebringer' || archetypeId === 'marathoner') {
        return rays + `
            <div class="wrapped-wave-ring" style="border-color:${color}55;"></div>
            <div class="wrapped-wave-ring delay" style="border-color:${color}44;"></div>
        `;
    }

    if (archetypeId === 'nocturnal' || archetypeId === 'connoisseur') {
        return rays + starsLayer() + confettiLayer(color);
    }

    return rays + confettiLayer(color);
}

// Large detailed Pentagon SVG for Slide 11 (DNA Anual)
function buildLargeDnaRadarSvg(axes, color) {
    const cx = 165;
    const cy = 114;
    const maxR = 76;

    const pointAt = (idx, radius) => {
        const angle = (-Math.PI / 2) + (idx * (2 * Math.PI / 5));
        return [
            cx + radius * Math.cos(angle),
            cy + radius * Math.sin(angle)
        ];
    };

    const ringPolygon = (scale) =>
        axes.map((_, i) => pointAt(i, maxR * scale).map(n => n.toFixed(1)).join(',')).join(' ');

    const dataCoords = axes.map((a, i) => pointAt(i, maxR * a.val));
    const dataPolygon = dataCoords.map(pt => pt.map(n => n.toFixed(1)).join(',')).join(' ');

    const labelSlots = [
        { x: cx, y: 15, anchor: 'middle' },
        { x: cx + maxR + 14, y: 88, anchor: 'start' },
        { x: cx + maxR - 8, y: 196, anchor: 'start' },
        { x: cx - maxR + 8, y: 196, anchor: 'end' },
        { x: cx - maxR - 14, y: 88, anchor: 'end' }
    ];

    return `
        <svg viewBox="0 0 330 224" style="width:100%; max-width:330px; height:206px; display:block; margin:0 auto; overflow:visible;">
            <polygon points="${ringPolygon(1)}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.18)" stroke-width="1.2" />
            <polygon points="${ringPolygon(0.75)}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="2 3" />
            <polygon points="${ringPolygon(0.5)}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1" stroke-dasharray="2 2" />
            <polygon points="${ringPolygon(0.25)}" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="1" />
            ${axes.map((_, i) => {
                const [px, py] = pointAt(i, maxR);
                return `<line x1="${cx}" y1="${cy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />`;
            }).join('')}
            <g class="wrapped-dna-poly" style="transform-origin:${cx}px ${cy}px;">
                <polygon points="${dataPolygon}" fill="${color}3d" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" style="filter:drop-shadow(0 0 12px ${color}66);" />
            </g>
            ${dataCoords.map(([px, py], i) => `
                <g class="wrapped-dna-node" style="transform-origin:${px.toFixed(1)}px ${py.toFixed(1)}px; animation-delay:${0.32 + i * 0.09}s;">
                    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="${color}33" />
                    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.2" fill="#fff" stroke="${color}" stroke-width="2" />
                </g>
            `).join('')}
            ${axes.map((a, i) => {
                const pos = labelSlots[i];
                return `
                    <text x="${pos.x}" y="${pos.y}" text-anchor="${pos.anchor}" fill="rgba(255,255,255,0.85)" font-size="10" font-weight="800" letter-spacing="0.6">${a.label.toUpperCase()}</text>
                    <text x="${pos.x}" y="${pos.y + 13}" text-anchor="${pos.anchor}" fill="${color}" font-size="11.5" font-weight="900">${a.score}</text>
                `;
            }).join('')}
        </svg>
    `;
}

// Compact Pentagon SVG for Slide 12 (Collectible Card — untouched)
function buildRadarSvg(axes, color) {
    const cx = 120;
    const cy = 78;
    const maxR = 46;

    const pointAt = (idx, radius) => {
        const angle = (-Math.PI / 2) + (idx * (2 * Math.PI / 5));
        return [
            cx + radius * Math.cos(angle),
            cy + radius * Math.sin(angle)
        ];
    };

    const ringPolygon = (scale) =>
        axes.map((_, i) => pointAt(i, maxR * scale).map(n => n.toFixed(1)).join(',')).join(' ');

    const dataCoords = axes.map((a, i) => pointAt(i, maxR * a.val));
    const dataPolygon = dataCoords.map(pt => pt.map(n => n.toFixed(1)).join(',')).join(' ');

    const labelOffsets = [
        { x: cx, y: 16, anchor: 'middle' },
        { x: cx + maxR + 12, y: 63, anchor: 'start' },
        { x: cx + maxR - 6, y: 136, anchor: 'start' },
        { x: cx - maxR + 6, y: 136, anchor: 'end' },
        { x: cx - maxR - 12, y: 63, anchor: 'end' }
    ];

    return `
        <svg viewBox="0 0 240 148" style="width:100%; max-width:255px; height:128px; display:block; margin:2px auto 0; overflow:visible;">
            <polygon points="${ringPolygon(1)}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.14)" stroke-width="1" />
            <polygon points="${ringPolygon(0.55)}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="1" stroke-dasharray="2 2" />
            ${axes.map((_, i) => {
                const [px, py] = pointAt(i, maxR);
                return `<line x1="${cx}" y1="${cy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="rgba(255,255,255,0.1)" stroke-width="1" />`;
            }).join('')}
            <g class="wrapped-radar-shape" style="transform-origin:${cx}px ${cy}px;">
                <polygon points="${dataPolygon}" fill="${color}38" stroke="${color}" stroke-width="2" stroke-linejoin="round" />
                ${dataCoords.map(([px, py]) =>
                    `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.2" fill="#fff" stroke="${color}" stroke-width="1.6" />`
                ).join('')}
            </g>
            ${axes.map((a, i) => {
                const pos = labelOffsets[i];
                return `<text x="${pos.x}" y="${pos.y}" text-anchor="${pos.anchor}" fill="rgba(255,255,255,0.78)" font-size="9.5" font-weight="800" letter-spacing="0.4">${a.label.toUpperCase()}</text>`;
            }).join('')}
        </svg>
    `;
}

function stopStoryTimer() {
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }
}

function startStoryTimer(reset = true) {
    stopStoryTimer();
    if (reset) elapsedBeforePause = 0;
    isPaused = false;
    document.getElementById('wrappedStage')?.classList.remove('is-paused');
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
    document.getElementById('wrappedStage')?.classList.add('is-paused');
    elapsedBeforePause += performance.now() - slideStartTime;
    stopStoryTimer();
}

function resumeStoryTimer() {
    if (!isPaused) return;
    startStoryTimer(false);
}

function animateSlideVisuals(container) {
    // 1. Number count-ups
    container.querySelectorAll('[data-countup]').forEach(el => {
        const target = parseFloat(el.getAttribute('data-countup')) || 0;
        const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
        const suffix = el.getAttribute('data-suffix') || '';
        const duration = 850;
        const start = performance.now();

        const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    });

    // 2. Bars & SVG rings growth
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            container.querySelectorAll('[data-grow-x]').forEach(el => {
                el.style.transform = `scaleX(${el.getAttribute('data-grow-x')})`;
            });
            container.querySelectorAll('[data-grow-y]').forEach(el => {
                el.style.transform = `scaleY(${el.getAttribute('data-grow-y')})`;
            });
            container.querySelectorAll('[data-ring-offset]').forEach(el => {
                el.style.strokeDashoffset = el.getAttribute('data-ring-offset');
            });
        });
    });
}

function bindRpgCardTilt(container) {
    const card = container.querySelector('#wrappedRpgCard');
    if (!card) return;

    const updateTilt = (clientX, clientY) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const normX = ((clientX - rect.left) / rect.width) - 0.5;
        const normY = ((clientY - rect.top) / rect.height) - 0.5;
        const rotY = (normX * 16).toFixed(2);
        const rotX = (-normY * 14).toFixed(2);
        const glareX = Math.round((normX + 0.5) * 100);
        const glareY = Math.round((normY + 0.5) * 100);

        card.classList.add('is-tilting');
        card.style.setProperty('--rx', `${rotX}deg`);
        card.style.setProperty('--ry', `${rotY}deg`);
        card.style.setProperty('--gx', `${glareX}%`);
        card.style.setProperty('--gy', `${glareY}%`);
    };

    const resetTilt = () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--gx', '50%');
        card.style.setProperty('--gy', '20%');
    };

    card.addEventListener('mousemove', (e) => updateTilt(e.clientX, e.clientY));
    card.addEventListener('mouseleave', resetTilt);
    card.addEventListener('touchmove', (e) => {
        if (e.touches?.[0]) {
            updateTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: true });
    card.addEventListener('touchend', resetTilt, { passive: true });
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
            border-radius: 0; background: #09090d;
        }
        @media (min-width: 500px) {
            .wrapped-stage { height: 92vh; border-radius: 24px; border: 1px solid rgba(255,255,255,0.14); }
        }
        .wrapped-stage.is-paused * { animation-play-state: paused !important; }

        .wrapped-bars {
            position: absolute; top: 14px; left: 14px; right: 14px; z-index: 12;
            display: flex; gap: 4px;
        }
        .wrapped-bar {
            flex: 1; height: 3px; background: rgba(255,255,255,0.22); border-radius: 2px; overflow: hidden;
        }
        .wrapped-bar-fill { height: 100%; width: 0%; background: #fff; }
        .wrapped-bar.done .wrapped-bar-fill { width: 100% !important; }
        .wrapped-close {
            position: absolute; top: 26px; right: 16px; z-index: 14;
            background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.2);
            color: #fff; width: 34px; height: 34px; border-radius: 50%;
            cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center;
            backdrop-filter: blur(6px);
        }

        /* Ambient Animated Background */
        .wrapped-ambient {
            position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0;
        }
        .wrapped-orb {
            position: absolute; border-radius: 50%; filter: blur(68px); opacity: 0.42;
        }
        .wrapped-orb-a {
            width: 280px; height: 280px; top: -60px; left: -60px;
            animation: orbFloatA 8s ease-in-out infinite alternate;
        }
        .wrapped-orb-b {
            width: 260px; height: 260px; bottom: -50px; right: -50px;
            animation: orbFloatB 9.5s ease-in-out infinite alternate;
        }
        @keyframes orbFloatA {
            0%   { transform: translate(0, 0) scale(1); }
            100% { transform: translate(75px, 95px) scale(1.22); }
        }
        @keyframes orbFloatB {
            0%   { transform: translate(0, 0) scale(1.1); }
            100% { transform: translate(-80px, -85px) scale(0.92); }
        }

        .wrapped-star {
            position: absolute; background: #fff; border-radius: 50%;
            box-shadow: 0 0 8px #fff;
            animation: starTwinkle 2.4s ease-in-out infinite alternate;
        }
        @keyframes starTwinkle {
            0%   { opacity: 0.15; transform: scale(0.7); }
            100% { opacity: 0.95; transform: scale(1.3); }
        }

        .wrapped-spark {
            position: absolute; width: 6px; height: 6px; border-radius: 2px; opacity: 0.7;
            animation: sparkDrift 3.6s ease-in-out infinite alternate;
        }
        @keyframes sparkDrift {
            0%   { transform: translateY(0) rotate(0deg) scale(0.8); opacity: 0.25; }
            100% { transform: translateY(-28px) rotate(140deg) scale(1.2); opacity: 0.85; }
        }

        .wrapped-ember {
            position: absolute; bottom: -12px; border-radius: 50%;
            animation: emberRise 3s ease-out infinite;
        }
        @keyframes emberRise {
            0%   { transform: translateY(0) translateX(0) scale(1); opacity: 0; }
            20%  { opacity: 0.95; }
            100% { transform: translateY(-540px) translateX(26px) scale(0.2); opacity: 0; }
        }

        .wrapped-wave-ring {
            position: absolute; top: 28%; left: 50%; width: 200px; height: 200px;
            margin-left: -100px; margin-top: -100px; border-radius: 50%;
            border: 2px solid rgba(38, 198, 218, 0.35);
            animation: chaosPulse 3.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
        .wrapped-wave-ring.delay { animation-delay: 1.7s; }

        .wrapped-pulse-ring {
            position: absolute; top: 24%; left: 50%; width: 220px; height: 220px;
            margin-left: -110px; margin-top: -110px; border-radius: 50%;
            border: 2px solid rgba(255, 64, 129, 0.35);
            animation: chaosPulse 2.8s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
        .wrapped-pulse-ring.delay { animation-delay: 1.4s; }
        @keyframes chaosPulse {
            0%   { transform: scale(0.5); opacity: 0.8; }
            100% { transform: scale(2.1); opacity: 0; }
        }

        .wrapped-slide {
            flex: 1; padding: 54px 22px 30px; display: flex; flex-direction: column;
            justify-content: space-between; color: #fff; position: relative; overflow: hidden;
        }
        .wrapped-slide > *:not(.wrapped-ambient) { position: relative; z-index: 2; }
        .wrapped-slide.dir-next { animation: wrappedSlideNext 0.34s cubic-bezier(0.22, 1, 0.36, 1); }
        .wrapped-slide.dir-prev { animation: wrappedSlidePrev 0.34s cubic-bezier(0.22, 1, 0.36, 1); }
        @keyframes wrappedSlideNext {
            from { opacity: 0.25; transform: translateX(36px) scale(0.97); }
            to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes wrappedSlidePrev {
            from { opacity: 0.25; transform: translateX(-36px) scale(0.97); }
            to   { opacity: 1; transform: translateX(0) scale(1); }
        }

        .wrapped-stagger-1 { animation: wrappedPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.05s; }
        .wrapped-stagger-2 { animation: wrappedPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.15s; }
        .wrapped-stagger-3 { animation: wrappedPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.26s; }
        @keyframes wrappedPopUp {
            from { opacity: 0; transform: translateY(14px); }
            to   { opacity: 1; transform: translateY(0); }
        }

        .wrapped-tag {
            font-size: 11px; font-weight: 800; text-transform: uppercase;
            letter-spacing: 2px; opacity: 0.85; margin-bottom: 6px;
        }
        .wrapped-big {
            font-size: 46px; font-weight: 900; line-height: 1.04; letter-spacing: -1px;
        }
        .wrapped-card {
            background: rgba(12, 14, 22, 0.52); border: 1px solid rgba(255,255,255,0.14);
            border-radius: 16px; padding: 13px 15px; backdrop-filter: blur(10px);
        }

        /* Hero Clink Animation (Slide 1) */
        .wrapped-clink-emblem {
            font-size: 62px; display: inline-block;
            animation: clinkFloat 2.6s ease-in-out infinite alternate;
            filter: drop-shadow(0 0 22px rgba(179, 136, 255, 0.55));
        }
        @keyframes clinkFloat {
            0%   { transform: translateY(0) rotate(-4deg) scale(1); }
            100% { transform: translateY(-8px) rotate(4deg) scale(1.07); }
        }

        /* Bar Growth Helpers */
        .wrapped-grow-x {
            transform: scaleX(0); transform-origin: left center;
            transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .wrapped-grow-y {
            transform: scaleY(0); transform-origin: bottom center;
            transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* 12-Month Chart */
        .wrapped-month-chart {
            display: grid; grid-template-columns: repeat(12, 1fr); gap: 5px;
            align-items: end; height: 84px; padding-top: 8px;
        }
        .wrapped-month-col {
            display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; gap: 5px;
        }
        .wrapped-month-bar {
            width: 100%; border-radius: 4px 4px 2px 2px; min-height: 4px;
        }
        .wrapped-month-lbl {
            font-size: 9px; font-weight: 800; opacity: 0.55;
        }

        /* 7-Day Chart */
        .wrapped-week-chart {
            display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px;
            align-items: end; height: 52px; margin-top: 8px;
        }
        .wrapped-week-col {
            display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; gap: 3px;
        }
        .wrapped-week-bar {
            width: 100%; border-radius: 3px; min-height: 4px;
        }

        /* --- SLIDE 11: DNA ANUAL PENTAGON --- */
        .wrapped-dna-poly {
            animation: dnaPolyExpand 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
        }
        @keyframes dnaPolyExpand {
            from { opacity: 0; transform: scale(0.12); }
            to   { opacity: 1; transform: scale(1); }
        }
        .wrapped-dna-node {
            animation: dnaNodePop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        @keyframes dnaNodePop {
            from { opacity: 0; transform: scale(0); }
            to   { opacity: 1; transform: scale(1); }
        }

        /* --- SLIDE 12: MYTHIC COLLECTIBLE POSTER & 3-ACT REVEAL --- */
        .wrapped-reveal-flash {
            position: absolute; inset: -20%; pointer-events: none;
            animation: revealFlash 1.1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes revealFlash {
            0%   { opacity: 1; transform: scale(0.4); }
            100% { opacity: 0; transform: scale(1.6); }
        }
        .wrapped-godrays {
            position: absolute; top: 32%; left: 50%; width: 640px; height: 640px;
            margin-left: -320px; margin-top: -320px; border-radius: 50%;
            opacity: 0.55; pointer-events: none;
            animation: spinSlow 24s linear infinite;
        }
        @keyframes spinSlow {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
        }
        @keyframes spinReverse {
            from { transform: rotate(360deg); }
            to   { transform: rotate(0deg); }
        }

        .wrapped-edition-pill {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 4px 12px; border-radius: 999px;
            font-size: 10px; font-weight: 900; letter-spacing: 1.8px; text-transform: uppercase;
            background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.2);
            backdrop-filter: blur(8px);
        }

        .wrapped-card-shell {
            --rx: 0deg; --ry: 0deg; --gx: 50%; --gy: 20%;
            position: relative; border-radius: 22px; padding: 2px; overflow: hidden;
            box-shadow: 0 20px 48px rgba(0, 0, 0, 0.75);
            animation: cardReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both,
                       cardLevitate 5s ease-in-out 0.8s infinite alternate;
            transition: transform 0.25s ease-out;
        }
        .wrapped-card-shell.is-tilting {
            animation: none;
            transform: perspective(900px) rotateX(var(--rx)) rotateY(var(--ry)) scale(1.015);
            transition: transform 0.06s linear;
        }
        .wrapped-card-shell::before {
            content: ""; position: absolute; inset: -65%; z-index: 0;
            background: conic-gradient(from 0deg, transparent 0%, var(--accent) 20%, #ffffff 26%, var(--accent) 32%, transparent 55%, var(--accent) 80%, transparent 100%);
            animation: spinSlow 5.5s linear infinite;
        }
        @keyframes cardReveal {
            from { opacity: 0; transform: perspective(900px) translateY(24px) scale(0.92); }
            to   { opacity: 1; transform: perspective(900px) translateY(0) scale(1); }
        }
        @keyframes cardLevitate {
            0%   { transform: perspective(900px) rotateX(1.5deg) rotateY(-2deg) translateY(0px); }
            100% { transform: perspective(900px) rotateX(-1.5deg) rotateY(2deg) translateY(-5px); }
        }

        .wrapped-card-inner {
            position: relative; z-index: 1; border-radius: 20px;
            padding: 13px 15px; overflow: hidden;
        }
        .wrapped-foil-glare {
            position: absolute; inset: 0; pointer-events: none; z-index: 3;
            background: radial-gradient(circle at var(--gx) var(--gy), rgba(255,255,255,0.18) 0%, transparent 58%);
            mix-blend-mode: screen;
        }
        .wrapped-card-inner::after {
            content: ""; position: absolute; top: -50%; left: -80%; width: 55%; height: 200%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.11), transparent);
            transform: rotate(25deg);
            animation: rpgShimmer 4.5s ease-in-out infinite;
            pointer-events: none; z-index: 3;
        }
        @keyframes rpgShimmer {
            0%, 42% { left: -80%; }
            100%    { left: 150%; }
        }

        /* Act 2: Hero Emblem + Arcane Rings */
        .wrapped-arcane-stage {
            position: relative; width: 66px; height: 66px; margin: 0 auto;
            display: flex; align-items: center; justify-content: center;
            animation: emblemSlam 0.75s cubic-bezier(0.34, 1.56, 0.64, 1) 0.24s both;
        }
        @keyframes emblemSlam {
            0%   { opacity: 0; transform: scale(1.85) rotate(-14deg); }
            100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
        .wrapped-arcane-ring-cw {
            position: absolute; inset: 0; animation: spinSlow 11s linear infinite;
        }
        .wrapped-arcane-ring-ccw {
            position: absolute; inset: 6px; animation: spinReverse 8s linear infinite;
        }

        /* Act 3: Title & Radar Reveal */
        .wrapped-act3-title {
            animation: titleSlam 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.42s both;
        }
        @keyframes titleSlam {
            from { opacity: 0; letter-spacing: 3px; transform: translateY(8px); }
            to   { opacity: 1; letter-spacing: -0.4px; transform: translateY(0); }
        }
        .wrapped-act3-body {
            animation: wrappedPopUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.56s both;
        }
        .wrapped-radar-shape {
            animation: radarExpand 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.65s both;
        }
        @keyframes radarExpand {
            from { opacity: 0; transform: scale(0.15); }
            to   { opacity: 1; transform: scale(1); }
        }

        /* 10-Segment RPG Energy Meter */
        .wrapped-seg-grid {
            display: grid; grid-template-columns: repeat(10, 1fr); gap: 4px; margin-top: 5px;
        }
        .wrapped-seg {
            height: 6px; border-radius: 2px; background: rgba(255,255,255,0.1);
        }
        .wrapped-seg.lit {
            animation: segIgnite 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes segIgnite {
            from { opacity: 0; transform: scaleY(0.3); }
            to   { opacity: 1; transform: scaleY(1); }
        }

        .wrapped-trait-pill {
            display: inline-flex; align-items: center; gap: 4px;
            background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2);
            padding: 3px 9px; border-radius: 20px; font-size: 10.5px; font-weight: 800;
        }
        .wrapped-reason-pill {
            display: inline-block; margin-top: 4px; padding: 3px 11px; border-radius: 20px;
            font-size: 10.5px; font-weight: 800; letter-spacing: 0.3px;
            background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.2);
        }
        .wrapped-delta-badge {
            display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 10px;
            font-size: 11px; font-weight: 800; vertical-align: middle;
            background: rgba(255,215,0,0.18); color: #FFD700;
        }
        .wrapped-nav-hint {
            position: absolute; bottom: 10px; left: 0; right: 0; text-align: center;
            font-size: 10px; color: rgba(255,255,255,0.38); letter-spacing: 1px; text-transform: uppercase;
            pointer-events: none; z-index: 10;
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
        if (wasLongHold) resumeStoryTimer();
    };

    let touchStartX = 0;
    stage.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
        onHoldStart(e);
    }, { passive: true });

    stage.addEventListener('touchend', (e) => {
        onHoldEnd();
        const diff = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(diff) > 45) {
            wasLongHold = true;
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
        animateSlideVisuals(slideEl);
        bindRpgCardTilt(slideEl);
    }

    const shareBtn = document.getElementById('wrappedShareBtn');
    if (shareBtn && window._wrappedSharePayload) {
        shareBtn.onclick = (e) => {
            e.stopPropagation();
            pauseStoryTimer();
            const text = window._wrappedSharePayload;
            if (navigator.share) {
                navigator.share({ title: 'Cheers Wrapped', text }).catch(() => {});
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
        slideDirection = 'prev';
        renderCurrentSlide();
    }
}

function buildSlides(data, identity) {
    const { year, first, totals, top, goldenMonth, chaos, stamina, latestPour, habits, timeMachine, trophies, clan } = data;
    const { main, secondaries } = identity;
    const { monthVolumes, weekdayCounts } = buildDistributions(chaos);
    const dnaAxes = computeDnaAxes(data);

    // Chart helpers
    const maxMonthVol = Math.max(...monthVolumes, 1);
    const monthInitials = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

    const maxWeekCnt = Math.max(...weekdayCounts, 1);
    const weekInitials = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
    const favWeekMap = { Segunda: 0, Terça: 1, Quarta: 2, Quinta: 3, Sexta: 4, Sábado: 5, Domingo: 6 };
    const favWeekIdx = favWeekMap[habits.favWeekday] ?? -1;

    const top1Count = top.top5[0]?.[1] || 1;
    const pureAlcRatio = totals.totalLiters > 0 ? Math.min(1, totals.pureAlcLiters / totals.totalLiters) : 0;

    // SVG Ring for Food ON %
    const ringR = 22;
    const ringCirc = 2 * Math.PI * ringR;
    const foodPctClamped = Math.max(0, Math.min(100, habits.foodOnPct));
    const ringOffset = ringCirc * (1 - foodPctClamped / 100);

    // Time Machine visual ratio
    const tmPrev = timeMachine.hasPrevYear ? timeMachine.prevLiters : timeMachine.h1Liters;
    const tmCurr = timeMachine.hasPrevYear ? totals.totalLiters : timeMachine.h2Liters;
    const tmMax = Math.max(tmPrev, tmCurr, 1);

    // Endurance vs Sprint ratios
    const marathonScale = Math.min(1, Math.max(0.15, stamina.longestHours / 18));
    const sprintIcons = Math.min(12, Math.max(1, stamina.maxBurstCount));

    // Slide 11 & 12 Radar + RPG Collectible Card helpers
    const largeDnaRadarSvg = buildLargeDnaRadarSvg(dnaAxes, main.color);
    const litSegments = Math.max(1, Math.min(10, Math.round((main.strength || 0) / 10)));
    const editionSub = clan.rank > 0 ? `CLÃ #${clan.rank} DE ${clan.size}` : (main.trait || 'EDIÇÃO ANUAL').toUpperCase();
    const radarSvg = buildRadarSvg(dnaAxes, main.color);

    return [
        // 1. Primeiro Copo
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#120a2e,#1e1042,#090912);">
            ${ambientBackdrop('#7C4DFF', '#E040FB')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#B388FF;">Cheers Wrapped ${year}</div>
                <div style="font-size:30px; font-weight:900; line-height:1.15;">Tudo começou com o primeiro copo...</div>
            </div>

            <div class="wrapped-stagger-2" style="text-align:center; margin:10px 0;">
                <div class="wrapped-clink-emblem">🥂</div>
            </div>

            <div class="wrapped-card wrapped-stagger-3" style="text-align:center; padding:20px 16px;">
                <div style="font-size:10px; text-transform:uppercase; letter-spacing:1.5px; color:#B388FF; font-weight:800;">Primeiro Registo</div>
                <div style="font-size:25px; font-weight:900; margin-top:4px;">${escapeHtml(first.drinkName)}</div>
                <div style="font-size:14px; color:#D1C4E9; font-weight:700; margin-top:4px;">${first.volume}ml · ${first.abv.toFixed(1)}% ABV</div>
                <div style="font-size:12px; opacity:0.65; margin-top:10px;">📅 ${first.dateStr}</div>
            </div>
        </div>`,

        // 2. Os Teus Números
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#241000,#3b1a00,#120900);">
            ${ambientBackdrop('#FF9800', '#FF5722')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#FF9800;">Os Teus Números</div>
                <div class="wrapped-big" style="color:#FF9800; font-size:52px;" data-countup="${totals.totalLiters.toFixed(1)}" data-decimals="1" data-suffix=" L">0.0 L</div>
                <div style="font-size:16px; opacity:0.88; margin-top:4px;">distribuídos por <b>${totals.totalDrinks} bebidas</b> em ${year}.</div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="display:flex; justify-content:space-between; align-items:baseline;">
                    <div>
                        <div style="font-size:11px; text-transform:uppercase; opacity:0.65;">Álcool Puro Estimado</div>
                        <div style="font-size:26px; font-weight:900; margin-top:2px;" data-countup="${totals.pureAlcLiters.toFixed(2)}" data-decimals="2" data-suffix=" L">0.00 L</div>
                    </div>
                    <div style="font-size:12px; color:#FFB74D; font-weight:800;">${totals.avgAbv.toFixed(1)}% ABV médio</div>
                </div>
                <div style="height:8px; background:rgba(255,255,255,0.1); border-radius:6px; overflow:hidden; margin-top:12px;">
                    <div class="wrapped-grow-x" data-grow-x="${Math.max(0.06, pureAlcRatio * 4).toFixed(2)}" style="height:100%; width:100%; background:linear-gradient(90deg,#FF9800,#FF3D00); border-radius:6px;"></div>
                </div>
            </div>

            <div class="wrapped-card wrapped-stagger-3" style="text-align:center;">
                <div style="font-size:15px; font-weight:800;">${totals.scaleComparison}</div>
            </div>
        </div>`,

        // 3. Top 5 Bebidas (com barras animadas)
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#001f1f,#003d33,#001010);">
            ${ambientBackdrop('#00E5FF', '#1DE9B6')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#00E5FF;">Top 5 Bebidas</div>
                <div style="font-size:24px; font-weight:900;">${top.relStatus}</div>
                <div style="font-size:12px; opacity:0.78; margin-top:4px;">
                    <b>${escapeHtml(top.top1Name)}</b> representou <b>${Math.round(top.top1SharePct)}%</b> de tudo (${top.uniqueCount} diferentes).
                </div>
            </div>

            <div class="wrapped-card wrapped-stagger-2" style="padding:12px 14px;">
                ${top.top5.map(([n, c], i) => {
                    const ratio = Math.max(0.08, c / top1Count);
                    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
                    return `
                        <div style="margin-bottom:${i < top.top5.length - 1 ? '11px' : '0'};">
                            <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
                                <span style="font-weight:800;"><span style="margin-right:6px;">${medal}</span>${escapeHtml(n)}</span>
                                <span style="color:#00E5FF; font-weight:900;">x${c}</span>
                            </div>
                            <div style="height:6px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden;">
                                <div class="wrapped-grow-x" data-grow-x="${ratio.toFixed(2)}" style="height:100%; width:100%; background:${i === 0 ? 'linear-gradient(90deg,#00E5FF,#1DE9B6)' : 'rgba(0,229,255,0.45)'}; border-radius:4px; transition-delay:${0.15 + i * 0.08}s;"></div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>

            <div class="wrapped-stagger-3" style="font-size:11px; text-align:center; opacity:0.65;">
                Volume médio da favorita: ~${Math.round(top.favDrinkAvgVol)} ml por copo
            </div>
        </div>`,

        // 4. Golden Month (com Gráfico de 12 Meses)
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#261c00,#473300,#120d00);">
            ${ambientBackdrop('#FFD54F', '#FFA000')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#FFD54F;">Golden Month</div>
                <div style="font-size:18px; font-weight:700; opacity:0.85;">O mês que carregou o teu ano</div>
                <div class="wrapped-big" style="color:#FFD54F; margin-top:4px;">🏆 ${goldenMonth.name}</div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="font-size:10px; text-transform:uppercase; opacity:0.6; letter-spacing:1px;">Ritmo Mensal (${year})</div>
                <div class="wrapped-month-chart">
                    ${monthVolumes.map((vol, idx) => {
                        const isWinner = idx === goldenMonth.index;
                        const hPct = vol > 0 ? Math.max(10, Math.round((vol / maxMonthVol) * 100)) : 5;
                        return `
                            <div class="wrapped-month-col">
                                <div class="wrapped-month-bar wrapped-grow-y" data-grow-y="1" style="height:${hPct}%; background:${isWinner ? 'linear-gradient(180deg,#FFE57F,#FFA000)' : 'rgba(255,255,255,0.16)'}; box-shadow:${isWinner ? '0 0 12px rgba(255,213,79,0.6)' : 'none'}; transition-delay:${0.1 + idx * 0.04}s;"></div>
                                <span class="wrapped-month-lbl" style="${isWinner ? 'color:#FFD54F; opacity:1;' : ''}">${monthInitials[idx]}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <div class="wrapped-card wrapped-stagger-3" style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <div style="font-size:10px; text-transform:uppercase; opacity:0.6;">Volume · Registos</div>
                    <div style="font-size:20px; font-weight:900; color:#FFD54F; margin-top:2px;">${goldenMonth.liters.toFixed(1)} L <span style="font-size:13px; color:#fff; opacity:0.8;">(${goldenMonth.count} beb.)</span></div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:22px; font-weight:900; color:#FFD54F;">${goldenMonth.pctOfYear.toFixed(1)}%</div>
                    <div style="font-size:10px; opacity:0.7;">do teu ano</div>
                </div>
            </div>
        </div>`,

        // 5. Pico de Caos (com ondas de pulso)
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#2b0010,#4a001a,#120006);">
            ${ambientBackdrop('#FF1744', '#FF4081', '<div class="wrapped-pulse-ring"></div><div class="wrapped-pulse-ring delay"></div>')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#FF4081;">Pico de Caos</div>
                <div style="font-size:24px; font-weight:900; line-height:1.15;">O dia em que o fígado pediu férias</div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="font-size:10px; text-transform:uppercase; opacity:0.6;">Dia Mais Pesado</div>
                <div style="font-size:26px; font-weight:900; color:#FF4081; margin-top:4px;">${chaos.bestDayDate}</div>
                <div style="font-size:15px; margin-top:4px;"><b>${chaos.bestDayLiters.toFixed(2)} L</b> em ${chaos.bestDayCount} bebidas</div>
                <div style="margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08); font-size:12px; color:#FF80AB; font-weight:800;">
                    🔥 Representou ${chaos.bestDayPct.toFixed(1)}% de todo o teu ano.
                </div>
            </div>

            <div class="wrapped-card wrapped-stagger-3">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-size:10px; text-transform:uppercase; opacity:0.6;">TAS Máxima Estimada</div>
                        <div style="font-size:34px; font-weight:900; margin-top:2px;"><span data-countup="${chaos.peakBac.toFixed(2)}" data-decimals="2">0.00</span> <span style="font-size:14px; opacity:0.7;">g/L</span></div>
                    </div>
                    <div style="font-size:34px;">🚨</div>
                </div>
            </div>
        </div>`,

        // 6. Resistência vs. Velocidade
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#001d2e,#00334d,#000d14);">
            ${ambientBackdrop('#00B0FF', '#FFAB40')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#40C4FF;">Resistência vs. Velocidade</div>
                <div style="font-size:24px; font-weight:900;">O teu motor em ${year}</div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:10px; text-transform:uppercase; opacity:0.65;">⏳ Noite Maratona</div>
                    <div style="font-size:11px; color:#40C4FF; font-weight:800;">${stamina.longestDateStr}</div>
                </div>
                <div style="font-size:26px; font-weight:900; color:#40C4FF; margin-top:4px;">${stamina.longestHours.toFixed(1)} horas seguidas</div>
                <div style="font-size:12px; opacity:0.8; margin-top:2px;">${stamina.longestDrinksCount} bebidas registadas na sessão</div>
                <div style="height:6px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden; margin-top:10px;">
                    <div class="wrapped-grow-x" data-grow-x="${marathonScale.toFixed(2)}" style="height:100%; width:100%; background:linear-gradient(90deg,#00B0FF,#40C4FF);"></div>
                </div>
            </div>

            <div class="wrapped-card wrapped-stagger-3">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:10px; text-transform:uppercase; opacity:0.65;">⚡ Velocidade Máxima (1h)</div>
                    <div style="font-size:11px; color:#FFAB40; font-weight:800;">${stamina.burstDateStr}</div>
                </div>
                <div style="font-size:26px; font-weight:900; color:#FFAB40; margin-top:4px;">${stamina.maxBurstCount} bebidas em 60 min</div>
                <div style="font-size:12px; opacity:0.8; margin-top:2px;">Janela: ${stamina.burstWindowStr}</div>
                <div style="display:flex; gap:4px; margin-top:10px;">
                    ${Array.from({ length: sprintIcons }).map(() => `<span style="flex:1; height:6px; border-radius:3px; background:#FFAB40;"></span>`).join('')}
                </div>
            </div>
            ${stamina.sameNight ? `<div class="wrapped-stagger-3" style="font-size:11px; color:#40C4FF; text-align:center; font-weight:800;">✨ Ambos os recordes aconteceram na mesma noite!</div>` : ''}
        </div>`,

        // 7. Última Resistência (Céu estrelado + relógio neon)
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#08081c,#141136,#04040d);">
            ${ambientBackdrop('#536DFE', '#7C4DFF', starsLayer())}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#9FA8DA;">🌙 Última Resistência</div>
                <div style="font-size:18px; font-weight:700; opacity:0.85;">O registo mais tardio de ${year}</div>
            </div>

            <div class="wrapped-stagger-2" style="text-align:center; margin:6px 0;">
                <div style="font-size:62px; font-weight:900; letter-spacing:-2px; color:#E8EAF6; text-shadow:0 0 28px rgba(159,168,218,0.65); line-height:1;">
                    ${latestPour.timeStr}
                </div>
                <div style="font-size:12px; color:#9FA8DA; font-weight:700; margin-top:6px;">${latestPour.dateStr}</div>
            </div>

            <div class="wrapped-card wrapped-stagger-3" style="text-align:center;">
                <div style="font-size:20px; font-weight:900;">🍺 ${escapeHtml(latestPour.drinkName)}</div>
                <div style="font-size:13px; font-style:italic; opacity:0.85; margin-top:8px; line-height:1.4;">
                    "${latestPour.dynamicLine}"
                </div>
            </div>
        </div>`,

        // 8. Relógio & Disciplina (Gráfico semanal + Anel circular)
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#0a192f,#132742,#050b14);">
            ${ambientBackdrop('#64FFDA', '#00BFA5')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#64FFDA;">Relógio & Disciplina</div>
                <div style="font-size:24px; font-weight:900;">Os teus hábitos em ${year}</div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:10px; opacity:0.65; text-transform:uppercase;">Dia Favorito</span>
                    <span style="font-size:15px; font-weight:900; color:#64FFDA;">${habits.favWeekday}</span>
                </div>
                <div class="wrapped-week-chart">
                    ${weekdayCounts.map((cnt, idx) => {
                        const isFav = idx === favWeekIdx;
                        const hPct = cnt > 0 ? Math.max(12, Math.round((cnt / maxWeekCnt) * 100)) : 6;
                        return `
                            <div class="wrapped-week-col">
                                <div class="wrapped-week-bar wrapped-grow-y" data-grow-y="1" style="height:${hPct}%; background:${isFav ? '#64FFDA' : 'rgba(255,255,255,0.16)'}; transition-delay:${0.1 + idx * 0.05}s;"></div>
                                <span style="font-size:9px; font-weight:800; opacity:${isFav ? '1' : '0.5'}; color:${isFav ? '#64FFDA' : '#fff'};">${weekInitials[idx]}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <div class="wrapped-stagger-3" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <div class="wrapped-card" style="display:flex; flex-direction:column; justify-content:center;">
                    <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Hora de Pico</div>
                    <div style="font-size:22px; font-weight:900; color:#64FFDA; margin-top:2px;">${habits.peakHourStr}</div>
                    <div style="font-size:11px; opacity:0.75; margin-top:6px;">${habits.maxStreak}d 🔥 / ${habits.maxDryDays}d 🏜️</div>
                </div>
                <div class="wrapped-card" style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Com Comida</div>
                        <div style="font-size:22px; font-weight:900; margin-top:2px;">${Math.round(habits.foodOnPct)}%</div>
                        <div style="font-size:10px; opacity:0.65;">dos registos</div>
                    </div>
                    <svg width="54" height="54" viewBox="0 0 54 54">
                        <circle cx="27" cy="27" r="${ringR}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="5" />
                        <circle cx="27" cy="27" r="${ringR}" fill="none" stroke="#64FFDA" stroke-width="5" stroke-linecap="round"
                            stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringCirc.toFixed(1)}"
                            data-ring-offset="${ringOffset.toFixed(1)}"
                            transform="rotate(-90 27 27)"
                            style="transition: stroke-dashoffset 0.95s cubic-bezier(0.22, 1, 0.36, 1);" />
                    </svg>
                </div>
            </div>
        </div>`,

        // 9. Máquina do Tempo (com barras comparativas)
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#1a1a00,#332d00,#101000);">
            ${ambientBackdrop('#FFD700', '#FFA000')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#FFD700;">Máquina do Tempo</div>
                <div style="font-size:25px; font-weight:900;">
                    ${timeMachine.hasPrevYear ? `${timeMachine.prevYear} vs. ${year}` : `1.ª vs. 2.ª Metade de ${year}`}
                </div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="font-size:10px; opacity:0.65; text-transform:uppercase; margin-bottom:8px;">Comparação de Volume</div>
                <div style="margin-bottom:8px;">
                    <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:3px;">
                        <span style="opacity:0.75;">${timeMachine.hasPrevYear ? timeMachine.prevYear : 'Jan – Jun'}</span>
                        <b>${tmPrev.toFixed(1)} L</b>
                    </div>
                    <div style="height:8px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden;">
                        <div class="wrapped-grow-x" data-grow-x="${Math.max(0.06, tmPrev / tmMax).toFixed(2)}" style="height:100%; width:100%; background:rgba(255,255,255,0.45);"></div>
                    </div>
                </div>
                <div>
                    <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:3px;">
                        <span style="color:#FFD700; font-weight:800;">${timeMachine.hasPrevYear ? year : 'Jul – Dez'}</span>
                        <b style="color:#FFD700;">${tmCurr.toFixed(1)} L ${timeMachine.hasPrevYear ? `<span class="wrapped-delta-badge">${formatDelta(timeMachine.volDeltaPct, 0, '%')}</span>` : ''}</b>
                    </div>
                    <div style="height:8px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden;">
                        <div class="wrapped-grow-x" data-grow-x="${Math.max(0.06, tmCurr / tmMax).toFixed(2)}" style="height:100%; width:100%; background:linear-gradient(90deg,#FFD700,#FFA000); transition-delay:0.2s;"></div>
                    </div>
                </div>
            </div>

            ${timeMachine.hasPrevYear ? `
                <div class="wrapped-stagger-3" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                    <div class="wrapped-card">
                        <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Bebidas</div>
                        <div style="font-size:18px; font-weight:900; margin-top:4px;">${timeMachine.prevDrinksCount} → <span style="color:#FFD700;">${totals.totalDrinks}</span></div>
                        <div style="font-size:11px; color:#FFD700; font-weight:800; margin-top:2px;">${formatDelta(timeMachine.drinksDelta, 0)} registos</div>
                    </div>
                    <div class="wrapped-card">
                        <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">ABV Médio</div>
                        <div style="font-size:18px; font-weight:900; margin-top:4px;">${timeMachine.prevAvgAbv.toFixed(1)}% → <span style="color:#FFD700;">${totals.avgAbv.toFixed(1)}%</span></div>
                        <div style="font-size:11px; color:#FFD700; font-weight:800; margin-top:2px;">${formatDelta(timeMachine.abvDelta, 1, '%')}</div>
                    </div>
                </div>
            ` : `
                <div class="wrapped-card wrapped-stagger-3" style="text-align:center;">
                    <div style="font-size:13px; opacity:0.85;">${timeMachine.h1Count} bebidas na 1.ª metade vs. <b>${timeMachine.h2Count} bebidas</b> na 2.ª metade.</div>
                </div>
            `}
        </div>`,

        // 10. Troféus & Clã
        `<div class="wrapped-slide" style="background:linear-gradient(160deg,#1f0029,#360047,#100014);">
            ${ambientBackdrop('#EA80FC', '#AA00FF')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:#EA80FC;">Troféus & Clã</div>
                <div style="font-size:25px; font-weight:900;">O teu impacto em ${year}</div>
            </div>

            <div class="wrapped-card wrapped-stagger-2">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Badges em ${year}</div>
                        <div style="font-size:22px; font-weight:900; color:#EA80FC; margin-top:2px;">${trophies.badgesCount} desbloqueados</div>
                    </div>
                    <div style="font-size:30px;">${trophies.rarestBadge ? trophies.rarestBadge.icon : '🏅'}</div>
                </div>
                ${trophies.rarestBadge ? `<div style="font-size:12px; margin-top:6px; opacity:0.9;">Mais raro: <b>${trophies.rarestBadge.name}</b> <span style="opacity:0.7;">(${trophies.rarestBadge.rarity})</span></div>` : ''}
            </div>

            ${clan.rank > 0 ? `
                <div class="wrapped-card wrapped-stagger-2">
                    <div style="display:flex; justify-content:space-between; align-items:baseline;">
                        <div>
                            <div style="font-size:10px; opacity:0.6; text-transform:uppercase;">Posição no Clã</div>
                            <div style="font-size:26px; font-weight:900; margin-top:2px;">#${clan.rank} <span style="font-size:13px; opacity:0.7;">de ${clan.size}</span></div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:18px; font-weight:900; color:#EA80FC;">${clan.sharePct}% do clã</div>
                            ${clan.top1Months > 0 ? `<div style="font-size:11px; color:#FFD700; font-weight:800;">${clan.top1Months}x Líder Mensal 👑</div>` : ''}
                        </div>
                    </div>
                    <div style="height:6px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden; margin-top:10px;">
                        <div class="wrapped-grow-x" data-grow-x="${Math.max(0.05, clan.sharePct / 100).toFixed(2)}" style="height:100%; width:100%; background:linear-gradient(90deg,#EA80FC,#FFD700);"></div>
                    </div>
                </div>
                ${clan.rivalLine ? `<div class="wrapped-card wrapped-stagger-3" style="font-size:13px; line-height:1.45;">⚔️ ${clan.rivalLine}</div>` : ''}
            ` : `
                <div class="wrapped-card wrapped-stagger-3" style="font-size:13px; opacity:0.8;">Junta-te a um clã para comparar o teu ranking anual com os teus amigos.</div>
            `}
        </div>`,

        // 11. DNA Anual (Pentágono Detalhado antes da revelação final)
        `<div class="wrapped-slide" style="background:radial-gradient(circle at 50% 34%, ${main.color}26 0%, #0d101b 56%, #06070c 100%);">
            ${ambientBackdrop(main.color, '#7C4DFF')}
            <div class="wrapped-stagger-1">
                <div class="wrapped-tag" style="color:${main.color};">DNA Anual ${year}</div>
                <div style="font-size:23px; font-weight:900; line-height:1.15;">A assinatura do teu ano</div>
            </div>

            <div class="wrapped-stagger-2" style="margin:2px 0;">
                ${largeDnaRadarSvg}
            </div>

            <div class="wrapped-card wrapped-stagger-3" style="padding:11px 14px;">
                ${dnaAxes.map((axis, idx) => `
                    <div style="margin-bottom:${idx < dnaAxes.length - 1 ? '8px' : '0'};">
                        <div style="display:flex; justify-content:space-between; align-items:baseline; font-size:11.5px;">
                            <span><b style="color:#fff;">${axis.label}</b> <span style="opacity:0.65; font-size:10.5px;">· ${axis.detail}</span></span>
                            <span style="color:${main.color}; font-weight:900;">${axis.score}</span>
                        </div>
                        <div style="height:4px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden; margin-top:3px;">
                            <div class="wrapped-grow-x" data-grow-x="${axis.val.toFixed(2)}" style="height:100%; width:100%; background:${main.color}; border-radius:3px; transition-delay:${0.2 + idx * 0.06}s;"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>`,

        // 12. Identidade Final (Carta Colecionável 3D + Radar Pentagonal + Revelação em 3 Atos — intocado)
        `<div class="wrapped-slide" style="background:radial-gradient(circle at 50% 24%, ${main.color}2e 0%, #0d0e15 52%, #050508 100%); padding-top:46px; padding-bottom:26px;">
            ${ambientBackdrop(main.color, '#ffffff22', buildArchetypeAtmosphere(main.id, main.color))}

            <div class="wrapped-stagger-1" style="text-align:center;">
                <span class="wrapped-edition-pill" style="border-color:${main.color}66; color:${main.color};">
                    ★ WRAPPED ${year} · ${editionSub} ★
                </span>
            </div>

            <div id="wrappedRpgCard" class="wrapped-card-shell" style="--accent:${main.color};">
                <div class="wrapped-card-inner" style="background:radial-gradient(circle at 50% 16%, ${main.color}28, rgba(10, 11, 18, 0.94) 68%);">
                    <div class="wrapped-foil-glare"></div>

                    <div class="wrapped-arcane-stage">
                        <svg class="wrapped-arcane-ring-cw" viewBox="0 0 66 66">
                            <circle cx="33" cy="33" r="30" fill="none" stroke="${main.color}" stroke-width="1.3" stroke-dasharray="10 5 3 5" opacity="0.8" />
                        </svg>
                        <svg class="wrapped-arcane-ring-ccw" viewBox="0 0 54 54">
                            <circle cx="27" cy="27" r="24" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="2 6" opacity="0.45" />
                        </svg>
                        <span style="font-size:38px; line-height:1; filter:drop-shadow(0 0 16px ${main.color});">${main.icon}</span>
                    </div>

                    <div class="wrapped-act3-title" style="text-align:center; margin-top:4px;">
                        <div style="font-size:25px; font-weight:900; background:linear-gradient(180deg,#ffffff 25%,${main.color} 100%); -webkit-background-clip:text; -webkit-text-fill-color:transparent; filter:drop-shadow(0 2px 10px ${main.color}44);">
                            ${main.title}
                        </div>
                        ${main.reason ? `<div class="wrapped-reason-pill" style="border-color:${main.color}66; color:${main.color};">${main.reason}</div>` : ''}
                        <div style="font-size:11px; opacity:0.78; margin-top:4px; line-height:1.3;">${main.desc}</div>
                    </div>

                    <div class="wrapped-act3-body">
                        ${radarSvg}

                        ${secondaries.length ? `
                            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:5px; margin-top:2px;">
                                ${secondaries.map(s => `<span class="wrapped-trait-pill" style="border-color:${s.color || main.color}55;">${s.icon} ${s.trait}</span>`).join('')}
                            </div>
                        ` : ''}

                        <div style="margin-top:8px;">
                            <div style="display:flex; justify-content:space-between; font-size:9.5px; text-transform:uppercase; letter-spacing:1px; opacity:0.82;">
                                <span>Identity Strength</span>
                                <span style="color:${main.color}; font-weight:900;">${main.strength}/100</span>
                            </div>
                            <div class="wrapped-seg-grid">
                                ${Array.from({ length: 10 }).map((_, idx) => {
                                    const isLit = idx < litSegments;
                                    return `<span class="wrapped-seg ${isLit ? 'lit' : ''}" style="${isLit ? `background:${main.color}; box-shadow:0 0 8px ${main.color}88; animation-delay:${0.6 + idx * 0.045}s;` : ''}"></span>`;
                                }).join('')}
                            </div>
                        </div>

                        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-top:9px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.1); text-align:center;">
                            <div>
                                <div style="font-size:8.5px; opacity:0.55; letter-spacing:0.5px;">VOLUME</div>
                                <div style="font-size:13px; font-weight:900;">${totals.totalLiters.toFixed(1)}L</div>
                            </div>
                            <div>
                                <div style="font-size:8.5px; opacity:0.55; letter-spacing:0.5px;">BEBIDAS</div>
                                <div style="font-size:13px; font-weight:900;">${totals.totalDrinks}</div>
                            </div>
                            <div>
                                <div style="font-size:8.5px; opacity:0.55; letter-spacing:0.5px;">TOP</div>
                                <div style="font-size:12.5px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(top.top1Name)}</div>
                            </div>
                            <div>
                                <div style="font-size:8.5px; opacity:0.55; letter-spacing:0.5px;">PICO</div>
                                <div style="font-size:12.5px; font-weight:900;">${goldenMonth.name.slice(0, 3)}.</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <button id="wrappedShareBtn" class="wrapped-stagger-3" style="width:100%; padding:13px; border-radius:14px; border:none; background:linear-gradient(90deg,${main.color},#ffffff 180%); color:#000; font-weight:900; font-size:15px; cursor:pointer; box-shadow:0 8px 24px ${main.color}55; letter-spacing:0.2px;">
                📤 Partilhar Wrapped
            </button>
        </div>`
    ];
}

export function initWrapped(drinks, profile) {
    cachedDrinks = drinks || [];
    cachedProfile = profile || {};
    ensureWrappedModal();
}

export async function openWrapped(year = getAdjustedDate(new Date()).getFullYear()) {
    ensureWrappedModal();
    closeMenuIfOpen();

    const data = await computeWrappedData(cachedDrinks, cachedProfile, year);

    if (data.empty) {
        currentSlides = [`
            <div class="wrapped-slide" style="background:linear-gradient(155deg,#141414,#2a1a00); text-align:center; justify-content:center;">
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

    const identity = evaluateYearlyIdentity(data.personaMetrics);
    const { main, secondaries } = identity;

    window._wrappedSharePayload = [
        `🍻 Cheers Wrapped ${year}`,
        `${main.icon} ${main.title} (${main.strength}/100)${secondaries.length ? ` · ${secondaries.map(s => s.trait).join(' · ')}` : ''}`,
        main.reason ? `✨ ${main.reason}` : '',
        `💧 Volume: ${data.totals.totalLiters.toFixed(1)} L (${data.totals.totalDrinks} bebidas)`,
        `🏆 Mês Dourado: ${data.goldenMonth.name} (${data.goldenMonth.liters.toFixed(1)} L)`,
        `🔥 Top Bebida: ${data.top.top1Name} (${Math.round(data.top.top1SharePct)}%)`,
        data.clan.rank > 0 ? `⚔️ Clã: #${data.clan.rank} de ${data.clan.size} (${data.clan.sharePct}% do volume)` : ''
    ].filter(Boolean).join('\n');

    currentSlides = buildSlides(data, identity);
    currentSlideIndex = 0;
    slideDirection = 'next';
    renderCurrentSlide();
    document.getElementById('wrappedModal').classList.add('open');
}

window.openWrapped = openWrapped;