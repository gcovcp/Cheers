// public/js/ui/clan.js
import { createClan, joinClan, subscribeToClan, getLocalClan, setLocalClan, subscribeToClanFeed, leaveClan, triggerHappyHour, runTruthSync, spawnBoss, cancelBossRaid, markBossExpired } from '../db.js';
import { auth, canSeeFeature } from '../auth.js';
import { getAdjustedDate } from './shared.js';
import { BADGES_CONFIG, awardExternalBadges } from './badges.js';
import { calculateXP, calculateBadgeXP, getLevelInfo } from './levels.js';
import { BOSSES_CONFIG } from './bosses.js';
import { getNormalizedABV, escapeHtml, toDateObj } from '../utils/alcohol.js';

let currentUnsubClan = null;
let currentUnsubFeed = null;
let initializedClanCode = null;
let subscribedMembersKey = null;
let processedBossOutcomes = new Set();

let clanRankMode     = 'month';
let cachedClanData   = null;
let cachedDrinks     = [];

let bookieModeActive = false;
let showBossArena    = true;

export function renderClanView(force = false) {
    if (!auth.currentUser) return;

    const container = document.getElementById('page-clan');
    if (!container) return;

    const clanCode = getLocalClan();

    if (!clanCode) {
        if (currentUnsubClan) { currentUnsubClan(); currentUnsubClan = null; }
        if (currentUnsubFeed) { currentUnsubFeed(); currentUnsubFeed = null; }
        initializedClanCode = null;
        subscribedMembersKey = null;
        renderLobby(container);
    } else {
        // Avoid tearing down DOM and Firestore listeners on every drink/toggle update
        if (!force && initializedClanCode === clanCode && currentUnsubClan) {
            return;
        }
        initializedClanCode = clanCode;
        renderDashboard(container, clanCode);
    }
}

function getUserBadgeEmojis(clanData, uid) {
    if (!clanData.memberBadges || !clanData.memberBadges[uid]) return "";
    const displayedIds = clanData.memberBadges[uid];
    if (!Array.isArray(displayedIds)) return "";
    return displayedIds.map(id => {
        const b = BADGES_CONFIG.find(x => x.id === id);
        return b ? b.icon : '';
    }).join('');
}

function getReigningChamp(clanData) {
    const now    = getAdjustedDate(new Date());
    let pYear    = now.getFullYear();
    let pMonth   = now.getMonth() - 1;

    if (pMonth < 0) { pMonth = 11; pYear--; }

    let topUid = null, maxVol = 0;

    if (clanData.stats && clanData.stats[pYear] && clanData.stats[pYear][pMonth]) {
        const monthStats = clanData.stats[pYear][pMonth];
        for (const [uid, vol] of Object.entries(monthStats)) {
            if (uid === 'total') continue; 
            if (vol > maxVol) { maxVol = vol; topUid = uid; }
        }
    }
    return { uid: topUid, volume: maxVol, monthIndex: pMonth };
}

function renderLobby(container) {
    container.innerHTML = `
        <div class="card" style="text-align:center; padding:40px 20px;">
            <span class="material-symbols-rounded" style="font-size:64px; color:var(--accent-primary); margin-bottom:20px;">diversity_3</span>
            <h2 style="margin:0 0 10px 0; color:var(--text-primary);">Join the Party</h2>
            <p style="color:var(--text-secondary); margin-bottom:30px;">Create a clan to track drinks with friends.</p>

            <div style="margin-bottom:20px;">
                <input id="inClanCode" type="text" placeholder="Enter Clan Code (e.g. X9B2A1)"
                    style="width:100%; padding:14px; border-radius:8px; border:1px solid var(--border-color);
                           background:var(--bg-app); color:white; text-align:center;
                           text-transform:uppercase; letter-spacing:2px; font-weight:bold; margin-bottom:10px;">
                <button id="btnJoin" class="drink-btn" style="width:100%; justify-content:center;">Join Clan</button>
            </div>

            <div style="display:flex; align-items:center; margin:20px 0;">
                <div style="flex:1; height:1px; background:var(--border-color);"></div>
                <span style="padding:0 10px; color:var(--text-secondary); font-size:12px;">OR</span>
                <div style="flex:1; height:1px; background:var(--border-color);"></div>
            </div>

            <input id="inNewClanName" type="text" placeholder="New Clan Name"
                style="width:100%; padding:14px; border-radius:8px; border:1px solid var(--border-color);
                       background:var(--bg-app); color:white; text-align:center; margin-bottom:10px;">
            <button id="btnCreate" class="drink-btn bg-beer" style="width:100%; justify-content:center;">Create New Clan</button>
        </div>
    `;

    document.getElementById('btnJoin').onclick = async () => {
        const code = document.getElementById('inClanCode').value.trim();
        if (code.length < 6) return alert("Invalid Code");
        try {
            await joinClan(code, auth.currentUser);
            setLocalClan(code);
        } catch (e) { alert("Error: " + e.message); }
    };

    document.getElementById('btnCreate').onclick = async () => {
        const name = document.getElementById('inNewClanName').value.trim();
        if (!name) return alert("Enter a name");
        try {
            const code = await createClan(name, auth.currentUser);
            setLocalClan(code);
        } catch (e) { alert("Could not create clan"); }
    };
}

function renderDashboard(container, clanCode) {
    const showHof    = true;
    const showBookie = true;

    const showRadar      = canSeeFeature(auth.currentUser, 'partyRadar');
    const showHappyHour  = canSeeFeature(auth.currentUser, 'happyHour');
    const hasGodControls = showHappyHour || showRadar;

    container.innerHTML = `
        ${hasGodControls ? `
        <div style="margin-bottom:15px; padding:12px; background:rgba(255,215,0,0.05);
                    border:1px solid rgba(255,215,0,0.3); border-radius:8px;
                    display:flex; gap:8px; align-items:center; justify-content:center; overflow-x:auto;">
            <span style="font-size:10px; font-weight:bold; color:#FFD700;
                         text-transform:uppercase; letter-spacing:1px; margin-right:4px;">VIP</span>
            ${showHappyHour ? `<button id="btnTriggerHH" style="background:var(--bg-card); border:1px solid #E91E63; color:#E91E63; padding:6px 10px; border-radius:12px; font-size:11px; font-weight:bold; cursor:pointer; flex-shrink:0; transition:all 0.2s;">🍻 Happy Hour</button>` : ''}
            <button id="btnOpenBossSpawner" style="background:var(--bg-card); border:1px solid #9C27B0; color:#9C27B0; padding:6px 10px; border-radius:12px; font-size:11px; font-weight:bold; cursor:pointer; flex-shrink:0; transition:all 0.2s;">👾 Summon Boss</button>
        </div>` : ''}

        <div id="happyHourBannerContainer"></div>

        <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:start;">
                <div>
                    <h2 id="clanNameDisplay" style="margin:0; color:var(--accent-primary);">Loading...</h2>
                    <div style="display:flex; align-items:center; gap:8px; margin-top:4px;">
                        <span style="font-size:12px; color:var(--text-secondary);">CODE:</span>
                        <span style="font-family:monospace; font-weight:bold; font-size:14px;
                                     background:rgba(255,255,255,0.1); padding:2px 6px; border-radius:4px;">
                            ${clanCode}
                        </span>
                    </div>
                </div>
                <div style="display:flex; gap:12px; align-items:center;">
                    ${showHof ? `<button id="btnOpenHof" style="background:none; border:none; color:#FFD700; cursor:pointer;" title="Hall of Fame"><span class="material-symbols-rounded" style="font-size:28px;">account_balance</span></button>` : ''}
                    <button id="btnLeaveClan" style="background:none; border:none; color:#E53935; cursor:pointer;" title="Leave Clan">
                        <span class="material-symbols-rounded" style="font-size:24px;">logout</span>
                    </button>
                </div>
            </div>
        </div>

        <div class="card" id="clanMainContentArea">
            <div style="text-align:center; padding:20px; color:var(--text-secondary);">Loading Arena...</div>
        </div>

        ${hasGodControls ? `
        <div class="card" style="background:linear-gradient(145deg, #1a1a1a, #222); border:1px dashed var(--accent-primary); margin-bottom: 15px;">
            <div style="font-size:11px; text-transform:uppercase; letter-spacing:1px; color:var(--accent-primary); margin-bottom:10px; font-weight:bold; display:flex; align-items:center; gap:4px;">
                <span class="material-symbols-rounded" style="font-size:14px;">admin_panel_settings</span> Clan Management
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                ${showRadar ? `<button id="btnOpenRadar" style="flex:1; background:var(--bg-card); border:1px solid #00BCD4; color:#00BCD4; padding:10px; border-radius:12px; font-size:12px; font-weight:bold; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:5px;">
                    <span class="material-symbols-rounded" style="font-size:16px;">radar</span> Party Radar
                </button>` : ''}
                <button id="btnForceSync" style="flex:1; background:var(--bg-card); border:1px solid #4CAF50; color:#4CAF50; padding:10px; border-radius:12px; font-size:12px; font-weight:bold; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:5px;">
                    <span class="material-symbols-rounded" style="font-size:16px;">sync</span> Force Sync
                </button>
                <button id="btnExport2026" style="flex:1 1 100%; background:var(--bg-card); border:1px solid #B388FF; color:#B388FF; padding:10px; border-radius:12px; font-size:12px; font-weight:bold; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:5px;">
                    <span class="material-symbols-rounded" style="font-size:16px;">download</span> Export 2026 JSON
                </button>
            </div>
        </div>
        ` : ''}

        <div class="card">
            <div style="font-size:11px; text-transform:uppercase; letter-spacing:1px;
                        color:var(--text-secondary); margin-bottom:10px;">Recent Activity</div>
            <ul id="activityFeed" class="ranking-list"></ul>
        </div>
    `;

    if (showHof)       document.getElementById('btnOpenHof').onclick   = openClanHallOfFame;
    
    if (hasGodControls) {
        const btnBoss = document.getElementById('btnOpenBossSpawner');
        if (btnBoss) btnBoss.onclick = openBossSpawner;

        const btnRadar = document.getElementById('btnOpenRadar');
        if (btnRadar) btnRadar.onclick = openPartyRadar;

        const btnSync = document.getElementById('btnForceSync');
        if (btnSync) btnSync.onclick = () => {
            if (confirm("Run the Absolute Truth Sync to catch uncounted drinks from legacy apps?")) {
                runTruthSync();
            }
        };

        const btnExport = document.getElementById('btnExport2026');
        if (btnExport) btnExport.onclick = () => {
            if (window.exportDrinksJSON) window.exportDrinksJSON(2026);
        };
    }

    if (showHappyHour) {
        document.getElementById('btnTriggerHH').onclick = () => {
            const starterName = auth.currentUser.displayName || auth.currentUser.email.split('@')[0];
            const isHHActive  = cachedClanData && cachedClanData.happyHourEnds && cachedClanData.happyHourEnds > Date.now();
            if (isHHActive) {
                if (confirm("End Happy Hour early?")) triggerHappyHour(clanCode, starterName, true);
            } else {
                if (confirm("Trigger Global Happy Hour for 60 Minutes?")) triggerHappyHour(clanCode, starterName, false);
            }
        };
    }

    document.getElementById('btnLeaveClan').onclick = async () => {
        if (confirm("Are you sure you want to leave this clan?")) {
            await leaveClan(clanCode, auth.currentUser.uid);
            setLocalClan(null);
        }
    };

    if (currentUnsubClan) currentUnsubClan();
    if (currentUnsubFeed) { currentUnsubFeed(); currentUnsubFeed = null; }
    subscribedMembersKey = null;

    currentUnsubClan = subscribeToClan(clanCode, (clanData) => {
        if (!clanData) return setLocalClan(null);

        cachedClanData = clanData;
        const nameDisplay = document.getElementById('clanNameDisplay');
        if (nameDisplay) nameDisplay.innerText = clanData.name;

        checkHappyHourState(clanData);
        checkClanBadgesAndBossOutcome(clanCode, clanData);

        const members = Array.isArray(clanData.members) ? clanData.members : [];
        const membersKey = [...members].sort().join(',');

        // Only re-subscribe to the 150-drink clan feed if membership actually changed
        if (membersKey !== subscribedMembersKey) {
            subscribedMembersKey = membersKey;
            if (currentUnsubFeed) currentUnsubFeed();

            currentUnsubFeed = subscribeToClanFeed(members, (allDrinks) => {
                cachedDrinks = allDrinks;
                updateMainContentArea(cachedClanData || clanData, allDrinks);
                renderFeed(cachedClanData || clanData, allDrinks);
            }, (error) => {
                console.warn("ClanFeed snapshot error (likely logout):", error.code);
            });
        } else {
            // Clan doc updated (boss HP, happy hour, stats) -> re-render using cached feed without extra Firestore reads
            updateMainContentArea(clanData, cachedDrinks);
            renderFeed(clanData, cachedDrinks);
        }
    }, (error) => {
        console.warn("Clan snapshot error (likely logout):", error.code);
    });
}

function checkClanBadgesAndBossOutcome(clanCode, clanData) {
    const uid = auth.currentUser?.uid;
    if (!uid || !clanData) return;

    const earned = [];

    // 1. Check Unbeaten (3 consecutive completed monthly #1 ranks in clan)
    if (clanData.stats) {
        const now = getAdjustedDate(new Date());
        const curYM = now.getFullYear() * 12 + now.getMonth();
        const completedMonths = [];

        for (const [yStr, yObj] of Object.entries(clanData.stats)) {
            if (yStr === 'allTime' || yStr === 'allTimeXP' || isNaN(yStr) || !yObj) continue;
            const y = parseInt(yStr, 10);
            for (const [mStr, mObj] of Object.entries(yObj)) {
                if (mStr === 'total' || isNaN(mStr) || !mObj) continue;
                const m = parseInt(mStr, 10);
                const ym = y * 12 + m;
                if (ym >= curYM) continue;
                let topUid = null, maxVol = 0;
                for (const [memberUid, vol] of Object.entries(mObj)) {
                    if (memberUid === 'total') continue;
                    const v = Number(vol) || 0;
                    if (v > maxVol) { maxVol = v; topUid = memberUid; }
                }
                if (topUid) completedMonths.push({ ym, topUid });
            }
        }
        completedMonths.sort((a, b) => a.ym - b.ym);
        let winStreak = 0;
        let prevYm = null;
        for (const item of completedMonths) {
            if (item.topUid === uid) {
                winStreak = (prevYm !== null && item.ym === prevYm + 1) ? winStreak + 1 : 1;
                if (winStreak >= 3) { earned.push('unbeaten'); break; }
            } else {
                winStreak = 0;
            }
            prevYm = item.ym;
        }
    }

    // 2. Check Boss Raid outcome badges (expired / defeated pacifist / monster_slayer)
    const boss = clanData.activeBoss;
    if (boss) {
        const raidKey = `${boss.raidId || boss.id}_${boss.status}`;
        if (boss.status === 'active' && boss.endsAt && boss.endsAt <= Date.now()) {
            if (!processedBossOutcomes.has(`${raidKey}_expire`)) {
                processedBossOutcomes.add(`${raidKey}_expire`);
                markBossExpired(clanCode).catch(() => {});
                earned.push('dungeon_break');
            }
        } else if (boss.status === 'expired' && !processedBossOutcomes.has(raidKey)) {
            processedBossOutcomes.add(raidKey);
            earned.push('dungeon_break');
        } else if (boss.status === 'defeated' && !processedBossOutcomes.has(raidKey)) {
            processedBossOutcomes.add(raidKey);
            const board = boss.damageLeaderboard || {};
            const myDmg = Number(board[uid]) || 0;
            if (myDmg === 0) earned.push('the_pacifist');
            if (myDmg > 0) {
                if (Number(boss.difficulty) >= 1.5) earned.push('david_v_goliath');
                if (boss.startedAt && boss.defeatedAt && (boss.defeatedAt - boss.startedAt) <= 12 * 3600 * 1000) {
                    earned.push('blitzkrieg');
                }
                const leaders = Object.entries(board).sort((a, b) => b[1] - a[1]);
                if (leaders.length > 0 && leaders[0][0] === uid) earned.push('the_mvp');
                if (boss.maxHp > 0 && myDmg >= boss.maxHp * 0.75) earned.push('arise');
            }
        }
    }

    // 3. Monster Slayer (all 6 unique bosses defeated)
    if (clanData.bossKills) {
        const allSix = Object.keys(BOSSES_CONFIG);
        if (allSix.every(id => (Number(clanData.bossKills[id]) || 0) > 0)) {
            earned.push('monster_slayer');
        }
    }

    if (earned.length > 0) {
        awardExternalBadges(earned);
    }
}

function openBossSpawner() {
    let modal = document.getElementById('bossSpawnerModal');
    if (!modal) {
        modal           = document.createElement('div');
        modal.id        = 'bossSpawnerModal';
        modal.className = 'modal-overlay';
        document.querySelector('.app-container').appendChild(modal);
    }

    const hasActiveBoss = cachedClanData && cachedClanData.activeBoss && cachedClanData.activeBoss.status === "active";

    modal.innerHTML = `
        <div class="modal-content" style="border:2px solid #9C27B0; max-width:350px;">
            <div class="modal-header">
                <span class="modal-title" style="color:#9C27B0; display:flex; align-items:center; gap:8px;">
                    <span class="material-symbols-rounded">swords</span> Summon Raid
                </span>
                <button class="modal-close" onclick="document.getElementById('bossSpawnerModal').style.display='none'">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
            <div style="margin-top: 10px;">
                <p style="font-size: 10px; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Select Clan Boss</p>
                <div style="display:flex; flex-direction: column; gap:10px; margin-bottom:20px;">
                    <select id="bossSelect" class="form-input" style="padding:10px; font-size:14px; width:100%;">
                        <option value="kraken">🦑 The Kraken</option>
                        <option value="elementalist">🔥 Spirit Elementalist</option>
                        <option value="wraith">👻 Midnight Wraith</option>
                        <option value="glutton">🍔 The Glutton</option>
                        <option value="chimera">🦄 The Chimera</option>
                        <option value="hivemind">🧠 The Hive Mind</option>
                    </select>
                    <select id="bossDiff" class="form-input" style="padding:10px; font-size:14px; width:100%;">
                        <option value="0.75">Easy (0.75x HP)</option>
                        <option value="1" selected>Normal (1x HP)</option>
                        <option value="1.5">Hard (1.5x HP)</option>
                    </select>
                </div>
                <button class="btn-primary" style="background: #E91E63; color: white; border: none; font-size: 14px; padding: 12px; width:100%; margin-bottom: 10px;" 
                        onclick="window._summonBoss(); document.getElementById('bossSpawnerModal').style.display='none';">
                    Summon Boss Raid (48h)
                </button>
                ${hasActiveBoss ? `
                <button class="btn-primary" style="background: transparent; border: 1px solid #F44336; color: #F44336; font-size: 12px; padding: 10px; width:100%;" 
                        onclick="window._cancelBoss(); document.getElementById('bossSpawnerModal').style.display='none';">
                    Cancel Active Raid
                </button>` : ''}
            </div>
        </div>
    `;
    modal.style.display = 'flex';
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
}

function updateMainContentArea(clanData, drinks) {
    const area = document.getElementById('clanMainContentArea');
    if (!area) return;

    const hasActiveBoss = Boolean(
        clanData.activeBoss &&
        clanData.activeBoss.status === "active" &&
        (!clanData.activeBoss.endsAt || clanData.activeBoss.endsAt > Date.now())
    );

    if (hasActiveBoss) {
        area.innerHTML = `
            <div style="display:flex; justify-content:center; margin-bottom: 15px;">
                <div style="background: var(--bg-app); border-radius: 12px; padding: 4px; display: inline-flex; border: 1px solid var(--border-color);">
                    <button id="btnToggleBoss" style="background: ${showBossArena ? '#E91E63' : 'transparent'}; color: ${showBossArena ? '#fff' : 'var(--text-secondary)'}; border: none; padding: 6px 16px; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer; transition: all 0.2s; display:flex; align-items:center; gap:4px;">
                        <span class="material-symbols-rounded" style="font-size:14px;">swords</span> Raid
                    </button>
                    <button id="btnToggleLeaderboard" style="background: ${!showBossArena ? 'var(--accent-primary)' : 'transparent'}; color: ${!showBossArena ? '#000' : 'var(--text-secondary)'}; border: none; padding: 6px 16px; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer; transition: all 0.2s; display:flex; align-items:center; gap:4px;">
                        <span class="material-symbols-rounded" style="font-size:14px;">leaderboard</span> Ranks
                    </button>
                </div>
            </div>
            <div id="clanSubArea"></div>
        `;

        document.getElementById('btnToggleBoss').onclick = () => {
            showBossArena = true;
            updateMainContentArea(clanData, drinks);
        };
        document.getElementById('btnToggleLeaderboard').onclick = () => {
            showBossArena = false;
            updateMainContentArea(clanData, drinks);
        };

        const subArea = document.getElementById('clanSubArea');
        if (showBossArena) {
            renderBossArena(subArea, clanData);
        } else {
            renderStandardLeaderboard(subArea, clanData, drinks);
        }
    } else {
        showBossArena = true; 
        renderStandardLeaderboard(area, clanData, drinks);
    }
}

function renderBossArena(area, clanData) {
    const boss = clanData.activeBoss;
    const hpPercent = Math.max(0, Math.min(100, (boss.currentHp / boss.maxHp) * 100));
    
    let timeRemaining = boss.endsAt - Date.now();
    let timeString = "Raid Over";
    let timeColor = "#FF5252";
    
    if (timeRemaining > 0) {
        const hrs = Math.floor(timeRemaining / (1000 * 60 * 60));
        const mins = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
        timeString = `${hrs}h ${mins}m remaining`;
        timeColor = hrs < 12 ? "#FFC107" : "var(--text-secondary)";
    }

    let dmgListHTML = '';
    if (boss.damageLeaderboard) {
        const sortedDmg = Object.entries(boss.damageLeaderboard).sort((a, b) => b[1] - a[1]);
        dmgListHTML = sortedDmg.map(([uid, dmg], idx) => {
            const name = escapeHtml(clanData.memberNames?.[uid] || "Unknown");
            const rankColor = idx === 0 ? '#FFD700' : 'var(--text-secondary)';
            return `
            <li style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid rgba(255,255,255,0.05);">
                <span><span style="color:${rankColor}; width:20px; display:inline-block;">#${idx+1}</span> ${name}</span>
                <span style="font-weight:bold; color:var(--accent-primary);">${Math.round(dmg)} DMG</span>
            </li>`;
        }).join('');
    }
    if (!dmgListHTML) dmgListHTML = `<li style="text-align:center; padding:10px; color:var(--text-secondary); font-size:12px;">No damage dealt yet!</li>`;

    area.innerHTML = `
        <div style="position:relative; text-align:center; padding-bottom:15px; border-bottom:1px solid var(--border-color); margin-bottom:15px;">
            
            <button onclick="window._showBossInfo('${boss.id}')" style="position:absolute; top:0; right:0; background:var(--bg-card); border:1px solid var(--border-color); color:var(--text-secondary); width:32px; height:32px; border-radius:16px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 5px rgba(0,0,0,0.2); transition:all 0.2s;" title="Boss Intel">
                <span class="material-symbols-rounded" style="font-size:18px;">help</span>
            </button>
            
            <div style="font-size:10px; text-transform:uppercase; letter-spacing:2px; color:#E91E63; font-weight:bold; margin-bottom:5px;">⚠️ Active Boss Raid ⚠️</div>
            <div style="font-size:54px; margin:10px 0;">${boss.icon}</div>
            <h3 style="margin:0 0 5px 0; color:var(--text-primary); font-size:20px;">${boss.name}</h3>
            <p style="font-size:11px; color:var(--text-secondary); margin:0 0 15px 0; line-height:1.4;">${boss.description}</p>
            
            <div style="font-size:11px; font-weight:bold; color:${timeColor}; margin-bottom:5px;">
                <span class="material-symbols-rounded" style="font-size:14px; vertical-align:text-bottom;">timer</span> ${timeString}
            </div>

            <div style="width:100%; height:16px; background:#111; border-radius:8px; border:1px solid #333; overflow:hidden; position:relative;">
                <div style="width:${hpPercent}%; height:100%; background:linear-gradient(90deg, #E91E63, #FF4081); transition:width 0.5s ease;"></div>
                <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:bold; text-shadow:0 1px 2px black;">
                    ${Math.round(boss.currentHp)} / ${boss.maxHp} HP
                </div>
            </div>
        </div>

        <div style="font-size:11px; text-transform:uppercase; letter-spacing:1px; color:var(--text-secondary); margin-bottom:10px;">Raid Damage Leaders</div>
        <ul style="list-style:none; margin:0; padding:0; font-size:13px;">
            ${dmgListHTML}
        </ul>
    `;
}

window._showBossInfo = (bossId) => {
    const config = BOSSES_CONFIG[bossId];
    if(!config) return;
    
    let modal = document.getElementById('bossInfoModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'bossInfoModal';
        modal.className = 'modal-overlay';
        document.querySelector('.app-container').appendChild(modal);
    }

    modal.innerHTML = `
        <div class="modal-content" style="border:2px solid #E91E63; max-width:350px;">
            <div class="modal-header">
                <span class="modal-title" style="color:#E91E63; display:flex; align-items:center; gap:8px;">
                    <span class="material-symbols-rounded">menu_book</span> Raid Intel
                </span>
                <button class="modal-close" onclick="document.getElementById('bossInfoModal').style.display='none'">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
            <div style="text-align:center; padding: 15px 0;">
                <div style="font-size:48px; margin-bottom:10px;">${config.icon}</div>
                <h3 style="margin:0 0 5px 0; color:var(--text-primary); font-size:20px;">${config.name}</h3>
                <p style="font-size:12px; color:var(--text-secondary); margin:0 0 15px 0; line-height:1.4;">${config.desc}</p>
            </div>
            
            <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:8px; margin-bottom:10px;">
                <div style="font-size:10px; text-transform:uppercase; color:var(--text-secondary); letter-spacing:1px; margin-bottom:4px;">Mechanics</div>
                <div style="font-size:12px; color:var(--text-primary); line-height:1.4;">${config.mechanics}</div>
            </div>
            
            <div style="background:rgba(233,30,99,0.1); padding:12px; border-radius:8px; border:1px solid rgba(233,30,99,0.3);">
                <div style="font-size:10px; text-transform:uppercase; color:#E91E63; letter-spacing:1px; margin-bottom:4px; font-weight:bold;">Weakness</div>
                <div style="font-size:12px; color:var(--text-primary); line-height:1.4;">${config.weakness}</div>
            </div>
        </div>
    `;
    modal.style.display = 'flex';
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
};

function renderStandardLeaderboard(area, clanData, drinks) {
    area.innerHTML = `
        <div class="toggle-container" style="margin-bottom:15px;">
            <button class="toggle-btn" id="btnFilter24h">24h</button>
            <button class="toggle-btn active" id="btnFilterMonth">Month</button>
            <button class="toggle-btn" id="btnFilterYear">Year</button>
        </div>
        <div id="reigningChampContainer" style="margin-bottom:15px;"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span id="lbTitle" style="font-size:11px; text-transform:uppercase; letter-spacing:1px; color:var(--text-secondary);">Leaderboard</span>
            <div style="display:flex; align-items:center; gap:10px;">
                <button id="btnToggleBookie" style="display:flex; align-items:center; gap:4px; background:${bookieModeActive ? '#E91E63' : 'transparent'}; border:1px solid #E91E63; color:${bookieModeActive ? '#fff' : '#E91E63'}; padding:4px 10px; border-radius:12px; cursor:pointer; font-size:9px; font-weight:bold; letter-spacing:0.5px; transition:all 0.2s;">
                    <span class="material-symbols-rounded" style="font-size:12px;">insights</span> BOOKIE: ${bookieModeActive ? 'ON' : 'OFF'}
                </button>
                <span style="font-size:11px; color:var(--accent-primary);">Live</span>
            </div>
        </div>
        <ul id="memberList" class="ranking-list"></ul>
    `;
    
    document.getElementById('btnFilter24h').onclick  = () => updateFilterUI('24h', clanData, drinks);
    document.getElementById('btnFilterMonth').onclick = () => updateFilterUI('month', clanData, drinks);
    document.getElementById('btnFilterYear').onclick  = () => updateFilterUI('year', clanData, drinks);
    
    document.getElementById('btnToggleBookie').onclick = () => {
        bookieModeActive = !bookieModeActive;
        const btnBookie = document.getElementById('btnToggleBookie');
        btnBookie.style.background = bookieModeActive ? '#E91E63' : 'transparent';
        btnBookie.style.color      = bookieModeActive ? '#fff'    : '#E91E63';
        btnBookie.innerHTML        = `<span class="material-symbols-rounded" style="font-size:12px;">insights</span> BOOKIE: ${bookieModeActive ? 'ON' : 'OFF'}`;

        if (clanRankMode !== 'month' && bookieModeActive) {
            document.getElementById('btnFilterMonth').click();
        } else {
            renderLeaderboard(clanData, drinks);
        }
    };

    const btn24h    = document.getElementById('btnFilter24h');
    const btnMonth  = document.getElementById('btnFilterMonth');
    const btnYear   = document.getElementById('btnFilterYear');
    btn24h.classList.toggle('active', clanRankMode === '24h');
    btnMonth.classList.toggle('active', clanRankMode === 'month');
    btnYear.classList.toggle('active', clanRankMode === 'year');

    renderLeaderboard(clanData, drinks);
}

function updateFilterUI(mode, clanData, drinks) {
    clanRankMode = mode;
    document.getElementById('btnFilter24h').classList.toggle('active', mode === '24h');
    document.getElementById('btnFilterMonth').classList.toggle('active', mode === 'month');
    document.getElementById('btnFilterYear').classList.toggle('active', mode === 'year');

    if (mode !== 'month') {
        bookieModeActive = false;
        const bb = document.getElementById('btnToggleBookie');
        if (bb) {
            bb.style.background = 'transparent';
            bb.style.color      = '#E91E63';
            bb.innerHTML        = `<span class="material-symbols-rounded" style="font-size:12px;">insights</span> BOOKIE: OFF`;
        }
    }
    renderLeaderboard(clanData, drinks);
}

function renderLeaderboard(clanData, drinks) {
    if (!auth.currentUser) return;

    const list             = document.getElementById('memberList');
    const lbTitle          = document.getElementById('lbTitle');
    const reigningContainer = document.getElementById('reigningChampContainer');

    if (!list) return;

    const reigningChamp = getReigningChamp(clanData);

    if (reigningContainer) {
        if (reigningChamp.uid && clanRankMode === 'month') {
            const cName = clanData.memberNames[reigningChamp.uid] || "Unknown";
            reigningContainer.innerHTML = `
                <div style="background:linear-gradient(90deg,rgba(255,215,0,0.08),transparent);
                            border:1px solid rgba(255,215,0,0.3); border-radius:8px;
                            padding:8px 12px; display:flex; align-items:center; gap:8px;">
                    <span style="font-size:18px;">👑</span>
                    <div>
                        <div style="font-size:10px; color:#FFD700; font-weight:bold;
                                    text-transform:uppercase; letter-spacing:0.5px;">Reigning Champ</div>
                        <div style="font-size:13px; font-weight:bold; color:var(--text-primary);">${cName}</div>
                    </div>
                    <div style="margin-left:auto; font-size:12px; color:#FFD700; font-weight:bold;">
                        ${(reigningChamp.volume / 1000).toFixed(1)} L
                    </div>
                </div>
            `;
        } else {
            reigningContainer.innerHTML = '';
        }
    }

    const scores = {};
    const nowReal       = new Date();
    const todayAdjusted = getAdjustedDate(nowReal);
    const currentYear   = todayAdjusted.getFullYear();
    const currentMonth  = todayAdjusted.getMonth();

    if (clanRankMode === 'year')       lbTitle.innerText = `Leaderboard (${currentYear})`;
    else if (clanRankMode === 'month') lbTitle.innerText = `Leaderboard (${todayAdjusted.toLocaleString('default', { month: 'long' })})`;
    else                               lbTitle.innerText = `Leaderboard (Last 24h)`;

    let bookieMultiplier = 1;
    if (bookieModeActive && clanRankMode === 'month') {
        const daysPassed  = Math.max(1, todayAdjusted.getDate());
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        bookieMultiplier  = daysInMonth / daysPassed;
    }

    clanData.members.forEach(uid => {
        let vol = 0;
        if (clanRankMode === 'year') {
            vol = clanData.stats?.[currentYear]?.total?.[uid] || 0;
        } 
        else if (clanRankMode === 'month') {
            vol = clanData.stats?.[currentYear]?.[currentMonth]?.[uid] || 0;
        } 
        else if (clanRankMode === '24h') {
            drinks.forEach(d => {
                if (d.uid === uid) {
                    const dDateReal = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
                    if ((nowReal - dDateReal) / (1000 * 60 * 60) <= 24) vol += (Number(d.volume) || 0);
                }
            });
        }
        scores[uid] = vol;
    });

    const leaderboard = clanData.members.map(uid => ({
        uid,
        name:    escapeHtml(clanData.memberNames?.[uid] || "Unknown"),
        volume:  bookieModeActive ? (scores[uid] * bookieMultiplier) : scores[uid],
        badges:  getUserBadgeEmojis(clanData, uid)
    })).sort((a, b) => b.volume - a.volume);

    list.innerHTML = leaderboard.map((player, index) => {
        const isMe       = (player.uid === auth.currentUser.uid) ? " <span style='opacity:0.5'>(You)</span>" : "";
        const rankColor  = index === 0 ? '#FFD700' : (index === 1 ? '#C0C0C0' : (index === 2 ? '#CD7F32' : 'var(--accent-primary)'));
        const medal      = index === 0 ? '👑 ' : '';
        const volLiters  = (player.volume / 1000).toFixed(1);
        const volDisplay = bookieModeActive
            ? `<span style="font-size:10px; color:#E91E63; margin-right:6px;">PROJ:</span>${volLiters} L`
            : `${volLiters} L`;

        const isReigningChamp = (player.uid === reigningChamp.uid);
        const nameColor = isReigningChamp ? '#FFD700' : 'var(--text-primary)';
        const rowBg     = isReigningChamp ? 'background:linear-gradient(90deg,rgba(255,215,0,0.05) 0%,transparent 100%);' : '';

        return `
        <li class="ranking-item" style="${rowBg}">
            <span class="ranking-rank" style="color:${rankColor}; width:30px;">#${index + 1}</span>
            <span class="ranking-date"
                  style="color:${nameColor}; font-weight:bold; display:flex; align-items:center;
                         gap:4px; cursor:pointer; flex:1;"
                  onclick="window._openPlayerWiki && window._openPlayerWiki('${player.uid}')">
                ${medal}${player.name}${isMe}
                <span style="font-size:14px; margin-left:4px; letter-spacing:2px;">${player.badges}</span>
            </span>
            <span class="ranking-val" style="font-family:monospace;">${volDisplay}</span>
        </li>`;
    }).join('');
}

function checkHappyHourState(clanData) {
    const bannerContainer = document.getElementById('happyHourBannerContainer');
    const btnTriggerHH    = document.getElementById('btnTriggerHH');
    if (!bannerContainer) return;

    const isHappyHourActive = clanData.happyHourEnds && clanData.happyHourEnds > Date.now();
    let styleTag = document.getElementById('happy-hour-styles');

    if (isHappyHourActive) {
        bannerContainer.innerHTML = `
            <div style="background:linear-gradient(90deg, #E91E63, #9C27B0); border:2px solid #FF4081;
                        color:white; text-align:center; padding:12px; border-radius:12px;
                        margin-bottom:15px; box-shadow:0 0 15px rgba(233,30,99,0.5);">
                <div style="font-size:16px; font-weight:900; letter-spacing:1px;">🍻 HAPPY HOUR 🍻</div>
                <div style="font-size:11px; margin-top:4px;">
                    Initiated by <b style="color:#FFD700">${(clanData.happyHourStarter || 'A VIP').toUpperCase()}</b>
                </div>
            </div>
        `;

        if (!styleTag) {
            styleTag          = document.createElement('style');
            styleTag.id       = 'happy-hour-styles';
            styleTag.innerHTML = `
                .app-container { background-color:#1a0524 !important; transition:background-color 1s ease; }
                .card { border-color:#E91E63 !important; box-shadow:inset 0 0 10px rgba(233,30,99,0.1); }
            `;
            document.head.appendChild(styleTag);
        }

        if (btnTriggerHH) {
            btnTriggerHH.innerHTML         = '🛑 End Happy Hour';
            btnTriggerHH.style.borderColor = '#FF5252';
            btnTriggerHH.style.color       = '#FF5252';
        }
    } else {
        bannerContainer.innerHTML = '';
        if (styleTag) styleTag.remove();

        if (btnTriggerHH) {
            btnTriggerHH.innerHTML         = '🍻 Happy Hour';
            btnTriggerHH.style.borderColor = '#E91E63';
            btnTriggerHH.style.color       = '#E91E63';
        }
    }
}

function openPlayerWiki(uid) {
    if (!cachedClanData) return;
    if (!auth.currentUser) return;

    const playerName = cachedClanData.memberNames[uid] || "Unknown";
    const drinkXP = cachedClanData.stats?.allTimeXP?.[uid] || 0;
    const unlockedBadges  = cachedClanData.memberUnlockedBadges?.[uid] || cachedClanData.memberBadges?.[uid] || [];
    const unlockDates     = cachedClanData.memberBadgeUnlockDates?.[uid] || {};

    const badgeXP    = calculateBadgeXP(unlockedBadges, BADGES_CONFIG);
    const totalXP    = drinkXP + badgeXP;
    const levelInfo  = getLevelInfo(totalXP);

    if (!document.getElementById('wiki-styles')) {
        const s = document.createElement('style');
        s.id = 'wiki-styles';
        s.innerHTML = `
            .wiki-badge-card { background: var(--bg-app); border: 1px solid var(--border-color); border-radius: 12px; padding: 12px 6px 10px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 4px; position: relative; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
            .wiki-badge-card:active { transform: scale(0.95); }
            @keyframes pulseLegendary { 0% { box-shadow: 0 0 10px #E91E63, inset 0 0 5px #E91E63; border-color: #E91E63; } 50% { box-shadow: 0 0 25px #FF4081, inset 0 0 15px #FF4081; border-color: #FF4081; } 100% { box-shadow: 0 0 10px #E91E63, inset 0 0 5px #E91E63; border-color: #E91E63; } }
            @keyframes pulseMythic { 0% { box-shadow: 0 0 8px #00BCD4, 0 0 16px #7B68EE; border-color: #00BCD4; } 33% { box-shadow: 0 0 12px #7B68EE, 0 0 24px #E91E63; border-color: #7B68EE; } 66% { box-shadow: 0 0 12px #E91E63, 0 0 24px #00BCD4; border-color: #E91E63; } 100% { box-shadow: 0 0 8px #00BCD4, 0 0 16px #7B68EE; border-color: #00BCD4; } }
            .wiki-badge-sheet { position: fixed; bottom: -100%; left: 50%; transform: translateX(-50%); width: min(420px, 96vw); background: var(--bg-card); border-radius: 20px 20px 0 0; border: 1px solid var(--border-color); border-bottom: none; padding: 20px 20px 32px; z-index: 99997; transition: bottom 0.35s cubic-bezier(.4,0,.2,1); box-shadow: 0 -8px 32px rgba(0,0,0,0.5); }
            .wiki-badge-sheet.open { bottom: 0; }
            .wiki-sheet-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 99996; display: none; }
            .wiki-sheet-backdrop.open { display: block; }
        `;
        document.head.appendChild(s);
    }

    const rarityStyles = {
        common:    { border: '#888',    glow: 'none',                              bg: 'transparent',                                           label: 'Common',    labelColor: '#888' },
        rare:      { border: '#C0C0C0', glow: '0 0 8px rgba(192,192,192,0.3)',     bg: 'linear-gradient(145deg,var(--bg-card),rgba(192,192,192,0.05))', label: 'Rare',   labelColor: '#C0C0C0' },
        epic:      { border: '#FFD700', glow: '0 0 12px rgba(255,215,0,0.5)',      bg: 'linear-gradient(145deg,var(--bg-card),rgba(255,215,0,0.1))',    label: 'Epic',   labelColor: '#FFD700' },
        legendary: { border: '#E91E63', glow: '0 0 14px rgba(233,30,99,0.5)',      bg: 'linear-gradient(145deg,var(--bg-card),rgba(233,30,99,0.15))',   label: 'Legendary', labelColor: '#E91E63' },
        mythic:    { border: '#00BCD4', glow: '0 0 20px rgba(0,188,212,0.5)',      bg: 'linear-gradient(145deg,var(--bg-card),rgba(0,188,212,0.1),rgba(123,104,238,0.1))', label: 'Mythic', labelColor: '#00BCD4' },
    };

    const badgesToShow = BADGES_CONFIG.filter(badge => unlockedBadges.includes(badge.id));
    const rarityValues = { common: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
    badgesToShow.sort((a, b) => {
        if (rarityValues[a.rarity] !== rarityValues[b.rarity]) return rarityValues[b.rarity] - rarityValues[a.rarity];
        return (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0);
    });

    const unlockedCount = badgesToShow.length;

    const badgeGridHTML = badgesToShow.length === 0
        ? `<div style="grid-column:1/-1; text-align:center; padding:24px 0; color:var(--text-secondary); font-size:13px;">No badges unlocked yet 🍺</div>`
        : badgesToShow.map((badge, idx) => {
        const isSecret    = badge.hidden;
        const rs          = rarityStyles[badge.rarity] || rarityStyles.common;
        const unlockDate  = unlockDates[badge.id] || null;

        let dateChip = '';
        if (unlockDate) {
            const d = new Date(unlockDate);
            const dateStr = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
            dateChip = `<div style="font-size:8px; color:var(--text-secondary); margin-top:2px; line-height:1.2; text-align:center;">${dateStr}</div>`;
        } else {
            dateChip = `<div style="font-size:8px; color:var(--text-secondary); margin-top:2px; opacity:0.45; text-align:center;">Date unknown</div>`;
        }

        let rarityStar = '';
        if (badge.rarity === 'rare')      rarityStar = '<span style="color:#C0C0C0;font-size:9px;position:absolute;top:4px;left:5px;">★</span>';
        if (badge.rarity === 'epic')      rarityStar = '<span style="color:#FFD700;font-size:9px;position:absolute;top:4px;left:5px;">★★</span>';
        if (badge.rarity === 'legendary') rarityStar = '<span style="color:#E91E63;font-size:9px;position:absolute;top:4px;left:5px;">★★★</span>';
        if (badge.rarity === 'mythic')    rarityStar = '<span style="background:linear-gradient(90deg,#00BCD4,#7B68EE,#E91E63);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:9px;position:absolute;top:4px;left:5px;font-weight:bold;">✦✦✦</span>';

        const secretPill = isSecret ? `<div style="position:absolute;top:4px;right:4px;background:#111;color:#fff; font-size:7px;padding:1px 4px;border-radius:6px;font-weight:bold; letter-spacing:0.5px;border:1px solid rgba(255,255,255,0.15);">SECRET</div>` : '';
        let extraAnimation = '';
        if (badge.rarity === 'legendary') extraAnimation = 'animation:pulseLegendary 2s infinite;';
        if (badge.rarity === 'mythic')    extraAnimation = 'animation:pulseMythic 3s infinite; border-width:2px;';

        const cardStyle = `border-color:${rs.border}; box-shadow:${rs.glow}; background:${rs.bg}; ${extraAnimation}`;

        return `
            <div class="wiki-badge-card" style="${cardStyle}" data-badge-idx="${idx}" onclick="window._wikiShowSheet(${idx})">
                ${rarityStar}${secretPill}
                <div style="font-size:26px; line-height:1;">${badge.icon}</div>
                <div style="font-size:9px; font-weight:bold; line-height:1.2; color:${badge.rarity === 'legendary' ? '#E91E63' : (badge.rarity === 'mythic' ? '#00BCD4' : 'var(--text-primary)')}; padding:0 2px;">${badge.name}</div>
                <div style="width:6px;height:6px;border-radius:50%;background:${rs.border}; margin-top:1px;flex-shrink:0;"></div>
                ${dateChip}
            </div>
        `;
    }).join('');

    let modal = document.getElementById('playerWikiModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'playerWikiModal';
        modal.className = 'modal-overlay';
        document.querySelector('.app-container').appendChild(modal);
    }

    modal.innerHTML = `
        <div class="modal-content" style="max-width:420px; padding-bottom:16px;">
            <div class="modal-header">
                <div style="display:flex; align-items:center; gap:10px;">
                    <span class="material-symbols-rounded" style="color:var(--accent-primary); font-size:26px;">person_search</span>
                    <span class="modal-title" style="margin:0;">${playerName}</span>
                </div>
                <button class="modal-close" onclick="document.getElementById('playerWikiModal').style.display='none'; document.getElementById('wikiBadgeBackdrop').classList.remove('open'); document.getElementById('wikiBadgeSheet').classList.remove('open');">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>

            <div style="display:flex; align-items:center; gap:12px; padding:14px 0 14px; border-bottom:1px solid var(--border-color);">
                <div style="flex-shrink:0; width:52px; height:52px; border-radius:14px; background:linear-gradient(135deg,${levelInfo.color},${levelInfo.color}88); display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:900; color:#000; box-shadow:0 4px 12px ${levelInfo.color}44;">
                    ${levelInfo.level}
                </div>
                <div style="flex:1;">
                    <div style="font-size:15px; font-weight:bold; color:${levelInfo.color};">${levelInfo.title}</div>
                    <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">${levelInfo.totalXP.toLocaleString()} XP</div>
                    ${!levelInfo.isMaxLevel ? `<div style="margin-top:6px; height:4px; width:140px; background:rgba(255,255,255,0.08); border-radius:2px; overflow:hidden;"><div style="height:100%; width:${levelInfo.progress}%; background:linear-gradient(90deg,${levelInfo.color},${levelInfo.color}88); border-radius:2px;"></div></div>` : ''}
                </div>
                <div style="text-align:center; flex-shrink:0;">
                    <div style="font-size:20px; font-weight:900; color:var(--accent-primary);">${unlockedCount}</div>
                    <div style="font-size:9px; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.5px;">Badges</div>
                </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0 10px;">
                <span style="font-size:10px; text-transform:uppercase; letter-spacing:1px; color:var(--text-secondary);">Unlocked Badges</span>
                <span style="font-size:10px; color:var(--text-secondary);">Tap any badge for details</span>
            </div>

            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:7px;">
                ${badgeGridHTML}
            </div>
        </div>

        <div id="wikiBadgeBackdrop" class="wiki-sheet-backdrop" onclick="document.getElementById('wikiBadgeBackdrop').classList.remove('open'); document.getElementById('wikiBadgeSheet').classList.remove('open');"></div>
        <div id="wikiBadgeSheet" class="wiki-badge-sheet">
            <div style="width:36px; height:4px; background:var(--border-color); border-radius:2px; margin:0 auto 16px; cursor:pointer;" onclick="document.getElementById('wikiBadgeBackdrop').classList.remove('open'); document.getElementById('wikiBadgeSheet').classList.remove('open');"></div>
            <div id="wikiBadgeSheetContent"></div>
        </div>
    `;

    window._wikiShowSheet = (idx) => {
        const badge      = badgesToShow[idx];
        const isSecret   = badge.hidden;
        const rs         = rarityStyles[badge.rarity] || rarityStyles.common;
        const unlockDate = unlockDates[badge.id] || null;

        let dateLabel = unlockDate ? new Date(unlockDate).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Before dates were tracked';

        document.getElementById('wikiBadgeSheetContent').innerHTML = `
            <div style="display:flex; align-items:center; gap:14px; margin-bottom:14px;">
                <div style="font-size:44px; line-height:1;">${badge.icon}</div>
                <div>
                    <div style="font-size:16px; font-weight:bold; color:var(--text-primary);">${badge.name} ${isSecret ? `<span style="font-size:9px; background:#333; color:#fff; padding:2px 5px; border-radius:6px; margin-left:6px; letter-spacing:1px;">SECRET</span>` : ''}</div>
                    <div style="font-size:11px; font-weight:bold; color:${rs.labelColor}; text-transform:uppercase; letter-spacing:0.5px; margin-top:2px;">${rs.label}</div>
                </div>
                <div style="margin-left:auto; font-size:22px;">✅</div>
            </div>
            <div style="background:var(--bg-app); border-radius:10px; padding:12px; border:1px solid var(--border-color); margin-bottom:12px;">
                <div style="font-size:10px; text-transform:uppercase; letter-spacing:1px; color:var(--text-secondary); margin-bottom:6px;">Achievement</div>
                <div style="font-size:13px; color:var(--text-primary); line-height:1.5;">${badge.desc}</div>
            </div>
            <div style="display:flex; align-items:center; gap:8px; padding:10px 14px; background:${rs.border}18; border-radius:10px; border:1px solid ${rs.border}44; margin-bottom:12px;">
                <span class="material-symbols-rounded" style="font-size:16px; color:${rs.labelColor};">calendar_today</span>
                <div>
                    <div style="font-size:9px; text-transform:uppercase; letter-spacing:1px; color:var(--text-secondary);">Unlocked on</div>
                    <div style="font-size:13px; font-weight:bold; color:var(--text-primary);">${dateLabel}</div>
                </div>
            </div>
            <div style="text-align:center; font-size:12px; color:var(--text-secondary);">
                <span style="color:${rs.labelColor};">✓</span> ${playerName} has unlocked this badge
            </div>
        `;

        document.getElementById('wikiBadgeBackdrop').classList.add('open');
        document.getElementById('wikiBadgeSheet').classList.add('open');
    };

    modal.style.display = 'flex';
    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            document.getElementById('wikiBadgeBackdrop')?.classList.remove('open');
            document.getElementById('wikiBadgeSheet')?.classList.remove('open');
        }
    };
}
window._openPlayerWiki = openPlayerWiki;

function openPartyRadar() {
    let modal = document.getElementById('radarModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'radarModal';
        modal.className = 'modal-overlay';
        document.querySelector('.app-container').appendChild(modal);
    }

    const fourHoursAgo = Date.now() - (4 * 60 * 60 * 1000);
    const activeUsers  = {};

    cachedDrinks.forEach(d => {
        const time = d.timestamp.toDate ? d.timestamp.toDate().getTime() : new Date(d.timestamp).getTime();
        if (time > fourHoursAgo && d.uid) {
            if (!activeUsers[d.uid]) activeUsers[d.uid] = { count: 0, lastDrink: time };
            activeUsers[d.uid].count++;
            if (time > activeUsers[d.uid].lastDrink) activeUsers[d.uid].lastDrink = time;
        }
    });

    let radarHTML = '';
    if (Object.keys(activeUsers).length === 0) {
        radarHTML = `<div style="text-align:center; color:var(--text-secondary); padding:30px 10px; font-size:12px;">Radar clear. The clan is sleeping. 💤</div>`;
    } else {
        const sortedActive = Object.entries(activeUsers).sort((a, b) => b[1].lastDrink - a[1].lastDrink);
        radarHTML = sortedActive.map(([uid, u]) => {
            const name     = cachedClanData.memberNames[uid] || "Unknown";
            let status     = "Warming Up 🚶", color = "var(--text-primary)";
            if (u.count >= 4) { status = "Heavy Night 🚀"; color = "#E91E63"; }
            else if (u.count >= 2) { status = "In the Zone 🕺"; color = "#00BCD4"; }
            const minsAgo  = Math.floor((Date.now() - u.lastDrink) / 60000);
            const timeText = minsAgo === 0 ? "Just now" : `${minsAgo}m ago`;
            return `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid var(--border-color);">
                <div>
                    <div style="font-weight:bold; font-size:14px; color:${color};">${name}</div>
                    <div style="font-size:10px; color:var(--text-secondary);">Last seen: ${timeText}</div>
                </div>
                <div style="text-align:right;">
                    <div style="font-weight:bold; font-size:14px;">${u.count} Drinks</div>
                    <div style="font-size:10px; font-weight:bold; color:${color};">${status}</div>
                </div>
            </div>`;
        }).join('');
    }

    modal.innerHTML = `
        <div class="modal-content" style="border:2px solid #00BCD4; max-width:350px;">
            <div class="modal-header">
                <span class="modal-title" style="color:#00BCD4; display:flex; align-items:center; gap:8px;">
                    <span class="material-symbols-rounded">radar</span> Live Radar
                </span>
                <button class="modal-close" onclick="document.getElementById('radarModal').style.display='none'">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
            <p style="font-size:10px; color:var(--text-secondary); text-align:center; margin:0 0 10px 0;">Scanning activity in the last 4 hours...</p>
            <div>${radarHTML}</div>
        </div>
    `;
    modal.style.display = 'flex';
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
}

function openClanHallOfFame() {
    const modal         = document.getElementById('hofModal');
    const listContainer = document.getElementById('hofList');
    if (!modal || !listContainer || !cachedDrinks || !cachedClanData) return;

    const currentYearStr = getAdjustedDate(new Date()).getFullYear().toString();

    let filterContainer = document.getElementById('hofFilterContainer');
    if (!filterContainer) {
        filterContainer = document.createElement('div');
        filterContainer.id = 'hofFilterContainer';
        filterContainer.style = 'margin-bottom:15px; text-align:center;';
        listContainer.parentNode.insertBefore(filterContainer, listContainer);
    }

    const availableYears = new Set();
    if (cachedClanData.stats) {
        Object.keys(cachedClanData.stats).forEach(y => {
            if (y !== 'allTime' && y !== 'allTimeXP' && !isNaN(y)) availableYears.add(parseInt(y, 10));
        });
    }

    const sortedYears = Array.from(availableYears).sort((a, b) => b - a);
    const prevSelected = document.getElementById('hofYearSelect')?.value || currentYearStr;

    let optionsHTML = `<option value="all" ${prevSelected === 'all' ? 'selected' : ''}>All Time</option>`;
    sortedYears.forEach(y => {
        const isSelected = (y.toString() === prevSelected) ? "selected" : "";
        optionsHTML += `<option value="${y}" ${isSelected}>${y}</option>`;
    });

    filterContainer.innerHTML = `
        <select id="hofYearSelect" style="padding:8px 16px; border-radius:8px; background:var(--bg-card); color:var(--text-primary); border:1px solid var(--border-color); outline:none; cursor:pointer; font-weight:bold;">
            ${optionsHTML}
        </select>
    `;

    function renderHofData(selectedYear) {
        const hofList    = [];
        const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
        const now = getAdjustedDate(new Date());
        const currentMonthKey = `${now.getFullYear()}-${now.getMonth()}`;

        if (cachedClanData && cachedClanData.stats) {
            for (const [yearStr, yearData] of Object.entries(cachedClanData.stats)) {
                if (yearStr === 'allTime' || yearStr === 'allTimeXP') continue;
                if (selectedYear !== 'all' && yearStr !== selectedYear) continue;

                for (const [monthStr, monthData] of Object.entries(yearData)) {
                    if (monthStr === 'total') continue;
                    
                    const monthKey = `${yearStr}-${monthStr}`;
                    if (monthKey === currentMonthKey) continue; 

                    let topUid = null, maxVol = 0;
                    for (const [uid, vol] of Object.entries(monthData)) {
                        if (uid === 'total') continue;
                        if (vol > maxVol) { maxVol = vol; topUid = uid; }
                    }
                    if (topUid) {
                        hofList.push({
                            monthStr: `${monthNames[monthStr]} ${yearStr}`,
                            name:     cachedClanData.memberNames[topUid] || "Unknown",
                            badges:   getUserBadgeEmojis(cachedClanData, topUid),
                            volume:   maxVol,
                            sortKey:  parseInt(yearStr) * 100 + parseInt(monthStr)
                        });
                    }
                }
            }
        }

        hofList.sort((a, b) => b.sortKey - a.sortKey);
        listContainer.innerHTML = '';

        if (hofList.length === 0) {
            listContainer.innerHTML = `<div style="text-align:center; color:var(--text-secondary); font-size:12px; padding:20px;">No past champions found for this period.</div>`;
        } else {
            hofList.forEach((champ, index) => {
                const rankIcon = index === 0 ? `<span style="font-size:18px;">👑</span>` : `<span class="ranking-rank" style="color:var(--text-secondary)">#${index + 1}</span>`;
                listContainer.innerHTML += `
                    <li class="ranking-item">
                        <div style="display:flex; align-items:center; gap:10px;">
                            ${rankIcon}
                            <div style="display:flex; flex-direction:column;">
                                <span class="ranking-val">${champ.name} <span style="font-size:12px; letter-spacing:1px; margin-left:4px;">${champ.badges}</span></span>
                                <span class="ranking-date" style="font-size:10px;">${champ.monthStr}</span>
                            </div>
                        </div>
                        <div class="ranking-val" style="color:var(--accent-primary)">${(champ.volume / 1000).toFixed(1)} L</div>
                    </li>
                `;
            });
        }
    }

    const yearSelect = document.getElementById('hofYearSelect');
    if (yearSelect) yearSelect.onchange = (e) => renderHofData(e.target.value);
    renderHofData(yearSelect ? yearSelect.value : currentYearStr);
    modal.style.display = 'flex';
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
}

function renderFeed(clanData, drinks) {
    const feedList = document.getElementById('activityFeed');
    if (!feedList) return;

    const sortedDrinks = [...drinks].sort((a, b) => {
        const dateA = a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp);
        const dateB = b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp);
        return dateB - dateA;
    });

    const recentDrinks = sortedDrinks.slice(0, 15);

    if (recentDrinks.length === 0) {
        feedList.innerHTML = `<li style="text-align:center; color:var(--text-secondary); padding:15px; font-size:12px;">No activity yet. Be the first!</li>`;
        return;
    }

    feedList.innerHTML = recentDrinks.map(d => {
        const userName  = escapeHtml(clanData.memberNames?.[d.uid] || "Unknown");
        const userBadges = getUserBadgeEmojis(clanData, d.uid);
        const dateObj   = toDateObj(d.timestamp);
        const timeString = timeAgo(dateObj);

        let iconColor = "var(--text-secondary)";
        const normAbv = getNormalizedABV(d.abv, d);
        if (d.volume >= 500)                iconColor = "var(--accent-primary)";
        if (d.volume >= 40 && normAbv > 20) iconColor = "#E53935";

        return `
        <li class="ranking-item" style="padding:12px 0;">
            <div style="display:flex; flex-direction:column; gap:2px; flex:1;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-weight:bold; color:var(--text-primary); font-size:14px; display:flex; align-items:center; gap:4px;">
                        ${userName} <span style="font-size:12px; letter-spacing:1px;">${userBadges}</span>
                    </span>
                    <span style="font-size:10px; color:var(--text-secondary);">${timeString}</span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                    <span class="material-symbols-rounded" style="font-size:14px; color:${iconColor};">sports_bar</span>
                    <span style="color:var(--text-secondary); font-size:12px;">
                        ${escapeHtml(d.drinkName || 'Drink')} <span style="opacity:0.7">(${Number(d.volume) || 0}ml)</span>
                    </span>
                </div>
            </div>
        </li>`;
    }).join('');
}

function timeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval  = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return "Just now";
}

// --- SUMMON BOSS BINDING ---
window._summonBoss = async () => {
    const clanCode = getLocalClan();
    const bossId = document.getElementById('bossSelect').value;
    const diff = parseFloat(document.getElementById('bossDiff').value);

    const config = BOSSES_CONFIG[bossId];
    if(!config || !clanCode) return;

    config.id = bossId; 
    
    try {
        await spawnBoss(clanCode, config, diff);
        console.log(`${config.name} has entered the arena!`);
    } catch (e) {
        console.error("Failed to summon boss:", e);
        alert("Raid summoning failed! Check your connection.");
    }
};

window._cancelBoss = async () => {
    const clanCode = getLocalClan();
    if(!clanCode) return;
    if(confirm("Are you sure you want to cancel the active raid?")) {
        try {
            await cancelBossRaid(clanCode);
            console.log("Raid cancelled.");
        } catch (e) {
            console.error("Failed to cancel boss:", e);
            alert("Cancellation failed! Check your connection.");
        }
    }
};