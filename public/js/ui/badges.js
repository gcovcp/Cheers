// public/js/ui/badges.js
// RULE: NO ?v= tags — causes Firebase double-init black screen on F5
import { auth } from '../auth.js';
import { saveUserProfile } from '../db.js';
import { getAdjustedDate } from './shared.js';

// --- BADGE SYSTEM CONFIG (NOW WITH RARITIES!) ---
export const BADGES_CONFIG = [
    // --- 1. EASY / SINGLE DAY (VISIBLE) ---
    { id: 'first_blood', icon: '🥉', name: 'First Blood', desc: 'Log your first drink.', rarity: 'common' },
    { id: 'hydration_station', icon: '💧', name: 'Hydration Station', desc: 'Log a drink with below 5% ABV.', rarity: 'common' },
    { id: 'the_feather', icon: '🪶', name: 'The Feather', desc: 'Log a drink under 100ml. Do this 10 times.', rarity: 'common' },
    { id: 'back_to_back', icon: '🔁', name: 'The Back-to-Back', desc: 'Log the exact same drink twice in a row on the same day.', rarity: 'common' },
    { id: 'night_owl', icon: '🦉', name: 'Night Owl', desc: 'Log a drink between 5 AM and 7 AM.', rarity: 'rare' },
    { id: 'early_bird', icon: '☀️', name: 'Early Bird', desc: 'Log a drink between 7 AM and 8 AM.', rarity: 'rare' },
    { id: 'lord_of_jug', icon: '🏺', name: 'Lord of the Jug', desc: 'Log a single drink of 1000ml or more.', rarity: 'rare' },
    { id: 'heavyweight', icon: '☠️', name: 'Iron Liver', desc: 'Log a drink with 80%+ ABV.', rarity: 'epic' },
    { id: 'the_mixer', icon: '🍹', name: 'The Mixer', desc: 'Log a Beer, Wine, and Spirit on the exact same day.', rarity: 'rare' },
    { id: 'the_mixologist', icon: '🧬', name: 'The Mixologist', desc: 'Log Beer, Wine, Hard Liquor, Soft Liquor, and a Shot in one day.', rarity: 'epic' },
    { id: 'marathon', icon: '🐉', name: 'The Marathon', desc: 'First and last drink span 12+ hours in one day.', rarity: 'epic' },
    { id: 'the_vampire', icon: '🧛‍♂️', name: 'The Vampire', desc: 'First and last drink span 18+ hours in one day.', rarity: 'epic' },
    { id: 'swiss_precision', icon: '🎯', name: 'Swiss Precision', desc: 'Log exactly 1000ml of beer in a single day.', rarity: 'common' },

    // --- 2. EASTER EGGS (HIDDEN BUT FAST) ---
    { id: 'false_start', icon: '🛑', name: 'The False Start', desc: 'Delete a drink within 60 seconds of logging it.', rarity: 'common', hidden: true },
    { id: 'nice', icon: '🤡', name: 'Nice.', desc: 'Log a drink with 6.9% ABV or 69ml.', rarity: 'rare', hidden: true },
    { id: 'speedrunner', icon: '🏃‍♂️', name: 'The Speedrunner', desc: 'Log 3 or more drinks within a 5-minute window.', rarity: 'rare', hidden: true },
    { id: 'the_error', icon: '👻', name: 'The Error', desc: 'Error 404: Drink not found.', rarity: 'epic', hidden: true },
    { id: 'witching_hour', icon: '🧙‍♀️', name: 'The Witching Hour', desc: 'Log a drink exactly at 3:00 AM.', rarity: 'rare', hidden: true },
    { id: 'nightcap', icon: '🛏️', name: 'The Nightcap', desc: 'Log exactly 1 drink all day, between 10 PM and Midnight.', rarity: 'common', hidden: true },
    { id: 'devils_share', icon: '😈', name: 'The Devil\'s Share', desc: 'Log a drink with over 66.6% ABV.', rarity: 'rare', hidden: true },
    { id: 'hangover_killer', icon: '🥓', name: 'The Hangover Killer', desc: 'Drink before 11AM after hitting a 1.5+ BAC.', rarity: 'epic', hidden: true },
    { id: 'deja_vu', icon: '🔄', name: 'Déjà Vu', desc: 'Log the exact same drink 5 times in a row on the same day.', rarity: 'epic', hidden: true },
    { id: 'mata_bicho', icon: '☕', name: 'O Mata-Bicho', desc: 'Log a traditional spirit (Bagaço, etc.) before 10:00 AM.', rarity: 'rare', hidden: true },

    // --- 3. SHORT STREAKS & HABITS ---
    { id: 'on_fire', icon: '🔥', name: 'On Fire', desc: 'Log drinks 3 days in a row.', rarity: 'common' },
    { id: 'juice_box', icon: '🧃', name: 'The Juice Box', desc: 'Log 5 drinks in a row all below 10% ABV.', rarity: 'common' },
    { id: 'weekender', icon: '🗓️', name: 'The Weekender', desc: 'Log a drink on Fri, Sat, and Sun of the same weekend.', rarity: 'rare' },
    { id: 'santos_populares', icon: '🌿', name: 'Saint\'s Festival', desc: 'Drink on the night of Santo António or São João.', rarity: 'common' },
    { id: 'new_years', icon: '🥂', name: 'New Year\'s Eve', desc: 'Log a drink exactly at Midnight on New Year\'s Eve.', rarity: 'rare' },
    { id: 'bender', icon: '🌪️', name: 'The Bender', desc: 'Log drinks 7 days in a row.', rarity: 'epic' },
    { id: 'padded_stomach', icon: '🥖', name: 'Padded Stomach', desc: 'Log 50 drinks with Food ON.', rarity: 'rare' },
    { id: 'the_balloon', icon: '🎈', name: 'The Breathalyzer', desc: 'Hit an estimated BAC of 2.50 g/L or higher.', rarity: 'epic' },

    // --- 4. MEDIUM MILESTONES & DANGER ---
    { id: 'the_librarian', icon: '📚', name: 'The Librarian', desc: 'Log 50 different unique drink names.', rarity: 'epic' },
    { id: 'tactical_reset', icon: '🕛', name: 'The Tactical Reset', desc: 'Log a drink between 11:30-11:59 PM and another between 12:01-12:30 AM.', rarity: 'rare' },
    { id: 'unholy_sunday', icon: '⛪', name: 'Unholy Sunday', desc: 'Log 10 drinks on a Sunday before 12:00 PM.', rarity: 'legendary' },
    { id: 'holiday_hat_trick', icon: '🎄', name: 'Holiday Hat-Trick', desc: 'Drink on Dec 24, Dec 25, and Dec 31 of the same year.', rarity: 'epic' },
    { id: 'century', icon: '💯', name: 'Century Club', desc: 'Log 100 total drinks.', rarity: 'rare' },
    { id: 'sommelier', icon: '🍷', name: 'Sommelier', desc: 'Log 100 Wines or Vinhos.', rarity: 'rare' },
    { id: 'spirit_master', icon: '🧪', name: 'Spirit Master', desc: 'Log 100 equivalent shots of spirits.', rarity: 'rare' },
    { id: 'fino_fiend', icon: '🍺', name: 'Fino Fiend', desc: 'Log 200 Finos.', rarity: 'epic' },

    // --- 5. THE ENDURANCE TESTS ---
    { id: 'the_zombie', icon: '🧟', name: 'The Zombie', desc: 'Go on a 14-day drinking streak.', rarity: 'legendary' },
    { id: 'the_camel', icon: '🐪', name: 'The Camel', desc: 'Go 14 consecutive days without drinking.', rarity: 'epic' },

    // --- 6. ENDGAME TITLES (HIDDEN) ---
    { id: 'half_millennium', icon: '🦇', name: 'Half Millennium', desc: 'Log 500 total drinks.', rarity: 'epic', hidden: true },
    { id: 'the_vineyard', icon: '🍷', name: 'The Vineyard', desc: 'Log 500 Wines.', rarity: 'epic', hidden: true },
    { id: 'grand_spirit_master', icon: '🧞‍♂️', name: 'The Alchemist', desc: 'Log 200 equivalent shots of spirits.', rarity: 'epic', hidden: true },
    { id: 'human_keg', icon: '🛢️', name: 'The Human Keg', desc: 'Log 1,000 Beers.', rarity: 'legendary', hidden: true },
    { id: 'blood_of_alcohol', icon: '🩸', name: 'Blood of Alcohol', desc: 'Log 500 equivalent shots of spirits (25,000ml).', rarity: 'legendary', hidden: true },
    { id: 'millennium', icon: '👑', name: 'The Grandmaster', desc: 'Log 1000 total drinks.', rarity: 'legendary', hidden: true },
    
    // --- 7. STUPIDLY HARD ACHIEVEMENTS (VISIBLE LEGENDARIES) ---
    { id: 'the_surge', icon: '⚡', name: 'The Surge', desc: 'Log 20+ drinks in under 2 hours.', rarity: 'legendary' },
    { id: 'the_coffin', icon: '⚰️', name: 'The Coffin', desc: 'Log a 12-hour session where your BAC never drops below 1.5 g/L.', rarity: 'legendary' },
    { id: 'the_strategist', icon: '🧠', name: 'The Strategist', desc: 'Log exactly 69 drinks in a single calendar month. Perfection.', rarity: 'legendary' },
    { id: 'molhar_pes', icon: '🤿', name: 'Molhar os pés', desc: 'Drink at least 3000ml of beer in a 30-minute interval.', rarity: 'legendary' },
    { id: 'the_chimera', icon: '🧬', name: 'The Chimera', desc: 'Log 100 Beers, 100 Wines, 100 Spirits, 100 Shots, and 100 Soft Liquors.', rarity: 'legendary' },
    { id: 'the_narcissus', icon: '🪞', name: 'The Narcissus', desc: 'Log the exact same drink on 10 different days, at the exact same time.', rarity: 'legendary' },
    { id: 'risking_it', icon: '🤢', name: 'Risking It All', desc: 'Log a >5000ml session with Food OFF.', rarity: 'legendary' },
    { id: 'the_masochist', icon: '🌶️', name: 'The Masochist', desc: 'Log 500 drinks with Food OFF.', rarity: 'legendary' },
    { id: 'resp_psychopath', icon: '🍞', name: 'Responsible Psychopath', desc: 'Log 500 drinks with Food ON.', rarity: 'legendary' },
    { id: 'the_oasis', icon: '🏜️', name: 'The Oasis', desc: 'Go 30 consecutive days without logging a drink.', rarity: 'epic' },
    { id: 'perfectly_balanced', icon: '⚖️', name: 'Perfectly Balanced', desc: 'Lifetime volume is exactly 50% Beer and 50% Wine/Spirits.', rarity: 'legendary' },
    { id: 'club_365', icon: '🗓️', name: 'The 365 Club', desc: 'Log drinks on 365 distinct days of your life.', rarity: 'legendary' },
    { id: 'master_365', icon: '📅', name: 'The 365 Master', desc: 'Log a drink on every single calendar date (Jan 1 - Dec 31).', rarity: 'legendary' },
    { id: 'here_we_go_again', icon: '📆', name: 'Ah Shit, Here We Go Again', desc: 'Do the 365 Master... Twice.', rarity: 'legendary' }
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

    switch(badgeId) {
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
            let best30MinTime = null; // Remember when the legendary chug happened
            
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
                // Save the volume AND the timestamp if it's a new high score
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
            let bestSurgeTime = null; // Remember when it happened
            
            const tSorted = drinks.map(d => (d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime()).sort((a,b) => a - b);
            
            for(let i=0; i<tSorted.length; i++) {
                let count = 0;
                for(let j=i; j<tSorted.length; j++) {
                    if (tSorted[j] - tSorted[i] <= 2 * 60 * 60 * 1000) count++;
                    else break;
                }
                // If this surge is bigger than our previous best, save the count AND the time
                if (count > maxIn2H) {
                    maxIn2H = count;
                    bestSurgeTime = tSorted[i]; 
                }
            }

            let dateString = "";
            if (bestSurgeTime) {
                const dateObj = new Date(bestSurgeTime);
                // Formats to something clean like "Oct 10, 2026"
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
            
        default:
            return "Keep drinking to unlock this!";
    }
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
    const oldUnlocked = currentProfile.unlockedBadges || [];
    let newUnlocked = []; 

    const grant = (id) => newUnlocked.push(id);

    // --- PERMANENT UNLOCK EXCEPTION ---
    if (oldUnlocked.includes('perfectly_balanced')) grant('perfectly_balanced');
    if (oldUnlocked.includes('false_start')) grant('false_start');

    // 1. Basic Counts & Unique Names
    if (drinks.length >= 1) grant('first_blood');
    if (drinks.length >= 100) grant('century');
    if (drinks.length >= 500) grant('half_millennium');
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

    // 2. Volume & ABV Anomalies
    if (drinks.some(d => getNormalizedABV(d.abv) >= 80 || (d.drinkName || "").toLowerCase().includes('4 absintos'))) grant('heavyweight');
    if (drinks.some(d => getNormalizedABV(d.abv) > 66.6)) grant('devils_share');
    if (drinks.some(d => getNormalizedABV(d.abv) > 0 && getNormalizedABV(d.abv) < 5)) grant('hydration_station');
    if (drinks.some(d => Math.abs(getNormalizedABV(d.abv) - 6.9) < 0.01 || Number(d.volume) === 69)) grant('nice');

    // Perfectly Balanced Check
    if (!newUnlocked.includes('perfectly_balanced')) {
        const totalV = drinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
        if (totalV > 0) {
            const beerV = drinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            const wineSpiritV = drinks.filter(d => [...wineKeywords, ...spiritKeywords].some(k => d.drinkName.toLowerCase().includes(k))).reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
            if (beerV === (totalV / 2) && wineSpiritV === (totalV / 2)) grant('perfectly_balanced');
        }
    }

    // 3. Spirits
    const localDrinks = drinks.filter(d => spiritKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
    const localVol = localDrinks.reduce((acc, d) => acc + (Number(d.volume) || 0), 0);
    if (localVol >= 5000) grant('spirit_master');  
    if (localVol >= 10000) grant('grand_spirit_master'); 
    if (localVol >= 25000) grant('blood_of_alcohol');

    // 4. Specific Times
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

    // Chronological Events (Juice Box, Tactical Reset, Speedrunner, Surge)
    const chronoDrinks = [...drinks].map(d => ({...d, time: (d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)).getTime()})).sort((a,b) => a.time - b.time);
    
    let currentJuiceBox = 0;
    for(let i = 0; i < chronoDrinks.length; i++) {
        const d = chronoDrinks[i];
        
        // The Juice Box
        const abv = getNormalizedABV(d.abv);
        if (abv > 0 && abv < 10) {
            currentJuiceBox++;
            if (currentJuiceBox >= 5) grant('juice_box');
        } else {
            currentJuiceBox = 0;
        }

        // Tactical Reset
        const dTime = new Date(d.time);
        const h = dTime.getHours(), m = dTime.getMinutes();
        if (h === 23 && m >= 30) {
            if (i + 1 < chronoDrinks.length) {
                const nextD = chronoDrinks[i+1];
                const nextTime = new Date(nextD.time);
                const nextH = nextTime.getHours(), nextM = nextTime.getMinutes();
                // Ensure it happened exactly the next morning, within 2 hours
                if (nextH === 0 && nextM >= 1 && nextM <= 30 && (nextD.time - d.time <= 2 * 60 * 60 * 1000)) {
                    grant('tactical_reset');
                }
            }
        }

        // Speedrunner
        if (i <= chronoDrinks.length - 3 && chronoDrinks[i+2].time - chronoDrinks[i].time <= 5 * 60 * 1000) grant('speedrunner');
        
        // The Surge
        if (i <= chronoDrinks.length - 20 && chronoDrinks[i+19].time - chronoDrinks[i].time <= 2 * 60 * 60 * 1000) grant('the_surge');
    }

    // --- STUPIDLY HARD: THE COFFIN (12 consecutive hours >= 1.5 BAC) ---
    // FIXED: Simulate BAC independently per adjusted day. Cross-day accumulation
    // was causing false positives (Mon heavy + Tue heavy = false 12h window).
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

        // Group drinks by adjusted day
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

                // BAC dropped below 1.5 while we were tracking a high session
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

            // Handle session still in progress (only for today's day group)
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
                    // Past day — project when BAC would have dropped to 1.5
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

    // --- STUPIDLY HARD: THE CHIMERA ---
    const hardLCount = drinks.filter(d => hardLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    const softLCount = drinks.filter(d => softLiquorKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    const shotLCount = drinks.filter(d => shotKeywords.some(k => d.drinkName.toLowerCase().includes(k))).length;
    if (beerCount >= 100 && wineCount >= 100 && hardLCount >= 100 && softLCount >= 100 && shotLCount >= 100) grant('the_chimera');

    // --- STUPIDLY HARD: THE MASOCHIST & RESPONSIBLE PSYCHOPATH ---
    const foodOffCount = drinks.filter(d => d.food === false || d.food === undefined).length;
    const foodOnCount = drinks.filter(d => d.food === true).length;
    if (foodOffCount >= 500) grant('the_masochist');
    if (foodOnCount >= 500) grant('resp_psychopath');

    // Molhar os pés até ao pescoço (3L Beer in 30 mins)
    // ANTI-SPAM GUARD: The window must span at least 10 minutes of real time.
    // If someone logs 3L+ in under 10 minutes they almost certainly backdated
    // a previous night's drinks in bulk — that's not a real 30-min drinking session.
    const beerDrinksOnly = chronoDrinks.filter(d => beerKeywords.some(k => d.drinkName.toLowerCase().includes(k)));
    const MIN_SPREAD_MS  = 10 * 60 * 1000; // 10 minutes minimum real spread
    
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

    // The Hangover Killer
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

    // 5. The Weekender
    const adjustedDates = drinks.map(d => getAdjustedDate(d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp)));
    const sundayDates = adjustedDates.filter(d => d.getDay() === 0);
    for (let sun of sundayDates) {
        const sat = new Date(sun); sat.setDate(sat.getDate() - 1);
        const fri = new Date(sun); fri.setDate(fri.getDate() - 2);
        const hasSat = adjustedDates.some(d => d.toDateString() === sat.toDateString());
        const hasFri = adjustedDates.some(d => d.toDateString() === fri.toDateString());
        if (hasSat && hasFri) { grant('weekender'); break; }
    }

    // 6. Day Grouping & The Strategist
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
    
    // --- STUPIDLY HARD: AH SHIT HERE WE GO AGAIN ---
    if (Object.keys(calendarDayCounts).length >= 365 && Object.values(calendarDayCounts).every(c => c >= 2)) {
        grant('here_we_go_again');
    }
    
    if (Math.max(0, ...Object.values(monthCounts)) >= 100) grant('month_rush');

    // --- STUPIDLY HARD: THE STRATEGIST ---
    const currentMonthKey = `${getAdjustedDate(new Date()).getFullYear()}-${getAdjustedDate(new Date()).getMonth()}`;
    for (let key in monthCounts) {
        if (key !== currentMonthKey && monthCounts[key] === 69) {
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

        // Back to Back & Déjà Vu
        let consecutive = 1;
        for(let i = 1; i < dayDrinks.length; i++) {
            const prev = dayDrinks[i-1];
            const curr = dayDrinks[i];
            if (prev.drinkName.toLowerCase() === curr.drinkName.toLowerCase() &&
                Number(prev.volume) === Number(curr.volume) &&
                getNormalizedABV(prev.abv) === getNormalizedABV(curr.abv)) {
                consecutive++;
                if (consecutive >= 2) grant('back_to_back');
                if (consecutive >= 5) grant('deja_vu');
            } else {
                consecutive = 1;
            }
        }
    }

    // --- STUPIDLY HARD: THE NARCISSUS ---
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
                        if (diff > 720) diff = 1440 - diff; // Handle midnight wrap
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

    // Streaks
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

    // Peak BAC, Food, and Jug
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

    // Dry Gaps
    let maxDryGap = 0;
    const allDrinksSorted = chronoDrinks; // Re-use the chronological array we already built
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

    // --- STATE SYNC ---
    const newlyAdded = newUnlocked.filter(id => !oldUnlocked.includes(id));
    const newlyLost  = oldUnlocked.filter(id => !newUnlocked.includes(id));

    if ((newlyAdded.length > 0 || newlyLost.length > 0) && auth.currentUser) {
        let displayed = currentProfile.displayedBadges || [];
        displayed = displayed.filter(id => newUnlocked.includes(id));

        // Record unlock date for each newly awarded badge (never overwrite existing dates)
        const unlockDates = { ...(currentProfile.badgeUnlockDates || {}) };
        const todayISO    = new Date().toISOString();
        newlyAdded.forEach(id => {
            if (!unlockDates[id]) unlockDates[id] = todayISO;
        });

        currentProfile.unlockedBadges    = newUnlocked;
        currentProfile.displayedBadges   = displayed;
        currentProfile.badgeUnlockDates  = unlockDates;
        if(onProfileUpdated) onProfileUpdated(currentProfile);

        saveUserProfile(auth.currentUser.uid, {
            unlockedBadges:   newUnlocked,
            displayedBadges:  displayed,
            badgeUnlockDates: unlockDates,
        });

        updateHeaderBadges();
        
        const activeFilterBtn = document.querySelector('.rarity-filter-btn.active');
        const currentFilter   = activeFilterBtn ? activeFilterBtn.dataset.filter : 'all';
        renderBadgeGrid(currentFilter);

        newlyAdded.forEach(id => {
            const config = BADGES_CONFIG.find(b => b.id === id);
            if(config) showToast(config);
        });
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

    // Define the close function on window FIRST — before any element references it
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
    };
    const rs       = rarityStyles[badge.rarity] || rarityStyles.common;
    const isSecret = badge.hidden && isUnlocked;

    // Format the unlock date nicely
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

// --- RENDER GRID WITH DYNAMIC SORTING ---
export function renderBadgeGrid(filter = 'all') {
    const container = document.getElementById('badgeGridContainer');
    if(!container) return;

    // INJECT RARITY CSS ANIMATIONS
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
        `;
        document.head.appendChild(style);
    }

    // BUILD FILTER BUTTONS
    let filterDiv = document.getElementById('badgeFilterContainer');
    if (!filterDiv) {
        filterDiv = document.createElement('div');
        filterDiv.id = 'badgeFilterContainer';
        filterDiv.style = "display: flex; gap: 8px; justify-content: center; margin-bottom: 20px; flex-wrap: wrap;";
        container.parentNode.insertBefore(filterDiv, container);
    }
    
    filterDiv.innerHTML = '';
    const filters = ['all', 'common', 'rare', 'epic', 'legendary'];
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

    // --- SORTING ---
    const rarityValues = { 'common': 1, 'rare': 2, 'epic': 3, 'legendary': 4 };
    
    let badgesToRender = BADGES_CONFIG.filter(badge => {
        if (filter !== 'all' && badge.rarity !== filter) return false;
        const isUnlocked = unlocked.includes(badge.id);
        if (!isUnlocked && badge.hidden) return false; 
        return true;
    });

    badgesToRender.sort((a, b) => {
        const aU = unlocked.includes(a.id) ? 0 : 1;
        const bU = unlocked.includes(b.id) ? 0 : 1;
        if (aU !== bU) return aU - bU; // unlocked first
        if (rarityValues[a.rarity] !== rarityValues[b.rarity])
            return rarityValues[a.rarity] - rarityValues[b.rarity];
        return (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0);
    });

    // --- RENDER ---
    badgesToRender.forEach(badge => {
        const isUnlocked   = unlocked.includes(badge.id);
        const isSecret     = badge.hidden && isUnlocked; 
        const isSelected   = displayed.includes(badge.id);
        const unlockDate   = unlockDates[badge.id] || null;

        // Format date for the card label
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
            }
        } else {
            if (badge.rarity === 'rare')      div.style.border = '1px solid rgba(192,192,192,0.4)';
            if (badge.rarity === 'epic')      div.style.border = '1px solid rgba(255,215,0,0.4)';
            if (badge.rarity === 'legendary') div.style.border = '1px dashed rgba(233,30,99,0.6)';
        }
        
        // Both unlocked AND locked badges open the bottom sheet on tap
        if (isUnlocked) {
            div.onclick = () => openBadgeSheet(badge, true, unlockDate);
        } else {
            div.onclick = () => openBadgeSheet(badge, false, null);
        }

        let rarityStar = '';
        if (badge.rarity === 'rare')      rarityStar = '<span style="color:#C0C0C0; font-size:10px;">★</span>';
        if (badge.rarity === 'epic')      rarityStar = '<span style="color:#FFD700; font-size:10px;">★★</span>';
        if (badge.rarity === 'legendary') rarityStar = '<span style="color:#E91E63; font-size:10px;">★★★</span>';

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

// Inject the .badge-unlock-date CSS once alongside badge-rarity-css
(function injectUnlockDateStyle() {
    if (document.getElementById('badge-unlock-date-css')) return;
    // Defer until DOM is ready in case this module runs early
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