// public/js/ui/levels.js
// NO ?v= tags on imports. No external dependencies.

// ============================================================
// LEVEL TABLE  —  100 levels, power-curve (exponent 2.5)
// L1 = 0 XP  |  L10 ≈ 1.2k  |  L50 ≈ 86k  |  L100 = 500,000 XP
// Early levels are fast; late levels are brutally slow.
// ============================================================
export const LEVEL_TABLE = [
  { level:   1, xpRequired:       0, title: 'Initiate' },
  { level:   2, xpRequired:       5, title: 'Apprentice' },
  { level:   3, xpRequired:      29, title: 'Casual' },
  { level:   4, xpRequired:      80, title: 'Regular' },
  { level:   5, xpRequired:     164, title: 'Enthusiast' },
  { level:   6, xpRequired:     287, title: 'Aficionado' },
  { level:   7, xpRequired:     452, title: 'Connoisseur' },
  { level:   8, xpRequired:     665, title: 'Devotee' },
  { level:   9, xpRequired:     928, title: 'Adept' },
  { level:  10, xpRequired:    1246, title: 'Veteran' },
  { level:  11, xpRequired:    1621, title: 'Seasoned' },
  { level:  12, xpRequired:    2058, title: 'Experienced' },
  { level:  13, xpRequired:    2558, title: 'Practiced' },
  { level:  14, xpRequired:    3124, title: 'Skilled' },
  { level:  15, xpRequired:    3760, title: 'Proficient' },
  { level:  16, xpRequired:    4468, title: 'Artisan' },
  { level:  17, xpRequired:    5250, title: 'Craftsman' },
  { level:  18, xpRequired:    6109, title: 'Expert' },
  { level:  19, xpRequired:    7048, title: 'Authority' },
  { level:  20, xpRequired:    8068, title: 'Specialist' },
  { level:  21, xpRequired:    9172, title: 'Savant' },
  { level:  22, xpRequired:   10362, title: 'Sage' },
  { level:  23, xpRequired:   11640, title: 'Scholar' },
  { level:  24, xpRequired:   13008, title: 'Virtuoso' },
  { level:  25, xpRequired:   14468, title: 'Maven' },
  { level:  26, xpRequired:   16023, title: 'Luminary' },
  { level:  27, xpRequired:   17673, title: 'Maestro' },
  { level:  28, xpRequired:   19422, title: 'Master' },
  { level:  29, xpRequired:   21270, title: 'Grand Master' },
  { level:  30, xpRequired:   23221, title: 'Champion' },
  { level:  31, xpRequired:   25275, title: 'Elite' },
  { level:  32, xpRequired:   27434, title: 'Legend' },
  { level:  33, xpRequired:   29700, title: 'Myth' },
  { level:  34, xpRequired:   32075, title: 'Icon' },
  { level:  35, xpRequired:   34560, title: 'Titan' },
  { level:  36, xpRequired:   37158, title: 'Colossus' },
  { level:  37, xpRequired:   39869, title: 'Behemoth' },
  { level:  38, xpRequired:   42696, title: 'Leviathan' },
  { level:  39, xpRequired:   45640, title: 'Juggernaut' },
  { level:  40, xpRequired:   48702, title: 'Warlord' },
  { level:  41, xpRequired:   51884, title: 'Overlord' },
  { level:  42, xpRequired:   55188, title: 'Sovereign' },
  { level:  43, xpRequired:   58615, title: 'Emperor' },
  { level:  44, xpRequired:   62166, title: 'Patriarch' },
  { level:  45, xpRequired:   65844, title: 'Archon' },
  { level:  46, xpRequired:   69649, title: 'Paragon' },
  { level:  47, xpRequired:   73583, title: 'Pinnacle' },
  { level:  48, xpRequired:   77647, title: 'Apex' },
  { level:  49, xpRequired:   81844, title: 'Zenith' },
  { level:  50, xpRequired:   86173, title: 'Summit' },
  { level:  51, xpRequired:   90637, title: 'Ascendant' },
  { level:  52, xpRequired:   95237, title: 'Transcendent' },
  { level:  53, xpRequired:   99975, title: 'Celestial' },
  { level:  54, xpRequired:  104851, title: 'Divine' },
  { level:  55, xpRequired:  109867, title: 'Ethereal' },
  { level:  56, xpRequired:  115024, title: 'Astral' },
  { level:  57, xpRequired:  120324, title: 'Cosmic' },
  { level:  58, xpRequired:  125768, title: 'Infinite' },
  { level:  59, xpRequired:  131357, title: 'Eternal' },
  { level:  60, xpRequired:  137092, title: 'Immortal' },
  { level:  61, xpRequired:  142975, title: 'Oracle' },
  { level:  62, xpRequired:  149007, title: 'Prophet' },
  { level:  63, xpRequired:  155189, title: 'Visionary' },
  { level:  64, xpRequired:  161523, title: 'Seraph' },
  { level:  65, xpRequired:  168009, title: 'Paladin' },
  { level:  66, xpRequired:  174649, title: 'Crusader' },
  { level:  67, xpRequired:  181444, title: 'Templar' },
  { level:  68, xpRequired:  188395, title: 'Inquisitor' },
  { level:  69, xpRequired:  195503, title: 'Warlock' },
  { level:  70, xpRequired:  202770, title: 'Sorcerer' },
  { level:  71, xpRequired:  210197, title: 'Archmage' },
  { level:  72, xpRequired:  217785, title: 'Lich' },
  { level:  73, xpRequired:  225535, title: 'Demigod' },
  { level:  74, xpRequired:  233447, title: 'Avatar' },
  { level:  75, xpRequired:  241525, title: 'Harbinger' },
  { level:  76, xpRequired:  249767, title: 'Specter' },
  { level:  77, xpRequired:  258176, title: 'Phantom' },
  { level:  78, xpRequired:  266753, title: 'Wraith' },
  { level:  79, xpRequired:  275498, title: 'Revenant' },
  { level:  80, xpRequired:  284413, title: 'Nemesis' },
  { level:  81, xpRequired:  293499, title: 'Reaper' },
  { level:  82, xpRequired:  302757, title: 'Death' },
  { level:  83, xpRequired:  312188, title: 'Oblivion' },
  { level:  84, xpRequired:  321793, title: 'Chaos' },
  { level:  85, xpRequired:  331574, title: 'Void' },
  { level:  86, xpRequired:  341530, title: 'Abyss' },
  { level:  87, xpRequired:  351664, title: 'Singularity' },
  { level:  88, xpRequired:  361976, title: 'Nexus' },
  { level:  89, xpRequired:  372468, title: 'Anomaly' },
  { level:  90, xpRequired:  383140, title: 'Paradox' },
  { level:  91, xpRequired:  393993, title: 'Cipher' },
  { level:  92, xpRequired:  405028, title: 'Enigma' },
  { level:  93, xpRequired:  416247, title: 'Eldritch' },
  { level:  94, xpRequired:  427651, title: 'Unfathomable' },
  { level:  95, xpRequired:  439240, title: 'Omen' },
  { level:  96, xpRequired:  451015, title: 'Harbinger of Ruin' },
  { level:  97, xpRequired:  462978, title: 'Aeon' },
  { level:  98, xpRequired:  475129, title: 'Omega' },
  { level:  99, xpRequired:  487469, title: 'The Chosen' },
  { level: 100, xpRequired:  500000, title: 'The Absolute' },
];

// Colour accent per level bracket
function getLevelColor(level) {
    if (level >= 90) return '#E91E63';
    if (level >= 70) return '#9C27B0';
    if (level >= 50) return '#FF5722';
    if (level >= 30) return '#FF9800';
    if (level >= 10) return '#FFC107';
    return '#4CAF50';
}

// ============================================================
// CORE XP CALCULATION
// ============================================================
export function calculateXP(drinks) {
    if (!drinks || drinks.length === 0) return 0;

    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
    const MOMENTUM_STEP   = 0.10;

    const sorted = [...drinks]
        .map(d => ({
            ...d,
            _time: (d.timestamp?.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime()
        }))
        .sort((a, b) => a._time - b._time);

    let totalXP       = 0;
    let momentumMult  = 1.0;
    let lastDrinkTime = null;

    for (const drink of sorted) {
        const volume = Number(drink.volume) || 0;
        let   abv    = Number(drink.abv)    || 0;
        if (abv > 0 && abv <= 1.0) abv *= 100;

        if (volume === 0 || abv === 0) continue;

        let xp = (volume * abv) / 10;
        if (drink.food === false) xp *= 1.5;

        if (lastDrinkTime !== null && (drink._time - lastDrinkTime) <= TWELVE_HOURS_MS) {
            momentumMult += MOMENTUM_STEP;
        } else {
            momentumMult = 1.0;
        }
        xp *= momentumMult;

        totalXP      += xp;
        lastDrinkTime = drink._time;
    }

    return Math.round(totalXP);
}

// ============================================================
// LEVEL INFO
// ============================================================
export function getLevelInfo(xp) {
    let currentTier = LEVEL_TABLE[0];
    let nextTier    = LEVEL_TABLE[1] || null;

    for (let i = LEVEL_TABLE.length - 1; i >= 0; i--) {
        if (xp >= LEVEL_TABLE[i].xpRequired) {
            currentTier = LEVEL_TABLE[i];
            nextTier    = LEVEL_TABLE[i + 1] || null;
            break;
        }
    }

    const xpIntoLevel    = xp - currentTier.xpRequired;
    const xpForNextLevel = nextTier ? (nextTier.xpRequired - currentTier.xpRequired) : null;
    const progress       = xpForNextLevel
        ? Math.min(100, (xpIntoLevel / xpForNextLevel) * 100)
        : 100;

    return {
        level:        currentTier.level,
        title:        currentTier.title,
        totalXP:      xp,
        xpIntoLevel,
        xpForNextLevel,
        progress,
        isMaxLevel:   !nextTier,
        nextTitle:    nextTier?.title || null,
        color:        getLevelColor(currentTier.level),
    };
}

// ============================================================
// SIDE-MENU XP CARD  — renders into #xpProgressContainer
// Placed at the TOP of the side menu (above filters)
// ============================================================
export function renderXPBar(xp) {
    const container = document.getElementById('xpProgressContainer');
    if (!container) return;

    const info = getLevelInfo(xp);

    if (!document.getElementById('xp-bar-styles')) {
        const s = document.createElement('style');
        s.id = 'xp-bar-styles';
        s.innerHTML = `
            @keyframes xpShimmer {
                0%   { background-position: -200% center; }
                100% { background-position:  200% center; }
            }
            #xpCardInner {
                padding: 14px 16px 12px;
                cursor: pointer;
                transition: background 0.2s;
                position: relative;
                overflow: hidden;
                border-bottom: 1px solid var(--border-color);
            }
            #xpCardInner:hover { background: rgba(255,255,255,0.03); }
            #xpCardInner::before {
                content: '';
                position: absolute;
                top: 0; left: 0; right: 0; height: 2px;
                background: linear-gradient(90deg, transparent, var(--xp-color, #FF9800), transparent);
                background-size: 200% auto;
                animation: xpShimmer 3s linear infinite;
            }
        `;
        document.head.appendChild(s);
    }

    container.innerHTML = `
        <div id="xpCardInner"
             style="--xp-color: ${info.color}; background: linear-gradient(160deg, ${info.color}12, transparent 60%);"
             onclick="window.openRankModal && window.openRankModal()">

            <div style="display:flex; align-items:center; gap:10px; margin-bottom:9px;">
                <!-- Level badge -->
                <div style="flex-shrink:0; width:36px; height:36px; border-radius:10px;
                            background:linear-gradient(135deg, ${info.color}, ${info.color}99);
                            display:flex; align-items:center; justify-content:center;
                            font-size:15px; font-weight:900; color:#000;
                            box-shadow: 0 3px 8px ${info.color}44;">
                    ${info.level}
                </div>
                <!-- Title + XP -->
                <div style="flex:1; min-width:0;">
                    <div style="font-size:13px; font-weight:bold; color:${info.color};
                                white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${info.title}
                    </div>
                    <div style="font-size:10px; color:var(--text-secondary); margin-top:1px;">
                        ${info.totalXP.toLocaleString()} XP total
                    </div>
                </div>
                <span class="material-symbols-rounded"
                      style="font-size:16px; color:var(--text-secondary); opacity:0.4; flex-shrink:0;">
                    chevron_right
                </span>
            </div>

            <!-- Progress bar -->
            <div style="height:5px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden;">
                <div id="xpBarFill"
                     style="height:100%; width:0%;
                            background:linear-gradient(90deg, ${info.color}, ${info.color}88);
                            border-radius:3px; transition:width 0.9s cubic-bezier(.4,0,.2,1);"></div>
            </div>

            <!-- Sub-label -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
                <span style="font-size:9px; color:var(--text-secondary);">
                    ${info.isMaxLevel
                        ? '🏆 MAX LEVEL'
                        : `${info.xpIntoLevel.toLocaleString()} / ${info.xpForNextLevel.toLocaleString()} XP`}
                </span>
                ${!info.isMaxLevel
                    ? `<span style="font-size:9px; color:var(--text-secondary);">→ ${info.nextTitle}</span>`
                    : ''}
            </div>
        </div>
    `;

    requestAnimationFrame(() => requestAnimationFrame(() => {
        const fill = document.getElementById('xpBarFill');
        if (fill) fill.style.width = info.progress + '%';
    }));
}

// ============================================================
// RANK & PROGRESS MODAL
// ============================================================
export function initRankModal(xp) {
    window.openRankModal = () => {
        let modal = document.getElementById('rankModal');
        if (!modal) {
            modal           = document.createElement('div');
            modal.id        = 'rankModal';
            modal.className = 'modal-overlay';
            document.querySelector('.app-container').appendChild(modal);
        }

        const info = getLevelInfo(xp);

        // Show only key milestones + current level + next level
        const tableRows = LEVEL_TABLE.map(tier => {
            const reached   = xp >= tier.xpRequired;
            const isCurrent = tier.level === info.level;
            const isNext    = tier.level === info.level + 1;
            const show      = isCurrent || isNext || tier.level === 1 ||
                              tier.level === 100 || tier.level % 10 === 0;
            if (!show) return '';

            const c = getLevelColor(tier.level);
            const xpDisplay = tier.xpRequired >= 1000
                ? (tier.xpRequired / 1000).toFixed(1) + 'k'
                : tier.xpRequired.toString();

            return `
                <tr style="opacity:${reached ? '1' : '0.28'};
                           background:${isCurrent ? c + '14' : 'transparent'};">
                    <td style="padding:7px 6px; font-weight:bold; color:${isCurrent ? c : 'var(--text-secondary)'};
                               font-size:12px; white-space:nowrap;">
                        ${isCurrent ? '▶ ' : ''}${tier.level}
                    </td>
                    <td style="padding:7px 6px; font-size:12px;
                               color:${isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)'};
                               font-weight:${isCurrent ? 'bold' : 'normal'};">
                        ${tier.title}
                    </td>
                    <td style="padding:7px 6px; text-align:right; font-family:monospace;
                               font-size:11px; color:var(--text-secondary);">
                        ${xpDisplay}
                    </td>
                </tr>
            `;
        }).join('');

        modal.innerHTML = `
            <div class="modal-content" style="max-width:380px;">
                <div class="modal-header">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span class="material-symbols-rounded"
                              style="color:${info.color}; font-size:28px;">leaderboard</span>
                        <span class="modal-title" style="margin:0; color:${info.color};">
                            Rank &amp; Progress
                        </span>
                    </div>
                    <button class="modal-close"
                            onclick="document.getElementById('rankModal').style.display='none'">
                        <span class="material-symbols-rounded">close</span>
                    </button>
                </div>

                <!-- Hero level display -->
                <div style="text-align:center; padding:20px 0 16px;
                            border-bottom:1px solid var(--border-color);">
                    <div style="display:inline-flex; align-items:center; justify-content:center;
                                width:80px; height:80px; border-radius:24px; margin-bottom:10px;
                                background:linear-gradient(135deg, ${info.color}33, ${info.color}11);
                                border:2px solid ${info.color}66;
                                box-shadow:0 0 28px ${info.color}33;">
                        <span style="font-size:40px; font-weight:900; color:${info.color};
                                     font-family:'Roboto',sans-serif;">${info.level}</span>
                    </div>
                    <div style="font-size:20px; font-weight:bold; color:var(--text-primary);">
                        ${info.title}
                    </div>
                    <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
                        ${info.totalXP.toLocaleString()} Total XP
                    </div>
                </div>

                <!-- Progress bar to next level -->
                ${!info.isMaxLevel ? `
                <div style="padding:14px 4px 0;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:6px;
                                font-size:10px; color:var(--text-secondary);">
                        <span>${info.xpIntoLevel.toLocaleString()} XP earned</span>
                        <span>${info.xpForNextLevel.toLocaleString()} XP → <b style="color:var(--text-primary);">${info.nextTitle}</b></span>
                    </div>
                    <div style="height:8px; background:rgba(255,255,255,0.07);
                                border-radius:4px; overflow:hidden;">
                        <div style="height:100%; width:${info.progress}%;
                                    background:linear-gradient(90deg, ${info.color}, ${info.color}88);
                                    border-radius:4px;"></div>
                    </div>
                </div>` : `
                <div style="text-align:center; padding:14px 0 0;
                            color:${info.color}; font-weight:bold; font-size:14px;">
                    🏆 MAX LEVEL REACHED
                </div>`}

                <!-- Key milestones table -->
                <div style="margin-top:16px;">
                    <div style="font-size:10px; text-transform:uppercase; letter-spacing:1px;
                                color:var(--text-secondary); margin-bottom:6px;">
                        Key Milestones
                    </div>
                    <table style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr style="border-bottom:1px solid var(--border-color);">
                                <th style="text-align:left; padding:4px 6px; font-weight:normal;
                                           font-size:10px; color:var(--text-secondary);">Lvl</th>
                                <th style="text-align:left; padding:4px 6px; font-weight:normal;
                                           font-size:10px; color:var(--text-secondary);">Title</th>
                                <th style="text-align:right; padding:4px 6px; font-weight:normal;
                                           font-size:10px; color:var(--text-secondary);">XP</th>
                            </tr>
                        </thead>
                        <tbody>${tableRows}</tbody>
                    </table>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    };
}

// ============================================================
// MAIN ENTRY — call this every time drinks update
// ============================================================
let _lastKnownLevel = null;

export function checkAndUpdateLevel(drinks, profile) {
    const xp   = calculateXP(drinks);
    const info = getLevelInfo(xp);

    renderXPBar(xp);
    initRankModal(xp);

    if (_lastKnownLevel !== null && info.level > _lastKnownLevel) {
        _triggerLevelUpCelebration(info);
    }
    _lastKnownLevel = info.level;

    return info;
}

// ============================================================
// CONFETTI CELEBRATION
// ============================================================
function _injectConfettiStyles() {
    if (document.getElementById('confetti-styles')) return;
    const s = document.createElement('style');
    s.id = 'confetti-styles';
    s.innerHTML = `
        @keyframes confettiFall {
            0%   { transform:translateY(-20px) rotate(0deg);   opacity:1; }
            100% { transform:translateY(110vh)  rotate(720deg); opacity:0; }
        }
        @keyframes lvlUpIn {
            0%   { opacity:0; transform:translate(-50%,-50%) scale(0.6); }
            65%  { opacity:1; transform:translate(-50%,-50%) scale(1.06); }
            100% { opacity:1; transform:translate(-50%,-50%) scale(1); }
        }
        @keyframes lvlUpOut {
            0%   { opacity:1; transform:translate(-50%,-50%) scale(1); }
            100% { opacity:0; transform:translate(-50%,-50%) scale(0.85); }
        }
        .cheers-confetti {
            position:fixed; top:-20px; pointer-events:none;
            z-index:99998; border-radius:2px;
            animation:confettiFall linear forwards;
        }
    `;
    document.head.appendChild(s);
}

function _triggerLevelUpCelebration(info) {
    _injectConfettiStyles();

    const overlay = document.createElement('div');
    overlay.id    = 'levelUpOverlay';
    overlay.style.cssText = `
        position:fixed; top:50%; left:50%;
        transform:translate(-50%,-50%);
        z-index:99999; pointer-events:none;
        animation:lvlUpIn 0.5s cubic-bezier(.34,1.56,.64,1) forwards;
        text-align:center;
        background:linear-gradient(145deg, #252525, #1a1a1a);
        border:2px solid ${info.color};
        border-radius:24px; padding:28px 44px;
        box-shadow:0 0 50px ${info.color}55, 0 20px 40px rgba(0,0,0,0.6);
        min-width:220px;
    `;
    overlay.innerHTML = `
        <div style="font-size:40px; margin-bottom:6px;">🎉</div>
        <div style="font-size:11px; font-weight:bold; color:var(--text-secondary);
                    text-transform:uppercase; letter-spacing:3px; margin-bottom:4px;">Level Up!</div>
        <div style="font-size:60px; font-weight:900; color:${info.color};
                    line-height:1; font-family:'Roboto',sans-serif;">${info.level}</div>
        <div style="font-size:16px; font-weight:bold; color:var(--text-primary); margin-top:6px;">
            ${info.title}
        </div>
        <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">
            ${info.totalXP.toLocaleString()} XP
        </div>
    `;
    document.body.appendChild(overlay);

    const COLORS = ['#FF9800','#FF5722','#FFC107','#E91E63','#9C27B0','#00BCD4','#4CAF50','#FFEB3B', info.color];
    for (let i = 0; i < 90; i++) {
        const p     = document.createElement('div');
        p.className = 'cheers-confetti';
        const isCircle = Math.random() > 0.5;
        const size     = 7 + Math.random() * 9;
        p.style.cssText += `
            left:${Math.random() * 100}vw;
            width:${size}px; height:${isCircle ? size : size * 1.5}px;
            background:${COLORS[Math.floor(Math.random() * COLORS.length)]};
            border-radius:${isCircle ? '50%' : '2px'};
            animation-duration:${2.2 + Math.random() * 2.2}s;
            animation-delay:${Math.random() * 1.6}s;
        `;
        document.body.appendChild(p);
    }

    setTimeout(() => {
        const el = document.getElementById('levelUpOverlay');
        if (el) {
            el.style.animation = 'lvlUpOut 0.45s ease forwards';
            setTimeout(() => el.remove(), 460);
        }
        document.querySelectorAll('.cheers-confetti').forEach(p => p.remove());
    }, 4000);
}