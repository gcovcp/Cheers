// public/js/ui/levels.js
// NO ?v= tags on imports. No external dependencies.
import { BADGES_CONFIG } from './badges.js';
import { getNormalizedABV, toDateObj } from '../utils/alcohol.js';

// --- LOCAL STATE ---
let localProfile = {};

export function initLevels(profile) {
    localProfile = profile || {};
}

// ============================================================
// LEVEL TABLE  —  200 levels, Custom Scaled Curve
// L1 = 0 XP  |  L10 = 1,000 XP | L100 ≈ 210k | L200 = 1,000,000 XP
// ============================================================
export const LEVEL_TABLE = [
  { level:   1, xpRequired:       0, title: 'Initiate' },
  { level:   2, xpRequired:       7, title: 'Apprentice' },
  { level:   3, xpRequired:      35, title: 'Casual' },
  { level:   4, xpRequired:      86, title: 'Regular' },
  { level:   5, xpRequired:     164, title: 'Enthusiast' },
  { level:   6, xpRequired:     269, title: 'Aficionado' },
  { level:   7, xpRequired:     405, title: 'Connoisseur' },
  { level:   8, xpRequired:     571, title: 'Devotee' },
  { level:   9, xpRequired:     769, title: 'Adept' },
  { level:  10, xpRequired:    1000, title: 'Veteran' },
  { level:  11, xpRequired:    1265, title: 'Seasoned' },
  { level:  12, xpRequired:    1565, title: 'Experienced' },
  { level:  13, xpRequired:    1900, title: 'Practiced' },
  { level:  14, xpRequired:    2272, title: 'Skilled' },
  { level:  15, xpRequired:    2680, title: 'Proficient' },
  { level:  16, xpRequired:    3126, title: 'Artisan' },
  { level:  17, xpRequired:    3610, title: 'Craftsman' },
  { level:  18, xpRequired:    4133, title: 'Expert' },
  { level:  19, xpRequired:    4695, title: 'Authority' },
  { level:  20, xpRequired:    5297, title: 'Specialist' },
  { level:  21, xpRequired:    5939, title: 'Savant' },
  { level:  22, xpRequired:    6622, title: 'Sage' },
  { level:  23, xpRequired:    7346, title: 'Scholar' },
  { level:  24, xpRequired:    8112, title: 'Virtuoso' },
  { level:  25, xpRequired:    8921, title: 'Maven' },
  { level:  26, xpRequired:    9771, title: 'Luminary' },
  { level:  27, xpRequired:   10665, title: 'Maestro' },
  { level:  28, xpRequired:   11602, title: 'Master' },
  { level:  29, xpRequired:   12582, title: 'Grand Master' },
  { level:  30, xpRequired:   13607, title: 'Champion' },
  { level:  31, xpRequired:   14676, title: 'Elite' },
  { level:  32, xpRequired:   15790, title: 'Legend' },
  { level:  33, xpRequired:   16949, title: 'Myth' },
  { level:  34, xpRequired:   18154, title: 'Icon' },
  { level:  35, xpRequired:   19404, title: 'Titan' },
  { level:  36, xpRequired:   20700, title: 'Colossus' },
  { level:  37, xpRequired:   22043, title: 'Behemoth' },
  { level:  38, xpRequired:   23433, title: 'Leviathan' },
  { level:  39, xpRequired:   24869, title: 'Juggernaut' },
  { level:  40, xpRequired:   26353, title: 'Warlord' },
  { level:  41, xpRequired:   27885, title: 'Overlord' },
  { level:  42, xpRequired:   29464, title: 'Sovereign' },
  { level:  43, xpRequired:   31091, title: 'Emperor' },
  { level:  44, xpRequired:   32767, title: 'Patriarch' },
  { level:  45, xpRequired:   34492, title: 'Archon' },
  { level:  46, xpRequired:   36265, title: 'Paragon' },
  { level:  47, xpRequired:   38088, title: 'Pinnacle' },
  { level:  48, xpRequired:   39960, title: 'Apex' },
  { level:  49, xpRequired:   41882, title: 'Zenith' },
  { level:  50, xpRequired:   43854, title: 'Summit' },
  { level:  51, xpRequired:   45876, title: 'Ascendant' },
  { level:  52, xpRequired:   47948, title: 'Transcendent' },
  { level:  53, xpRequired:   50071, title: 'Celestial' },
  { level:  54, xpRequired:   52245, title: 'Divine' },
  { level:  55, xpRequired:   54470, title: 'Ethereal' },
  { level:  56, xpRequired:   56746, title: 'Astral' },
  { level:  57, xpRequired:   59074, title: 'Cosmic' },
  { level:  58, xpRequired:   61453, title: 'Infinite' },
  { level:  59, xpRequired:   63885, title: 'Eternal' },
  { level:  60, xpRequired:   66368, title: 'Immortal' },
  { level:  61, xpRequired:   68904, title: 'Oracle' },
  { level:  62, xpRequired:   71493, title: 'Prophet' },
  { level:  63, xpRequired:   74134, title: 'Visionary' },
  { level:  64, xpRequired:   76829, title: 'Seraph' },
  { level:  65, xpRequired:   79576, title: 'Paladin' },
  { level:  66, xpRequired:   82377, title: 'Crusader' },
  { level:  67, xpRequired:   85231, title: 'Templar' },
  { level:  68, xpRequired:   88139, title: 'Inquisitor' },
  { level:  69, xpRequired:   91102, title: 'Warlock' },
  { level:  70, xpRequired:   94118, title: 'Sorcerer' },
  { level:  71, xpRequired:   97188, title: 'Archmage' },
  { level:  72, xpRequired:  100313, title: 'Lich' },
  { level:  73, xpRequired:  103493, title: 'Demigod' },
  { level:  74, xpRequired:  106727, title: 'Avatar' },
  { level:  75, xpRequired:  110017, title: 'Harbinger' },
  { level:  76, xpRequired:  113362, title: 'Specter' },
  { level:  77, xpRequired:  116762, title: 'Phantom' },
  { level:  78, xpRequired:  120217, title: 'Wraith' },
  { level:  79, xpRequired:  123728, title: 'Revenant' },
  { level:  80, xpRequired:  127295, title: 'Nemesis' },
  { level:  81, xpRequired:  130919, title: 'Reaper' },
  { level:  82, xpRequired:  134598, title: 'Death' },
  { level:  83, xpRequired:  138334, title: 'Oblivion' },
  { level:  84, xpRequired:  142126, title: 'Chaos' },
  { level:  85, xpRequired:  145975, title: 'Void' },
  { level:  86, xpRequired:  149880, title: 'Abyss' },
  { level:  87, xpRequired:  153843, title: 'Singularity' },
  { level:  88, xpRequired:  157863, title: 'Nexus' },
  { level:  89, xpRequired:  161940, title: 'Anomaly' },
  { level:  90, xpRequired:  166074, title: 'Paradox' },
  { level:  91, xpRequired:  170267, title: 'Cipher' },
  { level:  92, xpRequired:  174516, title: 'Enigma' },
  { level:  93, xpRequired:  178824, title: 'Eldritch' },
  { level:  94, xpRequired:  183190, title: 'Unfathomable' },
  { level:  95, xpRequired:  187614, title: 'Omen' },
  { level:  96, xpRequired:  192096, title: 'Harbinger of Ruin' },
  { level:  97, xpRequired:  196637, title: 'Aeon' },
  { level:  98, xpRequired:  201236, title: 'Omega' },
  { level:  99, xpRequired:  205894, title: 'The Chosen' },
  { level: 100, xpRequired:  210611, title: 'The Absolute' },
  { level: 101, xpRequired:  215387, title: 'Transcendental' },
  { level: 102, xpRequired:  220223, title: 'Primeval' },
  { level: 103, xpRequired:  225117, title: 'Monolithic' },
  { level: 104, xpRequired:  230071, title: 'Omnipresent' },
  { level: 105, xpRequired:  235084, title: 'Sovereign Entity' },
  { level: 106, xpRequired:  240158, title: 'Astral Lord' },
  { level: 107, xpRequired:  245291, title: 'Cosmic Architect' },
  { level: 108, xpRequired:  250484, title: 'Starforger' },
  { level: 109, xpRequired:  255737, title: 'Galactic Warden' },
  { level: 110, xpRequired:  261050, title: 'Void Walker' },
  { level: 111, xpRequired:  266424, title: 'Abyssal King' },
  { level: 112, xpRequired:  271858, title: 'Singularity Node' },
  { level: 113, xpRequired:  277352, title: 'Event Horizon' },
  { level: 114, xpRequired:  282908, title: 'Time Weaver' },
  { level: 115, xpRequired:  288524, title: 'Chronos' },
  { level: 116, xpRequired:  294201, title: 'Aether Entity' },
  { level: 117, xpRequired:  299940, title: 'Celestial Being' },
  { level: 118, xpRequired:  305740, title: 'Stellar Emperor' },
  { level: 119, xpRequired:  311601, title: 'Nebula Lord' },
  { level: 120, xpRequired:  317523, title: 'Supernova' },
  { level: 121, xpRequired:  323507, title: 'Quasar' },
  { level: 122, xpRequired:  329553, title: 'Pulsar' },
  { level: 123, xpRequired:  335660, title: 'Black Hole' },
  { level: 124, xpRequired:  341830, title: 'Universal Constant' },
  { level: 125, xpRequired:  348062, title: 'Multiverse Wanderer' },
  { level: 126, xpRequired:  354355, title: 'Reality Shaper' },
  { level: 127, xpRequired:  360711, title: 'Dimensional Lord' },
  { level: 128, xpRequired:  367130, title: 'Quantum Master' },
  { level: 129, xpRequired:  373611, title: 'The Unbound' },
  { level: 130, xpRequired:  380154, title: 'The Limitless' },
  { level: 131, xpRequired:  386761, title: 'The Infinite' },
  { level: 132, xpRequired:  393430, title: 'The Eternal One' },
  { level: 133, xpRequired:  400162, title: 'The Alpha' },
  { level: 134, xpRequired:  406958, title: 'The Omega' },
  { level: 135, xpRequired:  413816, title: 'The Genesis' },
  { level: 136, xpRequired:  420738, title: 'The Zenith Point' },
  { level: 137, xpRequired:  427723, title: 'The Apex Predator' },
  { level: 138, xpRequired:  434772, title: 'The Brewer King' },
  { level: 139, xpRequired:  441884, title: 'The Tapmaster' },
  { level: 140, xpRequired:  449060, title: 'The Sommelier Supreme' },
  { level: 141, xpRequired:  456300, title: 'The Spirit Guide' },
  { level: 142, xpRequired:  463604, title: 'The Alchemist Prime' },
  { level: 143, xpRequired:  470972, title: 'The Liquid Deity' },
  { level: 144, xpRequired:  478404, title: 'The Nectar God' },
  { level: 145, xpRequired:  485900, title: 'The Intoxicator' },
  { level: 146, xpRequired:  493461, title: 'The Fermenter' },
  { level: 147, xpRequired:  501086, title: 'The Distiller' },
  { level: 148, xpRequired:  508776, title: 'The Proof Master' },
  { level: 149, xpRequired:  516531, title: 'The Demiurge' },
  { level: 150, xpRequired:  524350, title: 'The Barrel Lord' },
  { level: 151, xpRequired:  532234, title: 'The Vintage Keeper' },
  { level: 152, xpRequired:  540183, title: 'The Aged One' },
  { level: 153, xpRequired:  548197, title: 'The Ageless' },
  { level: 154, xpRequired:  556276, title: 'The Timeless' },
  { level: 155, xpRequired:  564421, title: 'The Unfading' },
  { level: 156, xpRequired:  572631, title: 'The Everlasting' },
  { level: 157, xpRequired:  580906, title: 'The Perpetual' },
  { level: 158, xpRequired:  589247, title: 'The Undying' },
  { level: 159, xpRequired:  597654, title: 'The Immortal King' },
  { level: 160, xpRequired:  606126, title: 'The Deathless' },
  { level: 161, xpRequired:  614665, title: 'The Ascended' },
  { level: 162, xpRequired:  623269, title: 'The Exalted' },
  { level: 163, xpRequired:  631939, title: 'The Glorified' },
  { level: 164, xpRequired:  640676, title: 'The Vindicated' },
  { level: 165, xpRequired:  649478, title: 'The Sanctified' },
  { level: 166, xpRequired:  658347, title: 'The Hallowed' },
  { level: 167, xpRequired:  667283, title: 'The Sacred' },
  { level: 168, xpRequired:  676284, title: 'The Divine Entity' },
  { level: 169, xpRequired:  685353, title: 'The Heavenly' },
  { level: 170, xpRequired:  694488, title: 'The Empyrean' },
  { level: 171, xpRequired:  703690, title: 'The Supernal' },
  { level: 172, xpRequired:  712959, title: 'The Sublime' },
  { level: 173, xpRequired:  722295, title: 'The Majestic' },
  { level: 174, xpRequired:  731698, title: 'The Radiant' },
  { level: 175, xpRequired:  741168, title: 'The Luminous' },
  { level: 176, xpRequired:  750705, title: 'The Brilliant' },
  { level: 177, xpRequired:  760310, title: 'The Effulgent' },
  { level: 178, xpRequired:  769982, title: 'The Resplendent' },
  { level: 179, xpRequired:  779722, title: 'The Incandescent' },
  { level: 180, xpRequired:  789529, title: 'The Shining One' },
  { level: 181, xpRequired:  799404, title: 'The Blazing' },
  { level: 182, xpRequired:  809346, title: 'The Dazzling' },
  { level: 183, xpRequired:  819357, title: 'The Coruscating' },
  { level: 184, xpRequired:  829435, title: 'The Flaming' },
  { level: 185, xpRequired:  839582, title: 'The Burning' },
  { level: 186, xpRequired:  849796, title: 'The Fiery' },
  { level: 187, xpRequired:  860079, title: 'The Scorching' },
  { level: 188, xpRequired:  870430, title: 'The Blistering' },
  { level: 189, xpRequired:  880850, title: 'The Searing' },
  { level: 190, xpRequired:  891337, title: 'The Molten' },
  { level: 191, xpRequired:  901894, title: 'The Igneous' },
  { level: 192, xpRequired:  912519, title: 'The Volcanic' },
  { level: 193, xpRequired:  923213, title: 'The Magmatic' },
  { level: 194, xpRequired:  933975, title: 'The Obsidian' },
  { level: 195, xpRequired:  944807, title: 'The Onyx' },
  { level: 196, xpRequired:  955707, title: 'The Jet' },
  { level: 197, xpRequired:  966677, title: 'The Midnight' },
  { level: 198, xpRequired:  977715, title: 'The Tenebrous' },
  { level: 199, xpRequired:  988823, title: 'The Alcohol God' },
  { level: 200, xpRequired: 1000000, title: 'The True Absolute' },
];

function getLevelColor(level) {
    if (level >= 150) return '#00BCD4'; // Neon Blue/Cyan for true Gods
    if (level >= 90) return '#E91E63';
    if (level >= 70) return '#9C27B0';
    if (level >= 50) return '#FF5722';
    if (level >= 30) return '#FF9800';
    if (level >= 10) return '#FFC107';
    return '#4CAF50';
}

// ============================================================
// BADGE XP BONUS
// ============================================================
const BADGE_XP = {
    common:    250,
    rare:      750,
    epic:      2500,
    legendary: 10000,
    mythic:    25000,
};

export function calculateBadgeXP(unlockedBadgeIds, badgesConfig) {
    if (!unlockedBadgeIds || !badgesConfig) return 0;
    return unlockedBadgeIds.reduce((total, id) => {
        const badge = badgesConfig.find(b => b.id === id);
        if (!badge) return total;
        return total + (BADGE_XP[badge.rarity] || 0);
    }, 0);
}

// ============================================================
// CORE XP CALCULATION
// ============================================================
export function calculateXP(drinks, profile = null) {
    const activeProfile = profile || localProfile;
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
    const MOMENTUM_STEP   = 0.10;

    let drinkXP = 0;

    if (drinks && drinks.length > 0) {
        const sorted = [...drinks]
            .map(d => ({
                ...d,
                _time: toDateObj(d.timestamp).getTime()
            }))
            .sort((a, b) => a._time - b._time);

        let momentumMult  = 1.0;
        let lastDrinkTime = null;

        for (const drink of sorted) {
            const volume = Number(drink.volume) || 0;
            const abv    = getNormalizedABV(drink.abv, drink);

            if (volume === 0 || abv === 0) continue;

            let xp = (volume * abv) / 10;
            if (drink.food === false) xp *= 1.5;

            if (lastDrinkTime !== null && (drink._time - lastDrinkTime) <= TWELVE_HOURS_MS) {
                momentumMult += MOMENTUM_STEP;
            } else {
                momentumMult = 1.0;
            }
            xp *= momentumMult;

            drinkXP      += xp;
            lastDrinkTime = drink._time;
        }
    }

    let badgeXP = 0;
    const unlockedBadges = activeProfile.unlockedBadges || [];
    
    if (unlockedBadges.length > 0) {
        unlockedBadges.forEach(badgeId => {
            const badgeConfig = BADGES_CONFIG.find(b => b.id === badgeId);
            if (badgeConfig && BADGE_XP[badgeConfig.rarity]) {
                badgeXP += BADGE_XP[badgeConfig.rarity];
            }
        });
    }

    const totalXP = Math.round(drinkXP + badgeXP);
    
    return {
        totalXP: totalXP,
        drinkXP: Math.round(drinkXP),
        badgeXP: Math.round(badgeXP)
    };
}

// ============================================================
// LEVEL INFO
// ============================================================
export function getLevelInfo(xpObj) {
    const totalXP = (typeof xpObj === 'object' && xpObj !== null) ? xpObj.totalXP : xpObj;

    let currentTier = LEVEL_TABLE[0];
    let nextTier    = LEVEL_TABLE[1] || null;

    for (let i = LEVEL_TABLE.length - 1; i >= 0; i--) {
        if (totalXP >= LEVEL_TABLE[i].xpRequired) {
            currentTier = LEVEL_TABLE[i];
            nextTier    = LEVEL_TABLE[i + 1] || null;
            break;
        }
    }

    const xpIntoLevel    = totalXP - currentTier.xpRequired;
    const xpForNextLevel = nextTier ? (nextTier.xpRequired - currentTier.xpRequired) : null;
    const progress       = xpForNextLevel
        ? Math.min(100, (xpIntoLevel / xpForNextLevel) * 100)
        : 100;

    return {
        level:        currentTier.level,
        title:        currentTier.title,
        totalXP:      totalXP,
        xpIntoLevel,
        xpForNextLevel,
        progress,
        isMaxLevel:   !nextTier,
        nextTitle:    nextTier?.title || null,
        color:        getLevelColor(currentTier.level),
    };
}

// ============================================================
// SIDE-MENU XP CARD 
// ============================================================
export function renderXPBar(xpObj) {
    const container = document.getElementById('xpProgressContainer');
    if (!container) return;

    const info = getLevelInfo(xpObj);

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
                <div style="flex-shrink:0; width:36px; height:36px; border-radius:10px;
                            background:linear-gradient(135deg, ${info.color}, ${info.color}99);
                            display:flex; align-items:center; justify-content:center;
                            font-size:15px; font-weight:900; color:#000;
                            box-shadow: 0 3px 8px ${info.color}44;">
                    ${info.level}
                </div>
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

            <div style="height:5px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden;">
                <div id="xpBarFill"
                     style="height:100%; width:0%;
                            background:linear-gradient(90deg, ${info.color}, ${info.color}88);
                            border-radius:3px; transition:width 0.9s cubic-bezier(.4,0,.2,1);"></div>
            </div>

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
export function initRankModal(xpObj) {
    window.openRankModal = () => {
        let modal = document.getElementById('rankModal');
        if (!modal) {
            modal           = document.createElement('div');
            modal.id        = 'rankModal';
            modal.className = 'modal-overlay';
            document.querySelector('.app-container').appendChild(modal);
        }

        const info = getLevelInfo(xpObj);
        const drinkXP = xpObj.drinkXP || 0;
        const badgeXP = xpObj.badgeXP || 0;

        const tableRows = LEVEL_TABLE.map(tier => {
            const reached   = info.totalXP >= tier.xpRequired;
            const isCurrent = tier.level === info.level;
            const isNext    = tier.level === info.level + 1;
            const show      = isCurrent || isNext || tier.level === 1 ||
                              tier.level === 100 || tier.level === 200 || tier.level % 25 === 0;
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
                    ${(badgeXP > 0) ? `
                    <div style="display:flex; gap:10px; justify-content:center; margin-top:8px; flex-wrap:wrap;">
                        <div style="font-size:10px; background:rgba(255,255,255,0.06); border-radius:8px;
                                    padding:4px 10px; color:var(--text-secondary);">
                            ⚗️ Drinks: <b style="color:var(--text-primary);">${drinkXP.toLocaleString()}</b>
                        </div>
                        <div style="font-size:10px; background:rgba(255,255,255,0.06); border-radius:8px;
                                    padding:4px 10px; color:var(--text-secondary);">
                            🏅 Badges: <b style="color:${info.color};">${badgeXP.toLocaleString()}</b>
                        </div>
                    </div>` : ''}
                </div>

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
// MAIN ENTRY
// ============================================================
let _lastKnownLevel = null;

export function checkAndUpdateLevel(drinks, profile) {
    if (profile) localProfile = profile;
    const xpObj = calculateXP(drinks, profile);
    const info  = getLevelInfo(xpObj);

    renderXPBar(xpObj);
    initRankModal(xpObj);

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