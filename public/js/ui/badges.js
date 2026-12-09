// public/js/ui/badges.js
// RULE: NO ?v= tags — causes Firebase double-init black screen on F5
import { auth } from '../auth.js';
import { saveUserProfile } from '../db.js';
import { getAdjustedDate } from './shared.js';

// --- BADGE SYSTEM CONFIG ---
// Rarities: common(250 XP) | rare(750 XP) | epic(2500 XP) | legendary(10000 XP) | mythic(25000 XP)
export const BADGES_CONFIG = [

    // ── TIER 1: COMMON (+250 XP) ───────────────────────────────────────────────
    { id: 'first_blood',         icon: '🥉', name: 'First Blood',           desc: 'Log your first drink.',                                                                        rarity: 'common' },
    { id: 'hydration_station',   icon: '💧', name: 'Hydration Station',      desc: 'Log a drink with below 5% ABV.',                                                               rarity: 'common' },
    { id: 'the_feather',         icon: '🪶', name: 'The Feather',            desc: 'Log a drink under 100ml. Do this 10 times.',                                                   rarity: 'common' },
    { id: 'back_to_back',        icon: '🔁', name: 'The Back-to-Back',       desc: 'Log the exact same drink twice in a row on the same day.',                                     rarity: 'common' },
    { id: 'swiss_precision',     icon: '🎯', name: 'Swiss Precision',        desc: 'Log exactly 1000ml of beer in a single day.',                                                  rarity: 'common' },
    { id: 'on_fire',             icon: '🔥', name: 'On Fire',                desc: 'Log drinks 3 days in a row.',                                                                  rarity: 'common' },
    { id: 'juice_box',           icon: '🧃', name: 'The Juice Box',          desc: 'Log 5 drinks in a row all below 10% ABV.',                                                     rarity: 'common' },
    { id: 'santos_populares',    icon: '🌿', name: "Saint's Festival",       desc: 'Drink on the night of Santo António or São João.',                                             rarity: 'common' },
    { id: 'dungeon_break',       icon: '🏳️', name: 'Dungeon Break',          desc: 'Fail to defeat a boss before the 48-hour timer expires.',                                     rarity: 'common' },
    { id: 'false_start',         icon: '🛑', name: 'The False Start',        desc: 'Delete a drink within 60 seconds of logging it.',                                              rarity: 'common', hidden: true },
    { id: 'nice',                icon: '🤡', name: 'Nice.',                  desc: 'Log a drink with 6.9% ABV or 69ml.',                                                           rarity: 'common', hidden: true },
    { id: 'nightcap',            icon: '🛏️', name: 'The Nightcap',           desc: 'Log exactly 1 drink all day, between 10 PM and Midnight.',                                    rarity: 'common', hidden: true },
    { id: 'the_pacifist',        icon: '🕊️', name: 'The Pacifist',           desc: 'Be in a clan when a boss is defeated, but deal absolutely 0 damage yourself.',                rarity: 'common', hidden: true },

    // ── TIER 2: RARE (+750 XP) ─────────────────────────────────────────────────
    { id: 'night_owl',           icon: '🦉', name: 'Night Owl',              desc: 'Log a drink between 5 AM and 6 AM.',                                                           rarity: 'rare' },
    { id: 'early_bird',          icon: '☀️', name: 'Early Bird',             desc: 'Log a drink between 7 AM and 8 AM.',                                                           rarity: 'rare' },
    { id: 'lord_of_jug',         icon: '🏺', name: 'Lord of the Jug',        desc: 'Log a single drink of 1000ml or more.',                                                        rarity: 'rare' },
    { id: 'the_mixer',           icon: '🍹', name: 'The Mixer',              desc: 'Log a Beer, Wine, and Spirit on the exact same day.',                                          rarity: 'rare' },
    { id: 'weekender',           icon: '🗓️', name: 'The Weekender',          desc: 'Log a drink on Fri, Sat, and Sun of the same weekend.',                                        rarity: 'rare' },
    { id: 'new_years',           icon: '🥂', name: "New Year's Eve",         desc: "Log a drink exactly at Midnight on New Year's Eve.",                                           rarity: 'rare' },
    { id: 'padded_stomach',      icon: '🥖', name: 'Padded Stomach',         desc: 'Log 50 drinks with Food ON.',                                                                   rarity: 'rare' },
    { id: 'century',             icon: '💯', name: 'Century Club',           desc: 'Log 100 total drinks.',                                                                         rarity: 'rare' },
    { id: 'sommelier',           icon: '🍷', name: 'Sommelier',              desc: 'Log 100 Wines or Vinhos.',                                                                      rarity: 'rare' },
    { id: 'spirit_master',       icon: '🧪', name: 'Spirit Master',          desc: 'Log 100 equivalent shots of spirits (5000ml).',                                                rarity: 'rare' },
    { id: 'the_camel',           icon: '🐪', name: 'The Camel',              desc: 'Go 14 consecutive days without drinking.',                                                      rarity: 'rare' },
    { id: 'holiday_hat_trick',   icon: '🎄', name: 'Holiday Hat-Trick',      desc: 'Drink on Dec 24, Dec 25, and Dec 31 of the same year.',                                        rarity: 'rare' },
    { id: 'the_balloon',         icon: '🎈', name: 'The Breathalyzer',       desc: 'Hit an estimated BAC of 2.50 g/L or higher.',                                                  rarity: 'rare' },
    { id: 'raid_first_blood',    icon: '⚔️', name: 'First Blood (Raid)',     desc: 'Be the very first person in the clan to deal damage to a newly spawned boss.',                rarity: 'rare' },
    { id: 'critical_strike',     icon: '🎯', name: 'Critical Strike',        desc: 'Successfully exploit a boss\'s specific weakness to deal multiplier damage.',                 rarity: 'rare' },
    { id: 'speedrunner',         icon: '🏃‍♂️', name: 'The Speedrunner',        desc: 'Log 3 or more drinks within a 5-minute window.',                                               rarity: 'rare', hidden: true },
    { id: 'the_error',           icon: '👻', name: 'The Error',              desc: 'Error 404: Drink not found. Log a drink at exactly 4:04 AM.',                                  rarity: 'rare', hidden: true },
    { id: 'witching_hour',       icon: '🧙‍♀️', name: 'The Witching Hour',      desc: 'Log a drink exactly at 3:00 AM.',                                                              rarity: 'rare', hidden: true },
    { id: 'devils_share',        icon: '😈', name: "The Devil's Share",      desc: 'Log a drink with over 66.6% ABV.',                                                             rarity: 'rare', hidden: true },
    { id: 'mata_bicho',          icon: '☕', name: 'O Mata-Bicho',           desc: 'Log a traditional spirit (Bagaço, etc.) before 10:00 AM.',                                    rarity: 'rare', hidden: true },
    { id: 'russian_roulette',    icon: '🔫', name: 'Russian Roulette',       desc: 'Log 4 whisky shots back-to-back on the same day.',                                             rarity: 'rare', hidden: true },
    { id: 'tactical_retreat',    icon: '💨', name: 'The Tactical Retreat',   desc: 'Log a drink, go silent 4+ hours, then log another — same drinking day.',                      rarity: 'rare', hidden: true },
    { id: 'indigestion',         icon: '🤢', name: 'Indigestion',            desc: 'Hit The Glutton with a drink that has Food: OFF.',                                             rarity: 'rare', hidden: true },

    // ── TIER 3: EPIC (+2,500 XP) ───────────────────────────────────────────────
    { id: 'heavyweight',         icon: '☠️', name: 'Iron Liver',             desc: 'Log a drink with 80%+ ABV.',                                                                   rarity: 'epic' },
    { id: 'the_mixologist',      icon: '🧬', name: 'The Mixologist',         desc: 'Log Beer, Wine, Hard Liquor, Soft Liquor, and a Shot in one day.',                            rarity: 'epic' },
    { id: 'marathon',            icon: '🐉', name: 'The Marathon',           desc: 'First and last drink span 12+ hours in one day.',                                              rarity: 'epic' },
    { id: 'tactical_reset',      icon: '🕛', name: 'The Tactical Reset',     desc: 'Log a drink between 11:30-11:59 PM and another between 12:01-12:30 AM.',                      rarity: 'epic' },
    { id: 'bender',              icon: '🌪️', name: 'The Bender',             desc: 'Log drinks 7 days in a row.',                                                                  rarity: 'epic' },
    { id: 'the_librarian',       icon: '📚', name: 'The Librarian',          desc: 'Log 50 different unique drink names.',                                                          rarity: 'epic' },
    { id: 'fino_fiend',          icon: '🍺', name: 'Fino Fiend',             desc: 'Log 200 Finos.',                                                                                rarity: 'epic' },
    { id: 'month_rush',          icon: '🌞', name: 'Month Rush',             desc: 'Log over 100 drinks strictly within a single calendar month.',                                 rarity: 'epic' },
    { id: 'the_oasis',           icon: '🏜️', name: 'The Oasis',              desc: 'Go 30 consecutive days without logging a drink.',                                               rarity: 'epic' },
    { id: 'honourable_student',  icon: '🎒', name: 'The Honourable Student', desc: 'Log at least one drink on every single weekday (Mon–Fri) of the same calendar week.',         rarity: 'epic' },
    { id: 'peanut_king',         icon: '🫘', name: 'The Peanut King',        desc: 'Log 250 beers with the Food ON toggle enabled.',                                               rarity: 'epic' },
    { id: 'iron_discipline',     icon: '🏅', name: 'The Iron Discipline',    desc: 'Log at least 30L of drinks spread across a 30-day span (averaging 1L/day).',                 rarity: 'epic' },
    { id: 'the_executioner',     icon: '🪓', name: 'The Executioner',        desc: 'Deliver the final, killing blow that drops a boss\'s HP to exactly 0.',                       rarity: 'epic' },
    { id: 'the_last_stand',      icon: '⏳', name: 'The Last Stand',         desc: 'Deliver the killing blow to a boss in the final hour before defeat.',                         rarity: 'epic' },
    { id: 'david_v_goliath',     icon: '🧗', name: 'David vs. Goliath',      desc: 'Participate in defeating a boss summoned on the Hard (1.5x HP) difficulty multiplier.',       rarity: 'epic' },
    { id: 'blitzkrieg',          icon: '🚀', name: 'Blitzkrieg',             desc: 'The clan completely depletes a boss\'s HP pool in under 12 hours.',                           rarity: 'epic' },
    { id: 'release_the_kraken',  icon: '🏴‍☠️', name: 'Release the Kraken',     desc: 'Deliver the final blow on The Kraken using a Caneca.',                                        rarity: 'epic' },
    { id: 'overkill',            icon: '☄️', name: 'Overkill',               desc: 'Deal a single hit of damage that exceeds the boss\'s remaining HP by 200%.',                  rarity: 'epic' },
    { id: 'the_polyglot',        icon: '🗺️', name: 'The Polyglot',           desc: 'Log at least one of every single drink type within one calendar month.',                      rarity: 'epic' },
    { id: 'pi_hidden',           icon: '🧮', name: 'π',                      desc: 'Reach exactly 3.14 g/L BAC.',                                                                 rarity: 'epic', hidden: true },
    { id: 'tower_of_babel',      icon: '🗼', name: 'The Tower of Babel',     desc: 'Log 5 consecutive drinks in one session, each strictly larger in volume than the last.',      rarity: 'epic', hidden: true },
    { id: 'accidental_sommelier',icon: '🍇', name: 'The Accidental Sommelier',desc: 'Log exactly 1000ml of wine in a single drinking day — not a ml more, not a ml less.',      rarity: 'epic', hidden: true },
    { id: 'clockwork',           icon: '🕰️', name: 'The Clockwork',          desc: 'Log the exact same drink at the exact same minute (±5 min) for 3 days in a row.',            rarity: 'epic', hidden: true },
    { id: 'half_millennium',     icon: '🦇', name: 'Half Millennium',        desc: 'Log 500 total drinks.',                                                                         rarity: 'epic', hidden: true },
    { id: 'the_vineyard',        icon: '🍷', name: 'The Vineyard',           desc: 'Log 500 Wines.',                                                                                rarity: 'epic', hidden: true },
    { id: 'grand_spirit_master', icon: '🧞‍♂️', name: 'The Alchemist',          desc: 'Log 200 equivalent shots of spirits (10,000ml).',                                             rarity: 'epic', hidden: true },
    { id: 'hangover_killer',     icon: '🥓', name: 'The Hangover Killer',    desc: 'Drink before 11AM after hitting a 1.5+ BAC the previous day.',                                rarity: 'epic', hidden: true },
    { id: 'deja_vu',             icon: '🔄', name: 'Déjà Vu',               desc: 'Log the exact same drink 10 times in a row on the same day.',                                  rarity: 'epic', hidden: true },
    { id: 'full_english',        icon: '🥐', name: 'Full Breakfast',         desc: 'Log a Beer AND a Spirit between 6:00 AM and 9:00 AM on the same day.',                        rarity: 'epic', hidden: true },

    // ── TIER 4: LEGENDARY (+10,000 XP) ─────────────────────────────────────────
    { id: 'unholy_sunday',       icon: '⛪', name: 'Unholy Sunday',          desc: 'Log 10 drinks on a Sunday before 12:00 PM.',                                                   rarity: 'legendary' },
    { id: 'the_surge',           icon: '⚡', name: 'The Surge',              desc: 'Log 20+ drinks in under 2 hours.',                                                              rarity: 'legendary' },
    { id: 'the_coffin',          icon: '⚰️', name: 'The Coffin',             desc: 'Log a 12-hour session where your BAC never drops below 1.5 g/L.',                             rarity: 'legendary' },
    { id: 'flying_dutchman',     icon: '🏴‍☠️', name: 'The Flying Dutchman',    desc: 'Accumulate over 100 hours where your simulated BAC was at or above 2.5 g/L.',               rarity: 'legendary' },
    { id: 'the_vampire',         icon: '🧛‍♂️', name: 'The Vampire',            desc: 'First and last drink span 18+ hours in one day.',                                              rarity: 'legendary' },
    { id: 'risking_it',          icon: '🤢', name: 'Risking It All',         desc: 'Log a >5000ml session with Food OFF.',                                                          rarity: 'legendary' },
    { id: 'the_masochist',       icon: '🌶️', name: 'The Masochist',          desc: 'Log 500 drinks total with Food OFF.',                                                           rarity: 'legendary' },
    { id: 'resp_psychopath',     icon: '🍞', name: 'Responsible Psychopath', desc: 'Log 500 drinks total with Food ON.',                                                            rarity: 'legendary' },
    { id: 'the_viking',          icon: '🪖', name: 'The Warrior',            desc: 'Log over 7000ml in a single drinking day. To Valhalla!',                                       rarity: 'legendary' },
    { id: 'one_more_road',       icon: '🚪', name: 'One More for the Road',  desc: 'Log at least one drink after midnight, 1 AM, 2 AM, 3 AM, and 4 AM — all in the same session.', rarity: 'legendary' },
    { id: 'the_night_shift',     icon: '👷', name: 'The Night Shift',        desc: 'Log at least one drink in each of 8 consecutive hours spanning 10 PM to 6 AM.',               rarity: 'legendary' },
    { id: 'swiss_watch',         icon: '⏱️', name: 'The Swiss Watch',        desc: 'Log at least one drink in every single hour of the clock (00:xx–23:xx), across any days.',   rarity: 'legendary' },
    { id: 'the_hermit',          icon: '⛰️', name: 'The Hermit',             desc: 'Go 4 consecutive weekends (Fri/Sat/Sun) with zero drinks, while actively drinking Mon-Thu.',  rarity: 'legendary' },
    { id: 'the_strategist',      icon: '🧠', name: 'The Strategist',         desc: 'Log exactly 69 drinks in a single calendar month. Not 68, not 70. Perfection.',              rarity: 'legendary' },
    { id: 'the_zombie',          icon: '🧟', name: 'The Zombie',             desc: 'Go on a 14-day drinking streak.',                                                               rarity: 'legendary' },
    { id: 'perfectly_balanced',  icon: '⚖️', name: 'Perfectly Balanced',    desc: 'Lifetime volume is exactly 50% Beer and 50% Wine/Spirits.',                                    rarity: 'legendary' },
    { id: 'the_mvp',             icon: '🏅', name: 'The MVP',                desc: 'Finish a raid as the #1 Damage Leader.',                                                      rarity: 'legendary' },
    { id: 'monster_slayer',      icon: '🗡️', name: 'Monster Slayer',         desc: 'Defeat all 6 unique bosses at least once.',                                                   rarity: 'legendary' },
    { id: 'glass_cannon',        icon: '🍸', name: 'Glass Cannon',           desc: 'Deal over 2,500 damage to a boss while your calculated BAC is above 1.5 g/L.',                rarity: 'legendary' },
    { id: 'perpetual_motion',    icon: '⚙️', name: 'Perpetual Motion',       desc: 'Have an active "On Fire" streak (3 days) 5 different times in a single month.',               rarity: 'legendary' },
    { id: 'the_metronome',       icon: '🎛️', name: 'The Metronome',          desc: 'Log drinks 10 days in a row where your daily volume never deviates by >20% from day 1.',      rarity: 'legendary' },
    { id: 'unicorn',             icon: '🦄', name: 'Unicorn',                desc: 'Exactly 777 drinks logged.',                                                                  rarity: 'legendary' },
    { id: 'groundhog_day',       icon: '🔁', name: 'Groundhog Day',          desc: 'Log the exact same total volume, drink count, and avg ABV for 3 consecutive drinking days.',  rarity: 'legendary', hidden: true },
    { id: 'the_martyr',          icon: '🧊', name: 'The Martyr',             desc: 'Hit a simulated BAC above 3.5 g/L, then log a beer as your very next drink.',                rarity: 'legendary', hidden: true },
    { id: 'human_keg',           icon: '🛢️', name: 'The Human Keg',          desc: 'Log 500 Beers.',                                                                                rarity: 'legendary', hidden: true },
    { id: 'blood_of_alcohol',    icon: '🩸', name: 'Blood of Alcohol',       desc: 'Log 500 equivalent shots of spirits (25,000ml).',                                              rarity: 'legendary', hidden: true },
    { id: 'millennium',          icon: '👑', name: 'The Grandmaster',        desc: 'Log 1,000 total drinks.',                                                                       rarity: 'legendary', hidden: true },

    // ── TIER 5: MYTHIC (+25,000 XP) ────────────────────────────────────────────
    { id: 'molhar_pes',          icon: '🤿', name: 'Molhar os pés',          desc: 'Drink at least 3000ml of beer in a 30-minute interval.',                                       rarity: 'mythic' },
    { id: 'the_narcissus',       icon: '🪞', name: 'The Narcissus',          desc: 'Log the exact same drink on 10 different days, at the exact same minute.',                    rarity: 'mythic' },
    { id: 'the_chimera',         icon: '🧬', name: 'The Chimera',            desc: 'Log at least 100 Beers, 100 Wines, 100 Spirits, 100 Shots, and 100 Soft Liquors.',            rarity: 'mythic' },
    { id: 'club_365',            icon: '🗓️', name: 'The 365 Club',           desc: 'Log drinks on 365 distinct days of your life.',                                                rarity: 'mythic' },
    { id: 'master_365',          icon: '📅', name: 'The 365 Master',         desc: 'Log a drink on every single calendar date (Jan 1 - Dec 31).',                                 rarity: 'mythic' },
    { id: 'here_we_go_again',    icon: '📆', name: 'Ah Shit, Here We Go Again', desc: 'Do the 365 Master... Twice.',                                                               rarity: 'mythic' },
    { id: 'alchemist_legacy',    icon: '⚗️', name: 'The Alchemist’s Legacy', desc: 'Reach a lifetime volume of 200 Liters.', rarity: 'mythic' },
    { id: 'purest_sovereign',    icon: '💎', name: 'The Purest Sovereign',   desc: 'Accumulate 15 Liters of Pure Alcohol volume.', rarity: 'mythic' },
    { id: 'unbeaten',            icon: '🏆', name: 'Unbeaten',               desc: 'Finish first in the monthly clan ranking 3 months in a row.',                                 rarity: 'mythic' },
    { id: 'error_500',           icon: '💀', name: 'Error 500: Blood Not Found', desc: 'Somehow hit a simulated BAC of 5.0 g/L. Medically impossible. Yet here we are.',          rarity: 'mythic', hidden: true },
    { id: 'arise',               icon: '👑', name: 'Arise',                  desc: 'Single-handedly deal more than 75% of a boss\'s total HP pool by yourself.',                  rarity: 'mythic', hidden: true }
];

let currentProfile = {};
let onProfileUpdated = null;
let currentDrinks = [];

const hardLiquorKeywords = ['whisky', 'whiskey', 'vodka', 'gin', 'tequila', 'rum', 'absinto', 'aguardente', 'jägermeister', 'jagermeister', 'goldstrike'];
const softLiquorKeywords = ['bagaço', 'bagaco', 'jeropiga', 'beirão', 'beirao', 'licor', 'liqueur', 'porto', 'moscatel', 'macieira', 'favaios', 'borradinha', 'amêndoa', 'amendoa'];
const shotKeywords = ['shot', 'dose'];
const beerKeywords = ['fino', 'mini', 'caneca', 'príncipe', 'principe', '33cl', 'cerveja', 'beer', 'imperial', 'super bock', 'sagres'];
const wineKeywords = ['wine', 'vinho', 'sangria'];
const cocktailKeywords = ['cocktail', 'caipirinha', 'mojito', 'margarita', 'martini', 'daiquiri', 'piña colada', 'pina colada', 'caipi', 'cuba libre'];
const ciderKeywords = ['cider', 'sidra', 'somersby', 'bandida', 'kopparberg', 'magners'];

const spiritKeywords = [...hardLiquorKeywords, ...softLiquorKeywords, ...shotKeywords]; 

function getNormalizedABV(abvValue) {
    let abv = Number(abvValue) || 0;
    if (abv > 0 && abv <= 1.0) return abv * 100;
    return abv; 
}

export function initBadges(profile, callback) {
    currentProfile = profile || {};
    onProfileUpdated = callback;
    
    window.openBadgesModal = () => {
        document.getElementById('badgesModal').style.display = 'flex';
        if(window.toggleMenu) window.toggleMenu(); 
        renderBadgeGrid('all');
    };

    window.closeBadgesModal = () => {
        document.getElementById('badgesModal').style.display = 'none';
    };

    window.toggleBadgeDisplay = async (badgeId) => {
        if(!currentProfile || !auth.currentUser) return;
        
        const unlocked = currentProfile.unlockedBadges || [];
        if(!unlocked.includes(badgeId)) return; 

        let displayed = currentProfile.displayedBadges || [];
        
        if(displayed.includes(badgeId)) {
            displayed = displayed.filter(id => id !== badgeId);
        } else {
            if(displayed.length >= 3) {
                alert("You can only pin up to 3 badges to your profile.");
                return;
            }
            displayed.push(badgeId);
        }

        currentProfile.displayedBadges = displayed;
        if(onProfileUpdated) onProfileUpdated(currentProfile); 
        
        const activeFilterBtn = document.querySelector('.rarity-filter-btn.active');
        const currentFilter = activeFilterBtn ? activeFilterBtn.dataset.filter : 'all';
        renderBadgeGrid(currentFilter);
        
        updateHeaderBadges();
        await saveUserProfile(auth.currentUser.uid, { displayedBadges: displayed });
    };
}

function getDailyPeakBACs(drinks, profile) {
    let weight = profile.weight || 75;
    let sex = profile.sex || 'male';
    let age = profile.age || 30;
    let height = profile.height || 180;
    let metabolism = (profile.metabolism || 0.015) * 10; 
    let tbw = sex === 'male' ? 2.447 - (0.09156 * age) + (0.1074 * height) + (0.3362 * weight) : -2.097 + (0.1069 * height) + (0.2466 * weight);
    if (tbw <= 0) tbw = 40; 
    const bacMultiplier = 0.8 / (tbw * 1.055); 

    const sessions = {};
    drinks.forEach(d => {
        const dObj = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        const key = getAdjustedDate(dObj).toDateString();
        if(!sessions[key]) sessions[key] = [];
        sessions[key].push({...d, time: dObj.getTime()});
    });

    const dailyPeaks = {};
    for (let key in sessions) {
        const sessionDrinks = sessions[key].sort((a,b) => a.time - b.time);
        let currentBac = 0;
        let lastTime = sessionDrinks[0].time;
        let maxBac = 0;
        for (let d of sessionDrinks) {
            const hoursPassed = (d.time - lastTime) / (1000 * 60 * 60);
            currentBac -= hoursPassed * metabolism;
            if (currentBac < 0) currentBac = 0;
            const alcGrams = (Number(d.volume) || 0) * (getNormalizedABV(d.abv) / 100) * 0.789;
            currentBac += alcGrams * bacMultiplier;
            if (currentBac > maxBac) maxBac = currentBac;
            lastTime = d.time;
        }
        dailyPeaks[key] = maxBac;
    }
    return dailyPeaks;
}

function getHistoricalPeakBAC(drinks, profile) {
    const dailyBACs = getDailyPeakBACs(drinks, profile);
    const peaks = Object.values(dailyBACs);
    return peaks.length > 0 ? Math.max(...peaks) : 0;
}

function getBadgeProgress(badgeId) {
    const drinks = currentDrinks;
    if (!drinks || drinks.length === 0) return "Progress: 0%";

    const adjustedDates = drinks.map(d => getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)));
    const uniqueDateStrings = new Set(adjustedDates.map(d => d.toDateString()));

    // RAID BADGES FALLBACK
    const raidBadges = ['the_executioner', 'the_last_stand', 'david_v_goliath', 'blitzkrieg', 'release_the_kraken', 'overkill', 'the_mvp', 'monster_slayer', 'glass_cannon', 'arise', 'raid_first_blood', 'critical_strike', 'dungeon_break', 'indigestion', 'the_pacifist'];
    if (raidBadges.includes(badgeId)) return "Participate in Clan Boss Raids to unlock!";

    switch(badgeId) {
        case 'alchemist_legacy': 
            const calcV = drinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            return `Lifetime Vol: ${(calcV/1000).toFixed(1)} L / 200.0 L`;
        case 'purest_sovereign': 
            const calcPA = drinks.reduce((acc, d) => acc + (Number(d.volume) || 0) * (getNormalizedABV(d.abv) / 100), 0);
            return `Pure Alcohol: ${(calcPA/1000).toFixed(1)} L / 15.0 L`;
        case 'unicorn': return `Total Drinks: ${drinks.length} / 777`;
        case 'unbeaten': return `Requires 3 consecutive Clan #1 ranks!`;
        case 'pi_hidden': return `Reach exactly 3.14 g/L BAC.`;
        case 'first_blood': return `Progress: ${drinks.length} / 1 Drink`;
        case 'century': return `Progress: ${drinks.length} / 100 Drinks`;
        case 'half_millennium': return `Progress: ${drinks.length} / 500 Drinks`;
        case 'millennium': return `Progress: ${drinks.length} / 1000 Drinks`;
        case 'fino_fiend': return `Progress: ${drinks.filter(d => d.drinkName.toLowerCase().includes('fino')).length} / 200 Finos`;
        case 'sommelier': return `Progress: ${drinks.filter(d => wineKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length} / 100 Wines`;
        case 'the_vineyard': return `Progress: ${drinks.filter(d => wineKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length} / 500 Wines`;
        case 'human_keg': return `Progress: ${drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length} / 1000 Beers`;
        case 'heavyweight': return `Highest ABV: ${Math.max(0, ...drinks.map(d => getNormalizedABV(d.abv))).toFixed(1)}% / 80.0%`;
        
        case 'hydration_station':
            const hasHydration = drinks.some(d => getNormalizedABV(d.abv) > 0 && getNormalizedABV(d.abv) < 5);
            return hasHydration ? "Stay hydrated!" : "Lowest ABV: " + Math.min(...drinks.filter(d=>getNormalizedABV(d.abv)>0).map(d => getNormalizedABV(d.abv))).toFixed(1) + "% / < 5.0%";
        
        case 'the_feather':
            return `Progress: ${drinks.filter(d => Number(d.volume) > 0 && Number(d.volume) < 100).length} / 10 Drinks`;
        case 'back_to_back':
            return `Order the exact same thing twice!`;
        case 'the_librarian':
            const uniqueNames = new Set(drinks.map(d => (d.drinkName || "").trim().toLowerCase()));
            return `Progress: ${uniqueNames.size} / 50 Unique Drinks`;
        case 'tactical_reset':
            return `Drink late, then drink early.`;
        case 'juice_box':
            let maxJuice = 0, currJuice = 0;
            const jSorted = [...drinks].sort((a,b) => (a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp)).getTime() - (b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp)).getTime());
            jSorted.forEach(d => {
                const abv = getNormalizedABV(d.abv);
                if(abv > 0 && abv < 10) { currJuice++; maxJuice = Math.max(maxJuice, currJuice); }
                else currJuice = 0;
            });
            return `Best Streak: ${maxJuice} / 5 Drinks`;

        case 'perfectly_balanced':
            const totalV = drinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            const beerV = drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            const wineSpiritV = drinks.filter(d => [...wineKeywords, ...spiritKeywords].some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            return `Beer: ${beerV}ml | Wine/Spirits: ${wineSpiritV}ml`;
            
        case 'spirit_master':
        case 'grand_spirit_master':
        case 'blood_of_alcohol':
            const localDrinks = drinks.filter(d => spiritKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
            const localVol = localDrinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            const shots = Math.floor(localVol / 50);
            if(badgeId === 'spirit_master') return `Progress: ${shots} / 100 Shots`;
            if(badgeId === 'grand_spirit_master') return `Progress: ${shots} / 200 Shots`;
            if(badgeId === 'blood_of_alcohol') return `Progress: ${shots} / 500 Shots`;
            break;
            
        case 'padded_stomach': return `Progress: ${drinks.filter(d => d.food === true).length} / 50 Drinks`;
        case 'the_balloon': return `Highest BAC: ${getHistoricalPeakBAC(drinks, currentProfile).toFixed(2)} / 2.50 g/L`;
        case 'lord_of_jug': return `Largest Drink: ${Math.max(0, ...drinks.map(d => Number(d.volume) || 0))}ml / 1000ml`;
        case 'club_365': return `Progress: ${uniqueDateStrings.size} / 365 Days`;
        
        case 'master_365':
            const uniqueCalendarDays = new Set(adjustedDates.map(d => `${d.getMonth()}-${d.getDate()}`));
            return `Progress: ${uniqueCalendarDays.size} / 365 Calendar Days`;
            
        case 'here_we_go_again':
            const calendarDayCounts = {};
            adjustedDates.forEach(d => {
                const key = `${d.getMonth()}-${d.getDate()}`;
                calendarDayCounts[key] = (calendarDayCounts[key] || 0) + 1;
            });
            const validDays = Object.values(calendarDayCounts).filter(c => c >= 2).length;
            return `Progress: ${validDays} / 365 Calendar Days`;
            
        case 'the_strategist':
            const monthCounts = {};
            adjustedDates.forEach(d => {
                const mKey = `${d.getFullYear()}-${d.getMonth()}`;
                monthCounts[mKey] = (monthCounts[mKey] || 0) + 1;
            });
            const currentMonthKey = `${getAdjustedDate(new Date()).getFullYear()}-${getAdjustedDate(new Date()).getMonth()}`;
            let closest = 0;
            for (let key in monthCounts) {
                if (key !== currentMonthKey) {
                    if (Math.abs(69 - monthCounts[key]) < Math.abs(69 - closest)) closest = monthCounts[key];
                }
            }
            return `Best Month: ${closest} / 69 Drinks`;
            
        case 'holiday_hat_trick': return `Check your Christmas & NYE logs!`;
            
        case 'on_fire':
        case 'bender':
        case 'the_zombie':
            const sortedDates = Array.from(uniqueDateStrings).map(dStr => new Date(dStr)).sort((a,b) => a - b);
            let currentStreak = 1, maxStreak = 1;
            for(let i = 1; i < sortedDates.length; i++) {
                if(Math.round(Math.abs(sortedDates[i] - sortedDates[i-1]) / (1000 * 60 * 60 * 24)) === 1) {
                    currentStreak++; maxStreak = Math.max(maxStreak, currentStreak);
                } else currentStreak = 1;
            }
            if (badgeId === 'on_fire') return `Best Streak: ${maxStreak} / 3 Days`;
            if (badgeId === 'bender') return `Best Streak: ${maxStreak} / 7 Days`;
            if (badgeId === 'the_zombie') return `Best Streak: ${maxStreak} / 14 Days`;
            break;
            
        case 'the_camel':
        case 'the_oasis':
            const sorted = [...drinks].sort((a,b) => (a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp)) - (b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp)));
            let maxGap = 0;
            for(let i = 1; i < sorted.length; i++) {
                const t1 = sorted[i-1].timestamp.toDate ? sorted[i-1].timestamp.toDate().getTime() : new Date(sorted[i-1].timestamp).getTime();
                const t2 = sorted[i].timestamp.toDate ? sorted[i].timestamp.toDate().getTime() : new Date(sorted[i].timestamp).getTime();
                const gap = (t2 - t1) / (1000 * 3600 * 24);
                if (gap > maxGap) maxGap = gap;
            }
            if (sorted.length > 0) {
                const lastT = sorted[sorted.length-1].timestamp.toDate ? sorted[sorted.length-1].timestamp.toDate().getTime() : new Date(sorted[sorted.length-1].timestamp).getTime();
                const currentGap = (new Date().getTime() - lastT) / (1000 * 3600 * 24);
                if (currentGap > maxGap) maxGap = currentGap;
            }
            if(badgeId === 'the_camel') return `Longest Dry Spell: ${Math.floor(maxGap)} / 14 Days`;
            if(badgeId === 'the_oasis') return `Longest Dry Spell: ${Math.floor(maxGap)} / 30 Days`;
            break;

        case 'marathon':
        case 'the_vampire':
            let maxSpan = 0;
            const dayGroups = {};
            drinks.forEach(d => {
                const dateObj = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                const dateKey = getAdjustedDate(dateObj).toDateString();
                if(!dayGroups[dateKey]) dayGroups[dateKey] = [];
                dayGroups[dateKey].push(dateObj.getTime());
            });
            for(let key in dayGroups) {
                const times = dayGroups[key];
                if(times.length > 1) {
                    const spanHours = (Math.max(...times) - Math.min(...times)) / (1000 * 60 * 60);
                    if (spanHours > maxSpan) maxSpan = spanHours;
                }
            }
            if(badgeId === 'marathon') return `Longest Session: ${maxSpan.toFixed(1)} / 12.0 Hours`;
            if(badgeId === 'the_vampire') return `Longest Session: ${maxSpan.toFixed(1)} / 18.0 Hours`;
            break;
        
        case 'molhar_pes':
            let max30MinVol = 0;
            let best30MinTime = null; 
            
            const beerDrinks = drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k)))
                                     .map(d => ({...d, time: (d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime()}))
                                     .sort((a,b) => a.time - b.time);
                                     
            for(let i=0; i<beerDrinks.length; i++) {
                let windowVol = 0;
                for(let j=i; j<beerDrinks.length; j++) {
                    if (beerDrinks[j].time - beerDrinks[i].time <= 30 * 60 * 1000) {
                        windowVol += Number(beerDrinks[j].volume) || 0;
                    } else break;
                }
                if (windowVol > max30MinVol) {
                    max30MinVol = windowVol;
                    best30MinTime = beerDrinks[i].time;
                }
            }

            let dateStr = "";
            if (best30MinTime) {
                const dateObj = new Date(best30MinTime);
                dateStr = ` (${dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })})`;
            }

            return `Max in 30 mins: ${max30MinVol}ml / 3000ml${dateStr}`;

        case 'the_surge':
            let maxIn2H = 0;
            let bestSurgeTime = null;
            
            const tSorted = drinks.map(d => (d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime()).sort((a,b) => a - b);
            
            for(let i=0; i<tSorted.length; i++) {
                let count = 0;
                for(let j=i; j<tSorted.length; j++) {
                    if (tSorted[j] - tSorted[i] <= 2 * 60 * 60 * 1000) count++;
                    else break;
                }
                if (count > maxIn2H) {
                    maxIn2H = count;
                    bestSurgeTime = tSorted[i]; 
                }
            }

            let dateString = "";
            if (bestSurgeTime) {
                const dateObj = new Date(bestSurgeTime);
                dateString = ` (${dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })})`;
            }

            return `Best Surge: ${maxIn2H} / 20 Drinks${dateString}`;

        case 'the_chimera':
            const hCount = drinks.filter(d => hardLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
            const sfCount = drinks.filter(d => softLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
            const sCount = drinks.filter(d => shotKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
            const bCount = drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
            const wCount = drinks.filter(d => wineKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
            return `B:${bCount} W:${wCount} HL:${hCount} SL:${sfCount} S:${sCount} (Need 100 each)`;

        case 'the_masochist':
            return `Progress: ${drinks.filter(d => d.food === false || d.food === undefined).length} / 500 Drinks`;
            
        case 'resp_psychopath':
            return `Progress: ${drinks.filter(d => d.food === true).length} / 500 Drinks`;

        case 'the_narcissus': return `Drink the exact same thing at the exact same time... 10 times.`;
        case 'the_coffin': return `Survive a 12-hour session above 1.5 g/L BAC.`;
        case 'deja_vu': return `Log 5 identical drinks in a row on the same day.`;
        case 'mata_bicho': return `A true cultural tradition.`;
        case 'the_mixologist': return `Log Beer + Wine + Hard Liquor + Soft Liquor + Shot on the same day.`;

        case 'the_polyglot':
            const curM = `${getAdjustedDate(new Date()).getFullYear()}-${getAdjustedDate(new Date()).getMonth()}`;
            const curTypes = new Set();
            drinks.forEach(d => {
                const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                const adj = getAdjustedDate(dt);
                if (`${adj.getFullYear()}-${adj.getMonth()}` === curM) {
                    const n = (d.drinkName||'').toLowerCase();
                    if (beerKeywords.some(k=>n.includes(k))) curTypes.add('Beer');
                    if (wineKeywords.some(k=>n.includes(k))) curTypes.add('Wine');
                    if (hardLiquorKeywords.some(k=>n.includes(k))) curTypes.add('HardLiquor');
                    if (softLiquorKeywords.some(k=>n.includes(k))) curTypes.add('SoftLiquor');
                    if (shotKeywords.some(k=>n.includes(k))) curTypes.add('Shot');
                    if (cocktailKeywords.some(k=>n.includes(k))) curTypes.add('Cocktail');
                    if (ciderKeywords.some(k=>n.includes(k))) curTypes.add('Cider');
                }
            });
            return `Current Month: ${curTypes.size} / 7 Types`;

        case 'perpetual_motion':
            return `Check your monthly streaks to unlock!`;

        case 'the_metronome':
            return `Maintain your ±20% daily volume consistency for 10 days!`;

        case 'the_viking': {
            const bestDay = Math.max(0, ...Object.values(
                drinks.reduce((acc, d) => {
                    const k = getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).toDateString();
                    acc[k] = (acc[k]||0) + (Number(d.volume)||0); return acc;
                }, {})
            ));
            return `Best single day: ${(bestDay/1000).toFixed(2)} L / 7 L`;
        }
        case 'honourable_student': {
            const weekDayMap2 = {};
            drinks.forEach(d => {
                const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                const adj = getAdjustedDate(dt);
                const day = adj.getDay();
                if (day >= 1 && day <= 5) {
                    const jan1 = new Date(adj.getFullYear(), 0, 1);
                    const wn   = Math.ceil(((adj - jan1) / 86400000 + jan1.getDay() + 1) / 7);
                    const wk   = `${adj.getFullYear()}-W${wn}`;
                    if (!weekDayMap2[wk]) weekDayMap2[wk] = new Set();
                    weekDayMap2[wk].add(day);
                }
            });
            const best = Math.max(0, ...Object.values(weekDayMap2).map(s => s.size));
            return `Best week: ${best} / 5 weekdays`;
        }
        case 'full_english': return `Log a beer AND a spirit between 6:00 AM and 9:00 AM on the same day.`;
        case 'one_more_road': {
            const hourSets = {};
            drinks.forEach(d => {
                const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                const h  = dt.getHours();
                const k  = getAdjustedDate(dt).toDateString();
                if (!hourSets[k]) hourSets[k] = new Set();
                hourSets[k].add(h);
            });
            const best = Math.max(0, ...Object.values(hourSets).map(s => [0,1,2,3,4].filter(h => s.has(h)).length));
            return `Best session: ${best} / 5 late-night hours covered`;
        }
        case 'error_500': return `Simulate a BAC of 5.0 g/L. Genuinely unadvisable.`;
        case 'the_night_shift': {
            const nightHours = [22,23,0,1,2,3,4,5];
            const dayHourSets = {};
            drinks.forEach(d => {
                const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                const h  = dt.getHours();
                const k  = getAdjustedDate(dt).toDateString();
                if (!dayHourSets[k]) dayHourSets[k] = new Set();
                dayHourSets[k].add(h);
            });
            const best = Math.max(0, ...Object.values(dayHourSets).map(s => nightHours.filter(h => s.has(h)).length));
            return `Best session: ${best} / 8 night-shift hours covered`;
        }
        case 'russian_roulette': return `Log 4 whisky shots back-to-back on the same day.`;
        case 'tactical_retreat': return `Log a drink, go silent 4+ hours, then log another on the same drinking day.`;
        case 'swiss_watch': {
            const allH = new Set(drinks.map(d => {
                const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                return dt.getHours();
            }));
            return `Hours covered: ${allH.size} / 24`;
        }
        case 'accidental_sommelier': {
            const wineByDay = {};
            drinks.forEach(d => {
                if (wineKeywords.some(k => d.drinkName.toLowerCase().includes(k))) {
                    const k2 = getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).toDateString();
                    wineByDay[k2] = (wineByDay[k2]||0) + (Number(d.volume)||0);
                }
            });
            const best = Math.max(0, ...Object.values(wineByDay));
            return `Best wine day: ${best}ml (need exactly 1000ml)`;
        }
        case 'clockwork': return `Log the exact same drink at the same minute (±2 min) for 3 consecutive days.`;
        case 'tower_of_babel': {
            let maxTower = 1;
            Object.values(drinks.reduce((acc, d) => {
                const k = getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).toDateString();
                if (!acc[k]) acc[k] = [];
                acc[k].push(d); return acc;
            }, {})).forEach(dd => {
                dd.sort((a, b) => {
                    const ta = (a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp)).getTime();
                    const tb = (b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp)).getTime();
                    return ta - tb;
                });
                let run = 1;
                for (let i = 1; i < dd.length; i++) {
                    if ((Number(dd[i].volume)||0) > (Number(dd[i-1].volume)||0)) { run++; maxTower = Math.max(maxTower, run); }
                    else run = 1;
                }
            });
            return `Best ascending streak: ${maxTower} / 5 drinks`;
        }
        case 'peanut_king': {
            const n = drinks.filter(d => d.food === true && beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
            return `Progress: ${n} / 250 beers with food`;
        }
        case 'the_hermit': return `4 consecutive weekends (Fri+Sat+Sun) with zero drinks, while drinking Mon-Thu each week.`;
        case 'iron_discipline': {
            const dayVolsFD = drinks.reduce((acc, d) => {
                const k = getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).toDateString();
                acc[k] = (acc[k]||0) + (Number(d.volume)||0); return acc;
            }, {});
            const sortedK = Object.keys(dayVolsFD).map(k => new Date(k)).sort((a,b)=>a-b);
            let bestVol = 0, bestSpan = 0;
            for(let i=0; i<sortedK.length; i++) {
                let vol=0; let j=i;
                while(j<sortedK.length && (sortedK[j]-sortedK[i]) <= 30*86400000) {
                    vol += dayVolsFD[sortedK[j].toDateString()]; j++;
                }
                const span = j>i ? (sortedK[j-1]-sortedK[i])/86400000+1 : 1;
                if(vol>bestVol){bestVol=vol;bestSpan=span;}
            }
            return `Best 30-day window: ${(bestVol/1000).toFixed(1)} L over ${Math.round(bestSpan)} day span (need 30L / 30-day span)`;
        }
        case 'flying_dutchman': {
            const wFD = currentProfile.weight||75, sFD = currentProfile.sex||'male';
            const aFD = currentProfile.age||30, hFD = currentProfile.height||180;
            const mFD = (currentProfile.metabolism||0.015)*10;
            let tbwFD = sFD==='male' ? 2.447-(0.09156*aFD)+(0.1074*hFD)+(0.3362*wFD) : -2.097+(0.1069*hFD)+(0.2466*wFD);
            if(tbwFD<=0) tbwFD=40;
            const bacFD = 0.8/(tbwFD*1.055);
            let totalHrs = 0;
            const dayGroupsFD = {};
            drinks.forEach(d => {
                const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                const k  = getAdjustedDate(dt).toDateString();
                if(!dayGroupsFD[k]) dayGroupsFD[k]=[];
                dayGroupsFD[k].push({...d, time: dt.getTime()});
            });
            for(const key in dayGroupsFD) {
                const dd = dayGroupsFD[key].sort((a,b)=>a.time-b.time);
                let sim=0, lT=dd[0].time, hS=null;
                for(const d of dd) {
                    const hrs=(d.time-lT)/3600000; sim-=hrs*mFD; if(sim<0)sim=0;
                    if(sim<2.5&&hS!==null){const prevB=sim+hrs*mFD;totalHrs+=(prevB-2.5)/mFD;hS=null;}
                    sim+=(Number(d.volume)||0)*(getNormalizedABV(d.abv)/100)*0.789*bacFD;
                    if(sim>=2.5&&hS===null)hS=d.time;
                    lT=d.time;
                }
                if(hS!==null) totalHrs+=Math.max(0,(sim-2.5)/mFD);
            }
            return `Cumulative hours above 2.5 g/L: ${totalHrs.toFixed(1)}h / 100h`;
        }
        case 'groundhog_day': return `Log identical volume, drink count, and avg ABV for 3 consecutive days.`;
        case 'the_martyr': return `Hit a BAC above 3.5 g/L, then log a beer as your very next drink.`;
            
        default:
            return "Keep drinking to unlock this!";
    }
}

// ============================================================
// BACKFILL UNLOCK DATES
// ============================================================
function backfillUnlockDates(drinks, profile, alreadyUnlocked) {
    const dates     = { ...(profile.badgeUnlockDates || {}) };
    const needsDate = alreadyUnlocked.filter(id => !dates[id]);
    if (needsDate.length === 0) return null;
    const needs = new Set(needsDate);

    const chronoDrinks = [...drinks]
        .map(d => ({ ...d, time: (d.timestamp?.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime() }))
        .sort((a, b) => a.time - b.time);
    if (chronoDrinks.length === 0) return null;

    const weight     = profile.weight     || 75;
    const sex        = profile.sex        || 'male';
    const age        = profile.age        || 30;
    const height     = profile.height     || 180;
    const metabolism = (profile.metabolism || 0.015) * 10;
    let tbw = sex === 'male'
        ? 2.447 - (0.09156*age) + (0.1074*height) + (0.3362*weight)
        : -2.097 + (0.1069*height) + (0.2466*weight);
    if (tbw <= 0) tbw = 40;
    const bacMult = 0.8 / (tbw * 1.055);

    const stamp = (id, timeMs) => {
        if (needs.has(id) && !dates[id]) {
            dates[id] = new Date(timeMs).toISOString();
            needs.delete(id);
        }
    };

    let drinkCount=0, finoCount=0, beerCount=0, wineCount=0;
    let featherCount=0, foodOnCount=0, foodOffCount=0;
    let spiritVol=0, hardLCount=0, softLCount=0, shotLCount=0, cocktailCount=0;
    const uniqueNames=new Set(), beerBrands=new Set(), mondaySet=new Set();
    let runVolMl=0;
    let runPAMl=0;

    for (const d of chronoDrinks) {
        const name = (d.drinkName||'').toLowerCase();
        const abv  = getNormalizedABV(d.abv);
        const vol  = Number(d.volume)||0;
        const dt   = new Date(d.time);
        const h=dt.getHours(), min=dt.getMinutes(), mo=dt.getMonth(), dy=dt.getDate();

        drinkCount++;  runVolMl += vol; runPAMl += vol * (abv / 100);
        
        if (drinkCount===1)    stamp('first_blood',     d.time);
        if (drinkCount===100)  stamp('century',         d.time);
        if (drinkCount===500)  stamp('half_millennium', d.time);
        if (drinkCount===777)  stamp('unicorn',         d.time);
        if (drinkCount===1000) stamp('millennium',      d.time);
        if (runVolMl>=100000)  stamp('volume_100l',     d.time);
        
        if (runVolMl >= 200000) stamp('alchemist_legacy', d.time);
        if (runPAMl >= 15000) stamp('purest_sovereign', d.time);
        
        uniqueNames.add(name.trim());
        if (uniqueNames.size===50) stamp('the_librarian', d.time);

        if (vol>0&&vol<100) { featherCount++; if(featherCount===10) stamp('the_feather', d.time); }

        if (name.includes('fino')) { finoCount++; if(finoCount===200) stamp('fino_fiend', d.time); }

        if (beerKeywords.some(k=>name.includes(k))) {
            beerCount++;
            beerBrands.add(name.trim());
            if(beerCount===1000)     stamp('human_keg',    d.time);
            if(beerBrands.size===10) stamp('beer_tourist', d.time);
        }
        if (wineKeywords.some(k=>name.includes(k))) {
            wineCount++;
            if(wineCount===100) stamp('sommelier',    d.time);
            if(wineCount===500) stamp('the_vineyard', d.time);
        }
        if (spiritKeywords.some(k=>name.includes(k))) {
            spiritVol+=vol;
            if(spiritVol>=5000)  stamp('spirit_master',      d.time);
            if(spiritVol>=10000) stamp('grand_spirit_master', d.time);
            if(spiritVol>=25000) stamp('blood_of_alcohol',    d.time);
        }
        if (hardLiquorKeywords.some(k=>name.includes(k))) hardLCount++;
        if (softLiquorKeywords.some(k=>name.includes(k))) softLCount++;
        if (shotKeywords.some(k=>name.includes(k)))       shotLCount++;
        if (needs.has('the_chimera')&&beerCount>=100&&wineCount>=100&&hardLCount>=100&&softLCount>=100&&shotLCount>=100)
            stamp('the_chimera', d.time);

        if (cocktailKeywords.some(k=>name.includes(k))) {
            cocktailCount++;
            if(cocktailCount===10) stamp('cocktail_hour', d.time);
        }

        if (d.food===true)  { foodOnCount++;  if(foodOnCount===50)  stamp('padded_stomach',d.time); if(foodOnCount===500) stamp('resp_psychopath',d.time); }
        if (d.food===false||d.food===undefined) { foodOffCount++; if(foodOffCount===500) stamp('the_masochist',d.time); }

        if (abv>=80)                           stamp('heavyweight',      d.time);
        if (abv>66.6)                          stamp('devils_share',     d.time);
        if (abv>0&&abv<5)                      stamp('hydration_station',d.time);
        if (Math.abs(abv-6.9)<0.01||vol===69)  stamp('nice',            d.time);
        if (vol>=1000)                         stamp('lord_of_jug',      d.time);

        if (h>=5&&h<7)  stamp('night_owl',     d.time);
        if (h>=7&&h<8)  stamp('early_bird',    d.time);
        if (h===3&&min===0) stamp('witching_hour', d.time);
        if ((mo===11&&dy===31&&h===23&&min>=50)||(mo===0&&dy===1&&h===0)) stamp('new_years', d.time);
        if (h<10&&spiritKeywords.some(k=>name.includes(k))) stamp('mata_bicho', d.time);
        if (mo===5&&(dy===12||dy===23)) stamp('santos_populares', d.time);

        if (dt.getDay()===1) {
            mondaySet.add(getAdjustedDate(dt).toDateString());
            if(mondaySet.size===5) stamp('case_of_mondays', d.time);
        }
    }

    if (needs.has('the_polyglot')) {
        const mt = {};
        for (const d of chronoDrinks) {
            const dt = new Date(d.time);
            const adjDate = getAdjustedDate(dt);
            const mk = `${adjDate.getFullYear()}-${adjDate.getMonth()}`;
            if (!mt[mk]) mt[mk] = new Set();
            const n = (d.drinkName||'').toLowerCase();
            if (beerKeywords.some(k=>n.includes(k))) mt[mk].add('b');
            if (wineKeywords.some(k=>n.includes(k))) mt[mk].add('w');
            if (hardLiquorKeywords.some(k=>n.includes(k))) mt[mk].add('hl');
            if (softLiquorKeywords.some(k=>n.includes(k))) mt[mk].add('sl');
            if (shotKeywords.some(k=>n.includes(k))) mt[mk].add('sh');
            if (cocktailKeywords.some(k=>n.includes(k))) mt[mk].add('co');
            if (ciderKeywords.some(k=>n.includes(k))) mt[mk].add('ci');
            if (mt[mk].size === 7) { stamp('the_polyglot', d.time); break; }
        }
    }

    if (needs.has('juice_box')) {
        let run=0;
        for (const d of chronoDrinks) {
            const abv=getNormalizedABV(d.abv);
            if(abv>0&&abv<10){run++;if(run>=5){stamp('juice_box',d.time);break;}}else run=0;
        }
    }
    if (needs.has('speedrunner'))
        for(let i=0;i<=chronoDrinks.length-3;i++)
            if(chronoDrinks[i+2].time-chronoDrinks[i].time<=5*60*1000){stamp('speedrunner',chronoDrinks[i+2].time);break;}
    if (needs.has('the_surge'))
        for(let i=0;i<=chronoDrinks.length-20;i++)
            if(chronoDrinks[i+19].time-chronoDrinks[i].time<=2*3600000){stamp('the_surge',chronoDrinks[i+19].time);break;}
    if (needs.has('molhar_pes')) {
        const bo=chronoDrinks.filter(d=>beerKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k)));
        for(let i=0;i<bo.length;i++){
            let vol=0,lj=i;
            for(let j=i;j<bo.length;j++){if(bo[j].time-bo[i].time<=30*60*1000){vol+=Number(bo[j].volume)||0;lj=j;}else break;}
            if(vol>=3000&&(bo[lj].time-bo[i].time)>=10*60*1000){stamp('molhar_pes',bo[lj].time);break;}
        }
    }
    if (needs.has('tactical_reset'))
        for(let i=0;i<chronoDrinks.length-1;i++){
            const a=new Date(chronoDrinks[i].time),b=new Date(chronoDrinks[i+1].time);
            if(a.getHours()===23&&a.getMinutes()>=30&&b.getHours()===0&&b.getMinutes()>=1&&b.getMinutes()<=30)
                {stamp('tactical_reset',chronoDrinks[i+1].time);break;}
        }

    const dayGroups={};
    chronoDrinks.forEach(d=>{
        const key=getAdjustedDate(new Date(d.time)).toDateString();
        if(!dayGroups[key]) dayGroups[key]=[];
        dayGroups[key].push(d);
    });
    const sortedDayKeys=Object.keys(dayGroups).sort((a,b)=>new Date(a)-new Date(b));

    let streakLen=1, prevDayDate=null, prevDrinkTime=null, maxDryDays=0;
    const uniqueDateSet=new Set(), calDayMap={}, yearGroups={};
    const dailyPeakBAC={};
    const mDays={}, mLastDrink={}, mVols={}, mLastT={};
    const anDays={}, sigDaysMap={};

    for (const key of sortedDayKeys) {
        const dayDrinks=dayGroups[key].sort((a,b)=>a.time-b.time);
        const adjDate=getAdjustedDate(new Date(dayDrinks[0].time));
        const dayDate=new Date(key), yr=adjDate.getFullYear();

        if (prevDayDate!==null) {
            const diff=Math.round((dayDate-prevDayDate)/86400000);
            if(diff===1){streakLen++;const last=dayDrinks[dayDrinks.length-1].time;if(streakLen>=3)stamp('on_fire',last);if(streakLen>=7)stamp('bender',last);if(streakLen>=14)stamp('the_zombie',last);}
            else streakLen=1;
            const gap=(dayDrinks[0].time-prevDrinkTime)/(1000*3600*24);
            if(gap>maxDryDays){maxDryDays=gap;if(maxDryDays>=14)stamp('the_camel',dayDrinks[0].time);if(maxDryDays>=30)stamp('the_oasis',dayDrinks[0].time);}
        }
        prevDayDate=dayDate; prevDrinkTime=dayDrinks[dayDrinks.length-1].time;

        uniqueDateSet.add(key); if(uniqueDateSet.size===365)stamp('club_365',dayDrinks[0].time);
        const calKey=`${adjDate.getMonth()}-${adjDate.getDate()}`;
        calDayMap[calKey]=(calDayMap[calKey]||0)+1;
        if(Object.keys(calDayMap).length===365)stamp('master_365',dayDrinks[0].time);
        if(needs.has('here_we_go_again')&&Object.keys(calDayMap).length>=365&&Object.values(calDayMap).every(c=>c>=2))stamp('here_we_go_again',dayDrinks[0].time);

        if(!yearGroups[yr]) yearGroups[yr]=[];
        yearGroups[yr].push(adjDate);
        if(needs.has('holiday_hat_trick')){
            const y=yearGroups[yr];
            if(y.some(d=>d.getMonth()===11&&d.getDate()===24)&&y.some(d=>d.getMonth()===11&&d.getDate()===25)&&y.some(d=>d.getMonth()===11&&d.getDate()===31))
                stamp('holiday_hat_trick',dayDrinks[dayDrinks.length-1].time);
        }

        if(dayDrinks.length>1){const times=dayDrinks.map(d=>d.time);const spanH=(Math.max(...times)-Math.min(...times))/3600000;if(spanH>=12)stamp('marathon',dayDrinks[dayDrinks.length-1].time);if(spanH>=18)stamp('the_vampire',dayDrinks[dayDrinks.length-1].time);}
        if(dayDrinks.length===1){const h2=new Date(dayDrinks[0].time).getHours();if(h2>=22&&h2<=23)stamp('nightcap',dayDrinks[0].time);}

        const hasB=dayDrinks.some(d=>beerKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k)));
        const hasW=dayDrinks.some(d=>wineKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k)));
        const hasSp=dayDrinks.some(d=>spiritKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k)));
        const hasHrd=dayDrinks.some(d=>hardLiquorKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k)));
        const hasSft=dayDrinks.some(d=>softLiquorKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k)));
        const hasSht=dayDrinks.some(d=>shotKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k))||(Number(d.volume)>0&&Number(d.volume)<=50));
        if(hasB&&hasW&&hasSp)stamp('the_mixer',dayDrinks[dayDrinks.length-1].time);
        if(hasB&&hasW&&hasHrd&&hasSft&&hasSht)stamp('the_mixologist',dayDrinks[dayDrinks.length-1].time);

        const dayBeerVol=dayDrinks.filter(d=>beerKeywords.some(k=>(d.drinkName||'').toLowerCase().includes(k))).reduce((s,d)=>s+(Number(d.volume)||0),0);
        if(dayBeerVol===1000)stamp('swiss_precision',dayDrinks[dayDrinks.length-1].time);
        const totalVol=dayDrinks.reduce((s,d)=>s+(Number(d.volume)||0),0);
        if(totalVol>=5000&&!dayDrinks.some(d=>d.food===true))stamp('risking_it',dayDrinks[dayDrinks.length-1].time);

        let consec=1;
        for(let i=1;i<dayDrinks.length;i++){
            const p=dayDrinks[i-1],c=dayDrinks[i];
            if((p.drinkName||'').toLowerCase()===(c.drinkName||'').toLowerCase()&&Number(p.volume)===Number(c.volume)&&getNormalizedABV(p.abv)===getNormalizedABV(c.abv))
                {consec++;if(consec>=2)stamp('back_to_back',c.time);if(consec>=5)stamp('deja_vu',c.time);}
            else consec=1;
        }

        let simBac=0,lastT=dayDrinks[0].time,peakBac=0;
        for(const d of dayDrinks){
            const hrs=(d.time-lastT)/3600000;simBac-=hrs*metabolism;if(simBac<0)simBac=0;
            simBac+=(Number(d.volume)||0)*(getNormalizedABV(d.abv)/100)*0.789*bacMult;
            if(simBac>peakBac)peakBac=simBac;lastT=d.time;
        }
        dailyPeakBAC[key]=peakBac;
        if(peakBac>=2.5)stamp('the_balloon',dayDrinks[dayDrinks.length-1].time);

        if(needs.has('unholy_sunday')&&adjDate.getDay()===0){
            const bn=dayDrinks.filter(d=>new Date(d.time).getHours()<12);
            if(bn.length>=10)stamp('unholy_sunday',bn[9].time);
        }

        const mKey=`${yr}-${adjDate.getMonth()}`;
        if(!mDays[mKey]) mDays[mKey]=new Set();
        mDays[mKey].add(adjDate.getDate());
        mLastDrink[mKey]=dayDrinks[dayDrinks.length-1].time;
        mVols[mKey]=(mVols[mKey]||0)+dayDrinks.reduce((s,d)=>s+(Number(d.volume)||0),0);
        mLastT[mKey]=dayDrinks[dayDrinks.length-1].time;

        dayDrinks.forEach(d=>{
            const h3=new Date(d.time).getHours();
            if(!anDays[key])anDays[key]={pm:null,am:null};
            if(h3>=0&&h3<7&&!anDays[key].pm)anDays[key].pm=d.time;
            if(h3>=7&&h3<9&&!anDays[key].am)anDays[key].am=d.time;
        });
        if(anDays[key]&&anDays[key].pm&&anDays[key].am)stamp('the_all_nighter',Math.max(anDays[key].pm,anDays[key].am));

        dayDrinks.forEach(d=>{
            const sig=`${(d.drinkName||'').trim().toLowerCase()}_${Number(d.volume)}_${getNormalizedABV(d.abv)}`;
            if(!sigDaysMap[sig])sigDaysMap[sig]=[];
            if(!sigDaysMap[sig].includes(key))sigDaysMap[sig].push(key);
        });
    }

    if (needs.has('perpetual_motion')) {
        let pStreak = 1, pPrevD = null;
        const spm = {};
        for (const key of sortedDayKeys) {
            const dDate = new Date(key);
            const mk = `${dDate.getFullYear()}-${dDate.getMonth()}`;
            if (!spm[mk]) spm[mk] = 0;
            if (pPrevD !== null) {
                if (Math.round((dDate-pPrevD)/86400000) === 1) {
                    pStreak++;
                    if (pStreak === 3) {
                        spm[mk]++;
                        if (spm[mk] >= 5) { stamp('perpetual_motion', dayGroups[key][dayGroups[key].length-1].time); break; }
                    }
                } else {
                    pStreak = 1;
                }
            }
            pPrevD = dDate;
        }
    }

    if (needs.has('the_metronome')) {
        let mStreak = 1, day1Vol = 0, mPrevD = null;
        for (const key of sortedDayKeys) {
            const v = dayGroups[key].reduce((s,d)=>s+(Number(d.volume)||0), 0);
            const dDate = new Date(key);
            if (mPrevD !== null && Math.round((dDate-mPrevD)/86400000) === 1) {
                if (v >= day1Vol * 0.8 && v <= day1Vol * 1.2) {
                    mStreak++;
                    if (mStreak >= 10) { stamp('the_metronome', dayGroups[key][dayGroups[key].length-1].time); break; }
                } else {
                    mStreak = 1;
                    day1Vol = v;
                }
            } else {
                mStreak = 1;
                day1Vol = v;
            }
            mPrevD = dDate;
        }
    }

    if(needs.has('the_regular')){
        outer2: for(const sig in sigDaysMap){
            const days=sigDaysMap[sig].map(s=>new Date(s)).sort((a,b)=>a-b);
            let streak=1;
            for(let i=1;i<days.length;i++){
                const diff=Math.round((days[i]-days[i-1])/86400000);
                if(diff===1){streak++;if(streak>=5){const ds=days[i].toDateString();const dd=dayGroups[ds];if(dd)stamp('the_regular',dd[dd.length-1].time);break outer2;}}
                else streak=1;
            }
        }
    }

    if(prevDrinkTime){const cg=(Date.now()-prevDrinkTime)/(1000*3600*24);if(cg>=14)stamp('the_camel',prevDrinkTime+14*86400000);if(cg>=30)stamp('the_oasis',prevDrinkTime+30*86400000);}

    if(needs.has('hangover_killer'))
        for(const d of chronoDrinks){
            const dt2=new Date(d.time),h4=dt2.getHours();
            if(h4>=7&&h4<11){const adj2=getAdjustedDate(dt2),prev2=new Date(adj2);prev2.setDate(prev2.getDate()-1);if((dailyPeakBAC[prev2.toDateString()]||0)>1.5){stamp('hangover_killer',d.time);break;}}
        }

    if(needs.has('weekender'))
        for(const key of sortedDayKeys){
            const adj3=getAdjustedDate(new Date(key));
            if(adj3.getDay()===0){const sat=new Date(adj3);sat.setDate(sat.getDate()-1);const fri=new Date(adj3);fri.setDate(fri.getDate()-2);if(sortedDayKeys.includes(sat.toDateString())&&sortedDayKeys.includes(fri.toDateString())){stamp('weekender',dayGroups[key][dayGroups[key].length-1].time);break;}}
        }

    if(needs.has('the_strategist')){
        const curMK=`${getAdjustedDate(new Date()).getFullYear()}-${getAdjustedDate(new Date()).getMonth()}`;
        const mC={};
        for(const d of chronoDrinks){const adj=getAdjustedDate(new Date(d.time));const mk=`${adj.getFullYear()}-${adj.getMonth()}`;if(mk===curMK)continue;mC[mk]=(mC[mk]||0)+1;if(mC[mk]===69){stamp('the_strategist',d.time);break;}}
    }

    if(needs.has('full_month')){
        const todayA=getAdjustedDate(new Date());
        const curMK=`${todayA.getFullYear()}-${todayA.getMonth()}`;
        for(const mk of Object.keys(mDays).filter(k=>k!==curMK).sort()){
            const[yr2,mo2]=mk.split('-').map(Number);
            const dim=new Date(yr2,mo2+1,0).getDate();
            if(mDays[mk].size===dim){stamp('full_month',mLastDrink[mk]);break;}
        }
    }

    if(needs.has('sobriety_arc')){
        const todayA2=getAdjustedDate(new Date());
        const curMK2=`${todayA2.getFullYear()}-${String(todayA2.getMonth()).padStart(2,'0')}`;
        const sortedMK=Object.keys(mVols).map(k=>`${k.split('-')[0]}-${String(k.split('-')[1]).padStart(2,'0')}`).filter(k=>k!==curMK2).sort();
        for(let i=2;i<sortedMK.length;i++){
            const origKey=(mk)=>mk.replace(/^(\d+)-0*(\d+)$/,'$1-$2');
            const v0=mVols[origKey(sortedMK[i-2])],v1=mVols[origKey(sortedMK[i-1])],v2=mVols[origKey(sortedMK[i])];
            const d0=new Date(sortedMK[i-2]+'-01'),d1=new Date(sortedMK[i-1]+'-01'),d2=new Date(sortedMK[i]+'-01');
            const g01=(d1-d0)/(30*86400000),g12=(d2-d1)/(30*86400000);
            if(v0&&v1&&v2&&g01>0.8&&g01<1.2&&g12>0.8&&g12<1.2&&v1<v0&&v2<v1){stamp('sobriety_arc',mLastT[origKey(sortedMK[i])]);break;}
        }
    }

    if(needs.has('four_seasons')){
        const sdMap={spring:[2,1],summer:[5,1],autumn:[8,1],winter:[11,1]};
        const yrS={},yrST={};
        for(const d of chronoDrinks){
            const adj=getAdjustedDate(new Date(d.time));const yr2=adj.getFullYear();
            for(const[s,[sm,sd]] of Object.entries(sdMap)){
                if(adj.getMonth()===sm&&adj.getDate()===sd){if(!yrS[yr2]){yrS[yr2]=new Set();yrST[yr2]={};}if(!yrS[yr2].has(s)){yrS[yr2].add(s);yrST[yr2][s]=d.time;}}
            }
        }
        for(const yr2 in yrS)if(yrS[yr2].size===4){stamp('four_seasons',Math.max(...Object.values(yrST[yr2])));break;}
    }

    if(needs.has('the_comeback')){
        let prevT=null;
        for(const d of chronoDrinks){
            if(prevT!==null&&(d.time-prevT)/(1000*3600*24)>=14){
                const retKey=getAdjustedDate(new Date(d.time)).toDateString();
                const retDrinks=dayGroups[retKey]||[];
                if(retDrinks.length>=5){stamp('the_comeback',retDrinks[retDrinks.length-1].time);break;}
            }
            prevT=d.time;
        }
    }

    if(needs.has('the_coffin')){
        for(const key of sortedDayKeys){
            const dd=dayGroups[key].sort((a,b)=>a.time-b.time);
            let sim=0,lT=dd[0].time,hS=null,mxD=0;
            for(const d of dd){
                const hrs=(d.time-lT)/3600000;sim-=hrs*metabolism;if(sim<0)sim=0;
                if(sim<1.5&&hS!==null){const dT=lT+((sim+hrs*metabolism-1.5)/metabolism)*3600000;const dur=dT-hS;if(dur>mxD)mxD=dur;hS=null;}
                sim+=(Number(d.volume)||0)*(getNormalizedABV(d.abv)/100)*0.789*bacMult;
                if(sim>=1.5&&hS===null)hS=d.time;lT=d.time;
            }
            if(hS!==null){const dT=lT+((sim-1.5)/metabolism)*3600000;const dur=dT-hS;if(dur>mxD)mxD=dur;}
            if(mxD>=12*3600000){stamp('the_coffin',dd[0].time+12*3600000);break;}
        }
    }

    const filled={};
    needsDate.forEach(id=>{if(dates[id])filled[id]=dates[id];});
    return Object.keys(filled).length>0 ? dates : null;
}

export async function triggerFalseStartBadge() {
    if (!currentProfile || !auth.currentUser) return;
    const unlocked = currentProfile.unlockedBadges || [];
    if (!unlocked.includes('false_start')) {
        unlocked.push('false_start');
        currentProfile.unlockedBadges = unlocked;
        if(onProfileUpdated) onProfileUpdated(currentProfile);
        await saveUserProfile(auth.currentUser.uid, { unlockedBadges: unlocked });
        
        const activeFilterBtn = document.querySelector('.rarity-filter-btn.active');
        const currentFilter = activeFilterBtn ? activeFilterBtn.dataset.filter : 'all';
        renderBadgeGrid(currentFilter);
        
        const config = BADGES_CONFIG.find(b => b.id === 'false_start');
        if(config) showToast(config);
    }
}

export function checkBadges(drinks) {
    if(!currentProfile) return;
    currentDrinks = drinks; 
    
    // --- SANITIZATION JANITOR ---
    const rawOldUnlocked = currentProfile.unlockedBadges || [];
    const oldUnlocked = [...new Set(rawOldUnlocked)];
    const hadDuplicates = rawOldUnlocked.length !== oldUnlocked.length;
    
    let newUnlocked = []; 

    const grant = (id) => {
        if (!newUnlocked.includes(id)) {
            newUnlocked.push(id);
        }
    };

    if (oldUnlocked.includes('perfectly_balanced')) grant('perfectly_balanced');
    if (oldUnlocked.includes('false_start')) grant('false_start');

    const totalVol = drinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
    const totalPA = drinks.reduce((acc, d) => acc + (Number(d.volume) || 0) * (getNormalizedABV(d.abv) / 100), 0);
    
    if (totalVol >= 200000) grant('alchemist_legacy');
    if (totalPA >= 15000) grant('purest_sovereign');

    if (drinks.length >= 1) grant('first_blood');
    if (drinks.length >= 100) grant('century');
    if (drinks.length >= 500) grant('half_millennium');
    if (drinks.length >= 777) grant('unicorn');
    if (drinks.length >= 1000) grant('millennium');
    
    const uniqueNames = new Set(drinks.map(d => (d.drinkName || "").trim().toLowerCase()));
    if (uniqueNames.size >= 50) grant('the_librarian');

    const featherCount = drinks.filter(d => Number(d.volume) > 0 && Number(d.volume) < 100).length;
    if (featherCount >= 10) grant('the_feather');

    const finoCount = drinks.filter(d => d.drinkName.toLowerCase().includes('fino')).length;
    if (finoCount >= 200) grant('fino_fiend');
    
    const beerCount = drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    if (beerCount >= 1000) grant('human_keg');

    const wineCount = drinks.filter(d => wineKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    if (wineCount >= 100) grant('sommelier');
    if (wineCount >= 500) grant('the_vineyard');

    if (drinks.some(d => getNormalizedABV(d.abv) >= 80 || (d.drinkName || "").toLowerCase().includes('4 absintos'))) grant('heavyweight');
    if (drinks.some(d => getNormalizedABV(d.abv) > 66.6)) grant('devils_share');
    if (drinks.some(d => getNormalizedABV(d.abv) > 0 && getNormalizedABV(d.abv) < 5)) grant('hydration_station');
    if (drinks.some(d => Math.abs(getNormalizedABV(d.abv) - 6.9) < 0.01 || Number(d.volume) === 69)) grant('nice');

    if (!newUnlocked.includes('perfectly_balanced')) {
        if (totalVol > 0) {
            const beerV = drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            const wineSpiritV = drinks.filter(d => [...wineKeywords, ...spiritKeywords].some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            if (beerV === (totalVol / 2) && wineSpiritV === (totalV / 2)) grant('perfectly_balanced');
        }
    }

    const localDrinks = drinks.filter(d => spiritKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
    const localVol = localDrinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
    if (localVol >= 5000) grant('spirit_master');  
    if (localVol >= 10000) grant('grand_spirit_master'); 
    if (localVol >= 25000) grant('blood_of_alcohol');

    drinks.forEach(d => {
        const date = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        const m = date.getMonth(), dy = date.getDate(), h = date.getHours(), min = date.getMinutes();
        
        if (h >= 5 && h < 7) grant('night_owl');
        if (h >= 7 && h < 8) grant('early_bird');
        if (h === 4 && min === 4) grant('the_error');
        if (h === 3 && min === 0) grant('witching_hour');
        if ((m === 11 && dy === 31 && h === 23 && min >= 50) || (m === 0 && dy === 1 && h === 0)) grant('new_years');
        if (h < 10 && spiritKeywords.some(k => d.drinkName.toLowerCase().includes(k))) grant('mata_bicho');
    });

    const chronoDrinks = [...drinks].map(d => ({...d, time: (d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime()})).sort((a,b) => a.time - b.time);
    
    const curMonthKey = `${getAdjustedDate(new Date()).getFullYear()}-${getAdjustedDate(new Date()).getMonth()}`;
    const polyglotTypes = new Set();

    let currentJuiceBox = 0;
    for(let i = 0; i < chronoDrinks.length; i++) {
        const d = chronoDrinks[i];
        
        const abv = getNormalizedABV(d.abv);
        if (abv > 0 && abv < 10) {
            currentJuiceBox++;
            if (currentJuiceBox >= 5) grant('juice_box');
        } else {
            currentJuiceBox = 0;
        }

        const dTime = new Date(d.time);
        const h = dTime.getHours(), m = dTime.getMinutes();
        if (h === 23 && m >= 30) {
            if (i + 1 < chronoDrinks.length) {
                const nextD = chronoDrinks[i+1];
                const nextTime = new Date(nextD.time);
                const nextH = nextTime.getHours(), nextM = nextTime.getMinutes();
                if (nextH === 0 && nextM >= 1 && nextM <= 30 && (nextD.time - d.time <= 2 * 60 * 60 * 1000)) {
                    grant('tactical_reset');
                }
            }
        }

        if (i <= chronoDrinks.length - 3 && chronoDrinks[i+2].time - chronoDrinks[i].time <= 5 * 60 * 1000) grant('speedrunner');
        if (i <= chronoDrinks.length - 20 && chronoDrinks[i+19].time - chronoDrinks[i].time <= 2 * 60 * 60 * 1000) grant('the_surge');

        const adj = getAdjustedDate(dTime);
        if (`${adj.getFullYear()}-${adj.getMonth()}` === curMonthKey) {
            const n = (d.drinkName||'').toLowerCase();
            if (beerKeywords.some(k=>n.includes(k))) polyglotTypes.add('Beer');
            if (wineKeywords.some(k=>n.includes(k))) polyglotTypes.add('Wine');
            if (hardLiquorKeywords.some(k=>n.includes(k))) polyglotTypes.add('HardLiquor');
            if (softLiquorKeywords.some(k=>n.includes(k))) polyglotTypes.add('SoftLiquor');
            if (shotKeywords.some(k=>n.includes(k))) polyglotTypes.add('Shot');
            if (cocktailKeywords.some(k=>n.includes(k))) polyglotTypes.add('Cocktail');
            if (ciderKeywords.some(k=>n.includes(k))) polyglotTypes.add('Cider');
        }
    }

    if (polyglotTypes.size >= 7) grant('the_polyglot');

    if (!newUnlocked.includes('the_coffin')) {
        const weight     = currentProfile.weight     || 75;
        const sex        = currentProfile.sex        || 'male';
        const age        = currentProfile.age        || 30;
        const height     = currentProfile.height     || 180;
        const metabolism = (currentProfile.metabolism || 0.015) * 10;
        let tbw = sex === 'male'
            ? 2.447 - (0.09156 * age) + (0.1074 * height) + (0.3362 * weight)
            : -2.097 + (0.1069 * height) + (0.2466 * weight);
        if (tbw <= 0) tbw = 40;
        const bacMultiplier = 0.8 / (tbw * 1.055);

        const coffinDayGroups = {};
        chronoDrinks.forEach(d => {
            const key = getAdjustedDate(new Date(d.time)).toDateString();
            if (!coffinDayGroups[key]) coffinDayGroups[key] = [];
            coffinDayGroups[key].push(d);
        });

        let coffinUnlocked = false;
        for (const key in coffinDayGroups) {
            if (coffinUnlocked) break;
            const dayDrinks = coffinDayGroups[key].sort((a, b) => a.time - b.time);

            let simBac      = 0;
            let lastTime    = dayDrinks[0].time;
            let highBacStart = null;
            let maxDuration  = 0;

            for (const d of dayDrinks) {
                const hoursPassed = (d.time - lastTime) / (1000 * 60 * 60);
                simBac -= hoursPassed * metabolism;
                if (simBac < 0) simBac = 0;

                if (simBac < 1.5 && highBacStart !== null) {
                    const prevBac    = simBac + (hoursPassed * metabolism);
                    const hoursToDrop = (prevBac - 1.5) / metabolism;
                    const dropTime   = lastTime + (hoursToDrop * 60 * 60 * 1000);
                    const duration   = dropTime - highBacStart;
                    if (duration > maxDuration) maxDuration = duration;
                    highBacStart = null;
                }

                const alcGrams = (Number(d.volume) || 0) * (getNormalizedABV(d.abv) / 100) * 0.789;
                simBac += alcGrams * bacMultiplier;

                if (simBac >= 1.5 && highBacStart === null) {
                    highBacStart = d.time;
                }
                lastTime = d.time;
            }

            if (highBacStart !== null) {
                const isToday = key === getAdjustedDate(new Date()).toDateString();
                let duration;
                if (isToday) {
                    const hoursPassed    = (Date.now() - lastTime) / (1000 * 60 * 60);
                    const currentLiveBac = simBac - (hoursPassed * metabolism);
                    if (currentLiveBac >= 1.5) {
                        duration = Date.now() - highBacStart;
                    } else {
                        const hoursToDrop = (simBac - 1.5) / metabolism;
                        const dropTime    = lastTime + (hoursToDrop * 60 * 60 * 1000);
                        duration = dropTime - highBacStart;
                    }
                } else {
                    const hoursToDrop = (simBac - 1.5) / metabolism;
                    const dropTime    = lastTime + (hoursToDrop * 60 * 60 * 1000);
                    duration = dropTime - highBacStart;
                }
                if (duration > maxDuration) maxDuration = duration;
            }

            if (maxDuration >= 12 * 60 * 60 * 1000) {
                coffinUnlocked = true;
            }
        }
        if (coffinUnlocked) grant('the_coffin');
    }

    const hardLCount = drinks.filter(d => hardLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    const softLCount = drinks.filter(d => softLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    const shotLCount = drinks.filter(d => shotKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    if (beerCount >= 100 && wineCount >= 100 && hardLCount >= 100 && softLCount >= 100 && shotLCount >= 100) grant('the_chimera');

    const foodOffCount = drinks.filter(d => d.food === false || d.food === undefined).length;
    const foodOnCount = drinks.filter(d => d.food === true).length;
    if (foodOffCount >= 500) grant('the_masochist');
    if (foodOnCount >= 500) grant('resp_psychopath');

    const beerDrinksOnly = chronoDrinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
    const MIN_SPREAD_MS  = 10 * 60 * 1000; 
    
    for (let i = 0; i < beerDrinksOnly.length; i++) {
        let windowVol = 0;
        let lastJ = i;
        for (let j = i; j < beerDrinksOnly.length; j++) {
            if (beerDrinksOnly[j].time - beerDrinksOnly[i].time <= 30 * 60 * 1000) {
                windowVol += Number(beerDrinksOnly[j].volume) || 0;
                lastJ = j;
            } else break;
        }
        const actualSpread = beerDrinksOnly[lastJ].time - beerDrinksOnly[i].time;
        if (windowVol >= 3000 && actualSpread >= MIN_SPREAD_MS) {
            grant('molhar_pes');
            break;
        }
    }

    const dailyBACs = getDailyPeakBACs(drinks, currentProfile);
    drinks.forEach(d => {
        const date = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        const h = date.getHours();
        if (h >= 7 && h < 11) {
            const adjDate = getAdjustedDate(date);
            const prevDate = new Date(adjDate);
            prevDate.setDate(prevDate.getDate() - 1);
            if (dailyBACs[prevDate.toDateString()] > 1.5) grant('hangover_killer');
        }
    });

    const adjustedDates = drinks.map(d => getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)));
    const sundayDates = adjustedDates.filter(d => d.getDay() === 0);
    for (let sun of sundayDates) {
        const sat = new Date(sun); sat.setDate(sat.getDate() - 1);
        const fri = new Date(sun); fri.setDate(fri.getDate() - 2);
        const hasSat = adjustedDates.some(d => d.toDateString() === sat.toDateString());
        const hasFri = adjustedDates.some(d => d.toDateString() === fri.toDateString());
        if (hasSat && hasFri) { grant('weekender'); break; }
    }

    const dayGroups = {};
    const uniqueDateStrings = new Set();
    const uniqueCalendarDays = new Set();
    const calendarDayCounts = {};
    const yearGroups = {};
    const monthCounts = {};
    
    drinks.forEach(d => {
        const dateObj = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        const adjDate = getAdjustedDate(dateObj);
        
        uniqueDateStrings.add(adjDate.toDateString());
        uniqueCalendarDays.add(`${adjDate.getMonth()}-${adjDate.getDate()}`);
        
        const calKey = `${adjDate.getMonth()}-${adjDate.getDate()}`;
        calendarDayCounts[calKey] = (calendarDayCounts[calKey] || 0) + 1;
        
        const mKey = `${adjDate.getFullYear()}-${adjDate.getMonth()}`;
        monthCounts[mKey] = (monthCounts[mKey] || 0) + 1;

        if(!dayGroups[adjDate.toDateString()]) dayGroups[adjDate.toDateString()] = [];
        dayGroups[adjDate.toDateString()].push({...d, time: dateObj.getTime()});

        if(!yearGroups[adjDate.getFullYear()]) yearGroups[adjDate.getFullYear()] = [];
        yearGroups[adjDate.getFullYear()].push(dateObj);
    });

    if (uniqueDateStrings.size >= 365) grant('club_365');
    if (uniqueCalendarDays.size >= 365) grant('master_365');
    
    if (Object.keys(calendarDayCounts).length >= 365 && Object.values(calendarDayCounts).every(c => c >= 2)) {
        grant('here_we_go_again');
    }
    
    if (Math.max(0, ...Object.values(monthCounts)) >= 100) grant('month_rush');

    const currentMonthKey2 = `${getAdjustedDate(new Date()).getFullYear()}-${getAdjustedDate(new Date()).getMonth()}`;
    for (let key in monthCounts) {
        if (key !== currentMonthKey2 && monthCounts[key] === 69) {
            grant('the_strategist');
            break;
        }
    }

    for (let year in yearGroups) {
        const hasEve = yearGroups[year].some(d => d.getMonth() === 11 && d.getDate() === 24);
        const hasDay = yearGroups[year].some(d => d.getMonth() === 11 && d.getDate() === 25);
        const hasNYE = yearGroups[year].some(d => d.getMonth() === 11 && d.getDate() === 31);
        if(hasEve && hasDay && hasNYE) { grant('holiday_hat_trick'); break; }
    }

    const sortedDayKeys = Object.keys(dayGroups).sort((a,b)=>new Date(a)-new Date(b));

    let pStreak = 1, pPrevD = null;
    const spm = {};
    for (const key of sortedDayKeys) {
        const dDate = new Date(key);
        const mk = `${dDate.getFullYear()}-${dDate.getMonth()}`;
        if (!spm[mk]) spm[mk] = 0;
        if (pPrevD !== null) {
            if (Math.round((dDate-pPrevD)/86400000) === 1) {
                pStreak++;
                if (pStreak === 3) {
                    spm[mk]++;
                    if (spm[mk] >= 5) grant('perpetual_motion');
                }
            } else {
                pStreak = 1;
            }
        }
        pPrevD = dDate;
    }

    let mStreak = 1, day1Vol = 0, mPrevD = null;
    for (const key of sortedDayKeys) {
        const v = dayGroups[key].reduce((s,d)=>s+(Number(d.volume)||0), 0);
        const dDate = new Date(key);
        if (mPrevD !== null && Math.round((dDate-mPrevD)/86400000) === 1) {
            if (v >= day1Vol * 0.8 && v <= day1Vol * 1.2) {
                mStreak++;
                if (mStreak >= 10) grant('the_metronome');
            } else {
                mStreak = 1;
                day1Vol = v;
            }
        } else {
            mStreak = 1;
            day1Vol = v;
        }
        mPrevD = dDate;
    }

    for(let key in dayGroups) {
        const dayDrinks = dayGroups[key].sort((a,b) => a.time - b.time);
        
        if (dayDrinks.length === 1) {
            const h = new Date(dayDrinks[0].time).getHours();
            if (h >= 22 && h <= 23) grant('nightcap');
        }

        if(dayDrinks.length > 1) {
            const times = dayDrinks.map(d => d.time);
            const diffHours = (Math.max(...times) - Math.min(...times)) / (1000 * 60 * 60);
            if(diffHours >= 12) grant('marathon');
            if(diffHours >= 18) grant('the_vampire');
        }

        const hasB = dayDrinks.some(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
        const hasW = dayDrinks.some(d => wineKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
        const hasSpiritMaster = dayDrinks.some(d => spiritKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
        
        if(hasB && hasW && hasSpiritMaster) grant('the_mixer');

        const hasHard = dayDrinks.some(d => hardLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
        const hasSoft = dayDrinks.some(d => softLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
        const hasShot = dayDrinks.some(d => shotKeywords.some(k => d.drinkName.toLowerCase().includes(k)) || (Number(d.volume) > 0 && Number(d.volume) <= 50));
        
        if(hasB && hasW && hasHard && hasSoft && hasShot) grant('the_mixologist');

        const dayBeerVol = dayDrinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
        if(dayBeerVol === 1000) grant('swiss_precision');

        const totalVol = dayDrinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
        const usedFood = dayDrinks.some(d => d.food === true);
        if (totalVol >= 5000 && !usedFood) grant('risking_it');

        let consecutive = 1;
        for(let i = 1; i < dayDrinks.length; i++) {
            const prev = dayDrinks[i-1];
            const curr = dayDrinks[i];
            if (prev.drinkName.toLowerCase() === curr.drinkName.toLowerCase() &&
                Number(prev.volume) === Number(curr.volume) &&
                getNormalizedABV(prev.abv) === getNormalizedABV(curr.abv)) {
                consecutive++;
                if (consecutive >= 2) grant('back_to_back');
                if (consecutive >= 10) grant('deja_vu');
            } else {
                consecutive = 1;
            }
        }
    }

    if (!newUnlocked.includes('the_narcissus')) {
        const drinkSigs = {};
        drinks.forEach(d => {
            const date = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
            const sig = `${(d.drinkName||"").toLowerCase()}_${Number(d.volume)}_${getNormalizedABV(d.abv)}`;
            if(!drinkSigs[sig]) drinkSigs[sig] = [];
            drinkSigs[sig].push({
                day: getAdjustedDate(date).toDateString(),
                mins: date.getHours() * 60 + date.getMinutes()
            });
        });

        for(let sig in drinkSigs) {
            const logs = drinkSigs[sig];
            if (logs.length >= 10) {
                let achieved = false;
                for (let i=0; i<logs.length; i++) {
                    const targetMins = logs[i].mins;
                    const uniqueDays = new Set();
                    logs.forEach(log => {
                        let diff = Math.abs(log.mins - targetMins);
                        if (diff > 720) diff = 1440 - diff; 
                        if (diff <= 5) uniqueDays.add(log.day);
                    });
                    if (uniqueDays.size >= 10) {
                        grant('the_narcissus');
                        achieved = true;
                        break;
                    }
                }
                if (achieved) break;
            }
        }
    }

    const sortedDates = Array.from(uniqueDateStrings).map(dStr => new Date(dStr)).sort((a,b) => a - b);
    let currentStreak = 1; let maxStreak = 1;
    for(let i = 1; i < sortedDates.length; i++) {
        if(Math.round(Math.abs(sortedDates[i] - sortedDates[i-1]) / (1000 * 60 * 60 * 24)) === 1) {
            currentStreak++; maxStreak = Math.max(maxStreak, currentStreak);
        } else currentStreak = 1;
    }
    if (maxStreak >= 3) grant('on_fire');
    if (maxStreak >= 7) grant('bender');
    if (maxStreak >= 14) grant('the_zombie');

    const peaks = Object.values(dailyBACs);
    if (peaks.length > 0 && Math.max(...peaks) >= 2.5) grant('the_balloon');
    if (drinks.filter(d => d.food === true).length >= 50) grant('padded_stomach');
    if (drinks.some(d => (Number(d.volume) || 0) >= 1000)) grant('lord_of_jug');
    
    if (adjustedDates.some(d => d.getMonth() === 5 && (d.getDate() === 12 || d.getDate() === 23))) grant('santos_populares');

    const sundayMorningDrinks = drinks.filter(d => {
        const date = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        return date.getDay() === 0 && date.getHours() < 12;
    });
    const sundayCounts = {};
    sundayMorningDrinks.forEach(d => {
        const key = getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).toDateString();
        sundayCounts[key] = (sundayCounts[key] || 0) + 1;
    });
    if (Object.values(sundayCounts).some(count => count >= 10)) grant('unholy_sunday');

    let maxDryGap = 0;
    const allDrinksSorted = chronoDrinks; 
    for(let i = 1; i < allDrinksSorted.length; i++) {
        const t1 = allDrinksSorted[i-1].time;
        const t2 = allDrinksSorted[i].time;
        if ((t2 - t1) / (1000*3600*24) > maxDryGap) maxDryGap = (t2 - t1) / (1000*3600*24);
    }
    if (allDrinksSorted.length > 0) {
        const lastT = allDrinksSorted[allDrinksSorted.length-1].time;
        const currentGap = (new Date().getTime() - lastT) / (1000*3600*24);
        if (currentGap > maxDryGap) maxDryGap = currentGap;
    }
    if (maxDryGap >= 14) grant('the_camel');
    if (maxDryGap >= 30) grant('the_oasis');

    for (const key in dayGroups) {
        const totalVol2 = dayGroups[key].reduce((s, d) => s + (Number(d.volume) || 0), 0);
        if (totalVol2 > 7000) { grant('the_viking'); break; }
    }

    {
        const weekDayMap = {}; 
        drinks.forEach(d => {
            const dt  = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
            const adj = getAdjustedDate(dt);
            const day = adj.getDay(); 
            if (day >= 1 && day <= 5) {
                const jan1     = new Date(adj.getFullYear(), 0, 1);
                const weekNum  = Math.ceil(((adj - jan1) / 86400000 + jan1.getDay() + 1) / 7);
                const wKey     = `${adj.getFullYear()}-W${weekNum}`;
                if (!weekDayMap[wKey]) weekDayMap[wKey] = new Set();
                weekDayMap[wKey].add(day);
            }
        });
        if (Object.values(weekDayMap).some(s => s.size >= 5)) grant('honourable_student');
    }

    {
        const morningDayGroups = {};
        drinks.forEach(d => {
            const dt = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
            const h  = dt.getHours();
            if (h >= 6 && h < 9) {
                const key = getAdjustedDate(dt).toDateString();
                if (!morningDayGroups[key]) morningDayGroups[key] = [];
                morningDayGroups[key].push(d);
            }
        });
        for (const key in morningDayGroups) {
            const mg  = morningDayGroups[key];
            const hasB = mg.some(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
            const hasSp = mg.some(d => spiritKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
            if (hasB && hasSp) { grant('full_english'); break; }
        }
    }

    for (const key in dayGroups) {
        const hoursPresent = new Set(dayGroups[key].map(d => new Date(d.time).getHours()));
        if ([0, 1, 2, 3, 4].every(h => hoursPresent.has(h))) { grant('one_more_road'); break; }
    }

    {
        const weight5   = currentProfile.weight     || 75;
        const sex5      = currentProfile.sex        || 'male';
        const age5      = currentProfile.age        || 30;
        const height5   = currentProfile.height     || 180;
        const metab5    = (currentProfile.metabolism || 0.015) * 10;
        let tbw5 = sex5 === 'male'
            ? 2.447 - (0.09156*age5) + (0.1074*height5) + (0.3362*weight5)
            : -2.097 + (0.1069*height5) + (0.2466*weight5);
        if (tbw5 <= 0) tbw5 = 40;
        const bacM5 = 0.8 / (tbw5 * 1.055);

        outer500: for (const key in dayGroups) {
            const dd5 = dayGroups[key].sort((a, b) => a.time - b.time);
            let sim5 = 0, lastT5 = dd5[0].time;
            for (const d of dd5) {
                const hrs = (d.time - lastT5) / 3600000;
                sim5 -= hrs * metab5; if (sim5 < 0) sim5 = 0;
                sim5 += (Number(d.volume)||0) * (getNormalizedABV(d.abv)/100) * 0.789 * bacM5;
                if (sim5 >= 5.0) { grant('error_500'); break outer500; }
                lastT5 = d.time;
            }
        }
    }

    {
        const nightShiftHours = new Set([22, 23, 0, 1, 2, 3, 4, 5]);
        for (const key in dayGroups) {
            const hoursHit = new Set(dayGroups[key].map(d => new Date(d.time).getHours()));
            if ([...nightShiftHours].every(h => hoursHit.has(h))) { grant('the_night_shift'); break; }
        }
    }

    {
        const whiskeyKeywords = ['whisky', 'whiskey'];
        for (const key in dayGroups) {
            const dd = dayGroups[key].sort((a, b) => a.time - b.time);
            let run = 0;
            for (const d of dd) {
                const isWhiskyShot = whiskeyKeywords.some(k => d.drinkName.toLowerCase().includes(k))
                    && (shotKeywords.some(k => d.drinkName.toLowerCase().includes(k)) || (Number(d.volume) > 0 && Number(d.volume) <= 50));
                if (isWhiskyShot) { run++; if (run >= 4) { grant('russian_roulette'); break; } }
                else run = 0;
            }
            if (newUnlocked.includes('russian_roulette')) break;
        }
    }

    for (const key in dayGroups) {
        const dd = dayGroups[key].sort((a, b) => a.time - b.time);
        if (dd.length < 2) continue;
        for (let i = 0; i < dd.length - 1; i++) {
            const gap = (dd[i+1].time - dd[i].time) / 3600000;
            if (gap >= 4) { grant('tactical_retreat'); break; }
        }
        if (newUnlocked.includes('tactical_retreat')) break;
    }

    {
        const allHoursHit = new Set(chronoDrinks.map(d => new Date(d.time).getHours()));
        if (allHoursHit.size >= 24) grant('swiss_watch');
    }

    for (const key in dayGroups) {
        const wineVol = dayGroups[key]
            .filter(d => wineKeywords.some(k => d.drinkName.toLowerCase().includes(k)))
            .reduce((s, d) => s + (Number(d.volume) || 0), 0);
        if (wineVol === 1000) { grant('accidental_sommelier'); break; }
    }

    {
        const clockSigs = {};
        drinks.forEach(d => {
            const dt  = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
            const sig = `${(d.drinkName||'').toLowerCase().trim()}_${Number(d.volume)}_${getNormalizedABV(d.abv)}`;
            const dayKey = getAdjustedDate(dt).toDateString();
            const mins   = dt.getHours() * 60 + dt.getMinutes();
            if (!clockSigs[sig]) clockSigs[sig] = [];
            clockSigs[sig].push({ dayKey, mins, time: dt.getTime() });
        });

        outerClock: for (const sig in clockSigs) {
            const entries = clockSigs[sig].sort((a, b) => a.time - b.time);
            for (let i = 0; i < entries.length; i++) {
                const target = entries[i].mins;
                const matches = entries.filter(e => {
                    const diff = Math.abs(e.mins - target);
                    return Math.min(diff, 1440 - diff) <= 5;
                });
                if (matches.length < 3) continue;
                const days = [...new Set(matches.map(m => m.dayKey))]
                    .map(k => new Date(k)).sort((a, b) => a - b);
                for (let j = 0; j < days.length - 2; j++) {
                    const d1 = Math.round((days[j+1] - days[j]) / 86400000);
                    const d2 = Math.round((days[j+2] - days[j+1]) / 86400000);
                    if (d1 === 1 && d2 === 1) { grant('clockwork'); break outerClock; }
                }
            }
        }
    }

    for (const key in dayGroups) {
        const dd = dayGroups[key].sort((a, b) => a.time - b.time);
        let towerRun = 1;
        for (let i = 1; i < dd.length; i++) {
            if ((Number(dd[i].volume)||0) > (Number(dd[i-1].volume)||0)) {
                towerRun++;
                if (towerRun >= 5) { grant('tower_of_babel'); break; }
            } else {
                towerRun = 1;
            }
        }
        if (newUnlocked.includes('tower_of_babel')) break;
    }

    {
        const beerFoodOn = drinks.filter(d =>
            d.food === true && beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))
        ).length;
        if (beerFoodOn >= 250) grant('peanut_king');
    }

    {
        const drinkDaySet = new Set(
            drinks.map(d => getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).toDateString())
        );
        const allAdjDates = drinks.map(d => getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)));
        const minDate = new Date(Math.min(...allAdjDates.map(d => d.getTime())));
        const maxDate = new Date();

        let hermitConsec = 0;
        let cursor = new Date(minDate);
        cursor.setDate(cursor.getDate() - cursor.getDay() + 1); 

        while (cursor <= maxDate) {
            const mon = new Date(cursor); 
            const tue = new Date(cursor); tue.setDate(tue.getDate() + 1);
            const wed = new Date(cursor); wed.setDate(wed.getDate() + 2);
            const thu = new Date(cursor); thu.setDate(thu.getDate() + 3);
            const fri = new Date(cursor); fri.setDate(fri.getDate() + 4);
            const sat = new Date(cursor); sat.setDate(sat.getDate() + 5);
            const sun = new Date(cursor); sun.setDate(sun.getDate() + 6);

            const weekdayActive = [mon, tue, wed, thu].filter(d => drinkDaySet.has(d.toDateString())).length >= 2;
            const weekendClean  = [fri, sat, sun].every(d => !drinkDaySet.has(d.toDateString()));

            if (weekdayActive && weekendClean) {
                hermitConsec++;
                if (hermitConsec >= 4) { grant('the_hermit'); break; }
            } else {
                hermitConsec = 0;
            }
            cursor.setDate(cursor.getDate() + 7);
        }
    }

    {
        const sortedDayList = Object.keys(dayGroups).map(k => new Date(k)).sort((a, b) => a - b);
        for (let i = 0; i < sortedDayList.length; i++) {
            let totalVol3 = 0;
            let j = i;
            while (j < sortedDayList.length) {
                const spanMs = sortedDayList[j] - sortedDayList[i];
                if (spanMs > 30 * 86400000) break;
                totalVol3 += dayGroups[sortedDayList[j].toDateString()].reduce((s, d) => s + (Number(d.volume)||0), 0);
                j++;
            }
            const spanDays = j > i ? (sortedDayList[j-1] - sortedDayList[i]) / 86400000 + 1 : 1;
            if (spanDays >= 30 && totalVol3 >= 30000) { grant('iron_discipline'); break; }
        }
    }

    if (!newUnlocked.includes('flying_dutchman')) {
        const weightFD   = currentProfile.weight     || 75;
        const sexFD      = currentProfile.sex        || 'male';
        const ageFD      = currentProfile.age        || 30;
        const heightFD   = currentProfile.height     || 180;
        const metabFD    = (currentProfile.metabolism || 0.015) * 10;
        let tbwFD = sexFD === 'male'
            ? 2.447 - (0.09156*ageFD) + (0.1074*heightFD) + (0.3362*weightFD)
            : -2.097 + (0.1069*heightFD) + (0.2466*weightFD);
        if (tbwFD <= 0) tbwFD = 40;
        const bacMFD = 0.8 / (tbwFD * 1.055);

        let totalHighBacHours = 0;
        for (const key in dayGroups) {
            const dd = dayGroups[key].sort((a, b) => a.time - b.time);
            let sim = 0, lastT = dd[0].time, highStart = null;
            for (const d of dd) {
                const hrs = (d.time - lastT) / 3600000;
                sim -= hrs * metabFD; if (sim < 0) sim = 0;
                if (sim < 2.5 && highStart !== null) {
                    const prevBac    = sim + hrs * metabFD;
                    const hoursToDrop = (prevBac - 2.5) / metabFD;
                    totalHighBacHours += hoursToDrop;
                    highStart = null;
                }
                sim += (Number(d.volume)||0) * (getNormalizedABV(d.abv)/100) * 0.789 * bacMFD;
                if (sim >= 2.5 && highStart === null) highStart = d.time;
                lastT = d.time;
            }
            if (highStart !== null) {
                const hoursToDrop = (sim - 2.5) / metabFD;
                totalHighBacHours += Math.max(0, hoursToDrop);
            }
        }
        if (totalHighBacHours >= 100) grant('flying_dutchman');
    }

    {
        const dayStats = Object.keys(dayGroups).sort().map(key => {
            const dd  = dayGroups[key];
            const vol = dd.reduce((s, d) => s + (Number(d.volume)||0), 0);
            const cnt = dd.length;
            const avgAbv = cnt > 0 ? Math.round(dd.reduce((s, d) => s + getNormalizedABV(d.abv), 0) / cnt * 10) / 10 : 0;
            return { key, vol, cnt, avgAbv };
        });
        for (let i = 0; i < dayStats.length - 2; i++) {
            const a = dayStats[i], b = dayStats[i+1], c = dayStats[i+2];
            const d1 = Math.round((new Date(b.key) - new Date(a.key)) / 86400000);
            const d2 = Math.round((new Date(c.key) - new Date(b.key)) / 86400000);
            if (d1 === 1 && d2 === 1 &&
                a.vol === b.vol && b.vol === c.vol &&
                a.cnt === b.cnt && b.cnt === c.cnt &&
                a.avgAbv === b.avgAbv && b.avgAbv === c.avgAbv) {
                grant('groundhog_day'); break;
            }
        }
    }

    // --- PI BADGE LOGIC (BAC Check) ---
    if (!newUnlocked.includes('pi_hidden')) {
        const weightPi = currentProfile.weight || 75; 
        const sexPi = currentProfile.sex || 'male'; 
        const agePi = currentProfile.age || 30; 
        const heightPi = currentProfile.height || 180;
        const metabPi = (currentProfile.metabolism || 0.015) * 10;
        let tbwPi = sexPi === 'male' ? 2.447 - (0.09156*agePi) + (0.1074*heightPi) + (0.3362*weightPi) : -2.097 + (0.1069*heightPi) + (0.2466*weightPi);
        if (tbwPi <= 0) tbwPi = 40;
        const bacMPi = 0.8 / (tbwPi * 1.055);

        outerPi: for (const key in dayGroups) {
            const ddPi = dayGroups[key].sort((a, b) => a.time - b.time);
            let simPi = 0, lastTPi = ddPi[0].time;
            for (const d of ddPi) {
                const hrs = (d.time - lastTPi) / 3600000;
                simPi -= hrs * metabPi; if (simPi < 0) simPi = 0;
                simPi += (Number(d.volume)||0) * (getNormalizedABV(d.abv)/100) * 0.789 * bacMPi;
                
                // Allow a tiny floating-point margin (3.135 to 3.145) to successfully catch 3.14
                if (simPi >= 3.135 && simPi <= 3.145) { 
                    grant('pi_hidden'); 
                    break outerPi; 
                }
                lastTPi = d.time;
            }
        }
    }

    // --- UNBEATEN BADGE LOGIC ---
    if (currentProfile.clanWins && currentProfile.clanWins >= 3) {
        grant('unbeaten');
    }

    // --- STATE SYNC & JANITOR CLEANUP ---
    const newlyAdded = newUnlocked.filter(id => !oldUnlocked.includes(id));
    const newlyLost  = oldUnlocked.filter(id => !newUnlocked.includes(id));

    if ((newlyAdded.length > 0 || newlyLost.length > 0 || hadDuplicates) && auth.currentUser) {
        let displayed = currentProfile.displayedBadges || [];
        displayed = displayed.filter(id => newUnlocked.includes(id));

        currentProfile.unlockedBadges   = newUnlocked;
        currentProfile.displayedBadges  = displayed;
        if(onProfileUpdated) onProfileUpdated(currentProfile);

        saveUserProfile(auth.currentUser.uid, {
            unlockedBadges:  newUnlocked,
            displayedBadges: displayed,
        });

        updateHeaderBadges();

        const activeFilterBtn = document.querySelector('.rarity-filter-btn.active');
        const currentFilter   = activeFilterBtn ? activeFilterBtn.dataset.filter : 'all';
        renderBadgeGrid(currentFilter);

        newlyAdded.forEach(id => {
            const config = BADGES_CONFIG.find(b => b.id === id);
            if(config) showToast(config);
        });

        if (hadDuplicates) {
            console.log(`🧹 Janitor executed: Cleaned up ${rawOldUnlocked.length - newUnlocked.length} duplicate badges from the database!`);
        }
    }

    if (auth.currentUser) {
        const existingDates = currentProfile.badgeUnlockDates || {};
        const needsBackfill = newUnlocked.filter(id => !existingDates[id]);
        if (needsBackfill.length > 0) {
            const filledDates = backfillUnlockDates(drinks, currentProfile, newUnlocked);
            if (filledDates) {
                currentProfile.badgeUnlockDates = filledDates;
                if(onProfileUpdated) onProfileUpdated(currentProfile);
                saveUserProfile(auth.currentUser.uid, { badgeUnlockDates: filledDates });
                console.log(`📅 Backfilled unlock dates for ${needsBackfill.length} badge(s).`);
                const activeFilterBtn = document.querySelector('.rarity-filter-btn.active');
                const currentFilter   = activeFilterBtn ? activeFilterBtn.dataset.filter : 'all';
                renderBadgeGrid(currentFilter);
            }
        }
    }
}

function showToast(badge) {
    const toast = document.getElementById('toastNotification');
    const text = document.getElementById('toastText');
    if(!toast || !text) return;
    
    let rarityColor = "#fff";
    if (badge.rarity === 'rare') rarityColor = "#C0C0C0";
    if (badge.rarity === 'epic') rarityColor = "#FFD700";
    if (badge.rarity === 'legendary') rarityColor = "#E91E63";

    text.innerHTML = `Unlocked <span style="color:${rarityColor}; text-transform:uppercase; font-size:10px; font-weight:bold;">${badge.rarity}</span>: <b>${badge.name}</b> ${badge.icon}`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
}

export function updateHeaderBadges() {
    const container = document.getElementById('headerBadges');
    if(!container) return;
    const displayed = currentProfile?.displayedBadges || [];
    container.innerHTML = displayed.map(id => {
        const b = BADGES_CONFIG.find(x => x.id === id);
        return b ? b.icon : '';
    }).join('');
}

// ============================================================
// BADGE DETAIL BOTTOM SHEET  (shared by own Trophy Cabinet)
// Injected once into .app-container, reused on every tap.
// ============================================================
function ensureBadgeSheet() {
    if (document.getElementById('badgeDetailSheet')) return;

    window.closeBadgeSheet = () => {
        document.getElementById('badgeDetailSheet')?.classList.remove('open');
        document.getElementById('badgeDetailBackdrop')?.classList.remove('open');
    };

    const styles = document.createElement('style');
    styles.id = 'badge-sheet-css';
    styles.innerHTML = `
        .badge-detail-sheet {
            position: fixed;
            bottom: -100%;
            left: 50%;
            transform: translateX(-50%);
            width: min(480px, 100vw);
            background: var(--bg-card);
            border-radius: 20px 20px 0 0;
            border: 1px solid var(--border-color);
            border-bottom: none;
            padding: 16px 20px 36px;
            z-index: 99997;
            transition: bottom 0.35s cubic-bezier(.4,0,.2,1);
            box-shadow: 0 -8px 32px rgba(0,0,0,0.55);
        }
        .badge-detail-sheet.open { bottom: 0; }
        .badge-detail-backdrop {
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.5);
            z-index: 99996;
            display: none;
        }
        .badge-detail-backdrop.open { display: block; }
        .badge-sheet-handle {
            width: 36px; height: 4px;
            background: var(--border-color);
            border-radius: 2px;
            margin: 0 auto 16px;
            cursor: pointer;
        }
    `;
    document.head.appendChild(styles);

    const backdrop = document.createElement('div');
    backdrop.id        = 'badgeDetailBackdrop';
    backdrop.className = 'badge-detail-backdrop';
    backdrop.onclick   = closeBadgeSheet;

    const sheet = document.createElement('div');
    sheet.id        = 'badgeDetailSheet';
    sheet.className = 'badge-detail-sheet';
    sheet.innerHTML = `
        <div class="badge-sheet-handle" onclick="closeBadgeSheet()"></div>
        <div id="badgeDetailSheetContent"></div>
    `;

    const container = document.querySelector('.app-container') || document.body;
    container.appendChild(backdrop);
    container.appendChild(sheet);
}

function openBadgeSheet(badge, isUnlocked, unlockDateISO) {
    ensureBadgeSheet();

    const rarityStyles = {
        common:    { border: '#888',    glow: 'none',                              label: 'Common',    labelColor: '#888' },
        rare:      { border: '#C0C0C0', glow: '0 0 8px rgba(192,192,192,0.3)',     label: 'Rare',      labelColor: '#C0C0C0' },
        epic:      { border: '#FFD700', glow: '0 0 12px rgba(255,215,0,0.5)',      label: 'Epic',      labelColor: '#FFD700' },
        legendary: { border: '#E91E63', glow: '0 0 14px rgba(233,30,99,0.5)',      label: 'Legendary', labelColor: '#E91E63' },
        mythic:    { border: '#00BCD4', glow: '0 0 20px rgba(0,188,212,0.5)',      label: 'Mythic',    labelColor: '#00BCD4' }
    };
    const rs       = rarityStyles[badge.rarity] || rarityStyles.common;
    const isSecret = badge.hidden && isUnlocked;

    let dateLabel = '';
    if (isUnlocked) {
        if (unlockDateISO) {
            const d = new Date(unlockDateISO);
            dateLabel = d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
        } else {
            dateLabel = 'Before dates were tracked';
        }
    }

    const progress = !isUnlocked ? getBadgeProgress(badge.id) : null;

    document.getElementById('badgeDetailSheetContent').innerHTML = `
        <div style="display:flex; align-items:center; gap:14px; margin-bottom:16px;">
            <div style="font-size:48px; line-height:1; flex-shrink:0;">${badge.icon}</div>
            <div style="flex:1; min-width:0;">
                <div style="font-size:17px; font-weight:bold; color:var(--text-primary);
                            display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    ${badge.name}
                    ${isSecret ? `<span style="font-size:9px; background:#333; color:#fff;
                        padding:2px 5px; border-radius:6px; letter-spacing:1px;">SECRET</span>` : ''}
                </div>
                <div style="font-size:11px; font-weight:bold; color:${rs.labelColor};
                            text-transform:uppercase; letter-spacing:0.5px; margin-top:3px;">
                    ${rs.label}
                </div>
            </div>
            <div style="font-size:26px; flex-shrink:0;">${isUnlocked ? '✅' : '🔒'}</div>
        </div>

        <div style="background:var(--bg-app); border-radius:12px; padding:14px;
                    border:1px solid var(--border-color); margin-bottom:12px;">
            <div style="font-size:10px; text-transform:uppercase; letter-spacing:1px;
                        color:var(--text-secondary); margin-bottom:6px;">
                ${isUnlocked ? 'Achievement' : 'How to unlock'}
            </div>
            <div style="font-size:13px; color:var(--text-primary); line-height:1.5;">
                ${badge.desc}
            </div>
        </div>

        ${isUnlocked ? `
        <div style="display:flex; align-items:center; gap:8px; padding:10px 14px;
                    background:${rs.border}18; border-radius:10px;
                    border:1px solid ${rs.border}44;">
            <span class="material-symbols-rounded" style="font-size:16px; color:${rs.labelColor};">
                calendar_today
            </span>
            <div>
                <div style="font-size:9px; text-transform:uppercase; letter-spacing:1px;
                            color:var(--text-secondary);">Unlocked on</div>
                <div style="font-size:13px; font-weight:bold; color:var(--text-primary);">
                    ${dateLabel}
                </div>
            </div>
        </div>
        <div style="text-align:center; margin-top:10px; font-size:10px; color:var(--text-secondary);">
            <span class="material-symbols-rounded" style="font-size:11px; vertical-align:middle;">push_pin</span>
            Hold the badge card to pin / unpin it from your profile
        </div>` : `
        <div style="background:var(--bg-app); border-radius:10px; padding:10px 14px;
                    border:1px solid var(--border-color);">
            <div style="font-size:9px; text-transform:uppercase; letter-spacing:1px;
                        color:var(--text-secondary); margin-bottom:4px;">Your progress</div>
            <div style="font-size:12px; color:var(--text-primary);">${progress}</div>
        </div>`}
    `;

    document.getElementById('badgeDetailSheet').classList.add('open');
    document.getElementById('badgeDetailBackdrop').classList.add('open');
}

export function renderBadgeGrid(filter = 'all') {
    const container = document.getElementById('badgeGridContainer');
    if(!container) return;

    if (!document.getElementById('badge-rarity-css')) {
        const style = document.createElement('style');
        style.id = 'badge-rarity-css';
        style.innerHTML = `
            @keyframes pulseLegendary {
                0% { box-shadow: 0 0 10px #E91E63, inset 0 0 5px #E91E63; border-color: #E91E63; }
                50% { box-shadow: 0 0 25px #FF4081, inset 0 0 15px #FF4081; border-color: #FF4081; }
                100% { box-shadow: 0 0 10px #E91E63, inset 0 0 5px #E91E63; border-color: #E91E63; }
            }
            .rarity-filter-btn {
                background: transparent; border: 1px solid var(--border-color); color: var(--text-secondary);
                padding: 6px 12px; border-radius: 12px; cursor: pointer; font-size: 11px; font-weight: bold; text-transform: uppercase;
                transition: all 0.2s;
            }
            .rarity-filter-btn.active[data-filter="all"] { background: var(--text-primary); color: var(--bg-app); border-color: var(--text-primary); }
            .rarity-filter-btn.active[data-filter="common"] { background: #888; color: #fff; border-color: #888; }
            .rarity-filter-btn.active[data-filter="rare"] { background: #C0C0C0; color: #000; border-color: #C0C0C0; }
            .rarity-filter-btn.active[data-filter="epic"] { background: #FFD700; color: #000; border-color: #FFD700; box-shadow: 0 0 8px rgba(255,215,0,0.5); }
            .rarity-filter-btn.active[data-filter="legendary"] { background: linear-gradient(45deg, #E91E63, #9C27B0); color: white; border: none; box-shadow: 0 0 10px #E91E63;}
            .rarity-filter-btn.active[data-filter="mythic"] { background: linear-gradient(45deg, #00BCD4, #7B68EE, #E91E63); color: white; border: none; box-shadow: 0 0 12px #00BCD4; background-size: 200% auto; animation: mythicShimmer 2s linear infinite; }
            @keyframes mythicShimmer { 0% { background-position: 0% center; } 100% { background-position: 200% center; } }
            @keyframes pulseMythic {
                0%   { box-shadow: 0 0 8px #00BCD4, 0 0 16px #7B68EE; border-color: #00BCD4; }
                33%  { box-shadow: 0 0 12px #7B68EE, 0 0 24px #E91E63; border-color: #7B68EE; }
                66%  { box-shadow: 0 0 12px #E91E63, 0 0 24px #00BCD4; border-color: #E91E63; }
                100% { box-shadow: 0 0 8px #00BCD4, 0 0 16px #7B68EE; border-color: #00BCD4; }
            }
        `;
        document.head.appendChild(style);
    }

    let filterDiv = document.getElementById('badgeFilterContainer');
    if (!filterDiv) {
        filterDiv = document.createElement('div');
        filterDiv.id = 'badgeFilterContainer';
        filterDiv.style = "display: flex; gap: 8px; justify-content: center; margin-bottom: 20px; flex-wrap: wrap;";
        container.parentNode.insertBefore(filterDiv, container);
    }
    
    filterDiv.innerHTML = '';
    const filters = ['all', 'common', 'rare', 'epic', 'legendary', 'mythic'];
    filters.forEach(f => {
        const btn = document.createElement('button');
        btn.className = `rarity-filter-btn ${filter === f ? 'active' : ''}`;
        btn.dataset.filter = f;
        btn.innerText = f;
        btn.onclick = () => renderBadgeGrid(f);
        filterDiv.appendChild(btn);
    });

    container.innerHTML = '';
    const unlocked     = currentProfile?.unlockedBadges    || [];
    const displayed    = currentProfile?.displayedBadges   || [];
    const unlockDates  = currentProfile?.badgeUnlockDates  || {};

    const rarityValues = { 'common': 1, 'rare': 2, 'epic': 3, 'legendary': 4, 'mythic': 5 };
    
    let badgesToRender = BADGES_CONFIG.filter(badge => {
        if (filter !== 'all' && badge.rarity !== filter) return false;
        const isUnlocked = unlocked.includes(badge.id);
        if (!isUnlocked && badge.hidden) return false; 
        return true;
    });

    badgesToRender.sort((a, b) => {
        const aU = unlocked.includes(a.id) ? 0 : 1;
        const bU = unlocked.includes(b.id) ? 0 : 1;
        if (aU !== bU) return aU - bU; 
        if (rarityValues[a.rarity] !== rarityValues[b.rarity])
            return rarityValues[b.rarity] - rarityValues[a.rarity];
        return (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0);
    });

    badgesToRender.forEach(badge => {
        const isUnlocked   = unlocked.includes(badge.id);
        const isSecret     = badge.hidden && isUnlocked; 
        const isSelected   = displayed.includes(badge.id);
        const unlockDate   = unlockDates[badge.id] || null;

        let dateChip = '';
        if (isUnlocked) {
            if (unlockDate) {
                const d = new Date(unlockDate);
                const dateStr = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
                dateChip = `<div class="badge-unlock-date">${dateStr}</div>`;
            } else {
                dateChip = `<div class="badge-unlock-date" style="opacity:0.5;">Date unknown</div>`;
            }
        }
        
        const div = document.createElement('div');
        div.className = `badge-item ${isUnlocked ? '' : 'locked'} ${isSelected ? 'selected' : ''}`;
        
        if (isUnlocked) {
            if (badge.rarity === 'common') {
                div.style.borderColor = '#888';
            } else if (badge.rarity === 'rare') {
                div.style.borderColor = '#C0C0C0';
                div.style.boxShadow = '0 0 8px rgba(192,192,192,0.3)';
                div.style.backgroundImage = 'linear-gradient(145deg, var(--bg-card), rgba(192,192,192,0.05))';
            } else if (badge.rarity === 'epic') {
                div.style.borderColor = '#FFD700';
                div.style.boxShadow = '0 0 12px rgba(255,215,0,0.5)';
                div.style.backgroundImage = 'linear-gradient(145deg, var(--bg-card), rgba(255,215,0,0.1))';
            } else if (badge.rarity === 'legendary') {
                div.style.animation = 'pulseLegendary 2s infinite';
                div.style.borderWidth = '2px';
                div.style.backgroundImage = 'linear-gradient(145deg, var(--bg-card), rgba(233,30,99,0.15))';
            } else if (badge.rarity === 'mythic') {
                div.style.animation = 'pulseMythic 3s infinite';
                div.style.borderWidth = '2px';
                div.style.backgroundImage = 'linear-gradient(145deg, var(--bg-card), rgba(0,188,212,0.1), rgba(123,104,238,0.1))';
            }
        } else {
            if (badge.rarity === 'rare')      div.style.border = '1px solid rgba(192,192,192,0.4)';
            if (badge.rarity === 'epic')      div.style.border = '1px solid rgba(255,215,0,0.4)';
            if (badge.rarity === 'legendary') div.style.border = '1px dashed rgba(233,30,99,0.6)';
            if (badge.rarity === 'mythic')    div.style.border = '1px dashed rgba(0,188,212,0.5)';
        }
        
        let pressTimer = null;
        let didLongPress = false;

        const startPress = () => {
            didLongPress = false;
            if (!isUnlocked) return; 
            pressTimer = setTimeout(() => {
                didLongPress = true;
                if (navigator.vibrate) navigator.vibrate(50);
                window.toggleBadgeDisplay(badge.id);
            }, 500);
        };
        const cancelPress = () => clearTimeout(pressTimer);

        div.addEventListener('touchstart',  startPress,  { passive: true });
        div.addEventListener('touchend',    cancelPress);
        div.addEventListener('touchmove',   cancelPress);
        div.addEventListener('mousedown',   startPress);
        div.addEventListener('mouseup',     cancelPress);
        div.addEventListener('mouseleave',  cancelPress);

        div.onclick = (e) => {
            if (didLongPress) { e.preventDefault(); return; }
            openBadgeSheet(badge, isUnlocked, isUnlocked ? unlockDate : null);
        };

        let rarityStar = '';
        if (badge.rarity === 'rare')      rarityStar = '<span style="color:#C0C0C0; font-size:10px;">★</span>';
        if (badge.rarity === 'epic')      rarityStar = '<span style="color:#FFD700; font-size:10px;">★★</span>';
        if (badge.rarity === 'legendary') rarityStar = '<span style="color:#E91E63; font-size:10px;">★★★</span>';
        if (badge.rarity === 'mythic')    rarityStar = '<span style="background:linear-gradient(90deg,#00BCD4,#7B68EE,#E91E63); -webkit-background-clip:text; -webkit-text-fill-color:transparent; font-size:10px; font-weight:bold;">✦✦✦</span>';

        const secretPill = isSecret
            ? `<div style="position:absolute; top:4px; right:4px; background:#111; color:#fff;
                           font-size:8px; padding:2px 6px; border-radius:8px; font-weight:bold;
                           letter-spacing:1px; border:1px solid rgba(255,255,255,0.2);">SECRET 👁️</div>`
            : '';

        div.innerHTML = `
            ${secretPill}
            <div class="badge-pin"><span class="material-symbols-rounded" style="font-size:12px;">push_pin</span></div>
            <div style="position:absolute; top:4px; left:4px;">${rarityStar}</div>
            <div class="badge-icon">${badge.icon}</div>
            <div class="badge-name" style="${badge.rarity === 'legendary' && isUnlocked ? 'color:#E91E63;' : ''}">${badge.name}</div>
            <div class="badge-desc">${isUnlocked ? badge.desc : 'Locked'}</div>
            ${dateChip}
        `;
        container.appendChild(div);
    });
}

(function injectUnlockDateStyle() {
    if (document.getElementById('badge-unlock-date-css')) return;
    const inject = () => {
        if (document.getElementById('badge-unlock-date-css')) return;
        const s = document.createElement('style');
        s.id = 'badge-unlock-date-css';
        s.innerHTML = `
            .badge-unlock-date {
                font-size: 8px;
                color: var(--text-secondary);
                margin-top: 2px;
                text-align: center;
                line-height: 1.2;
                letter-spacing: 0.2px;
            }
        `;
        document.head.appendChild(s);
    };
    if (document.head) inject();
    else document.addEventListener('DOMContentLoaded', inject);
})();