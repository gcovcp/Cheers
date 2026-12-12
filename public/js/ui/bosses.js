// public/js/ui/bosses.js
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { getLocalClan } from "../db.js";
import { closeMenuIfOpen } from "./shared.js";

export const BOSSES_CONFIG = {
    kraken: { 
        name: "The Kraken", 
        icon: "🦑", 
        hp: 25000, 
        desc: "A colossal beast from the depths. It takes a massive coordinated effort to bring it down.",
        mechanics: "Its massive health pool is daunting. The Kraken relies on outlasting your clan's stamina.",
        weakness: "High-volume drinks like Canecas and Jugs. (Drinks 500ml or larger deal 2x Damage)."
    },
    elementalist: { 
        name: "Spirit Elementalist", 
        icon: "🔥", 
        hp: 17500, 
        desc: "Wreathed in arcane fire. Deals heavy damage to unprepared livers.",
        mechanics: "Lower HP, but a highly aggressive aura. Surviving the night is tough.",
        weakness: "Hard liquor. (Drinks with 20% ABV or higher deal 2x Damage. Fight fire with fire)."
    },
    wraith: { 
        name: "Midnight Wraith", 
        icon: "👻", 
        hp: 20000, 
        desc: "Feeds on late-night drinks. Spooky and relentless.",
        mechanics: "It lurks in the shadows, waiting for your clan to drink past midnight.",
        weakness: "Daytime drinking. (Drinks logged between 6:00 AM and 8:00 PM deal 2x Damage. The sun is its enemy)."
    },
    glutton: { 
        name: "The Glutton", 
        icon: "🍔", 
        hp: 30000, 
        desc: "A massive sponge. You'll need an ocean of beer to satisfy this one.",
        mechanics: "The Glutton has the highest HP pool and absorbs most standard attacks effortlessly.",
        weakness: "Drinking with FOOD ON. (Deals 3x Damage to pierce its armor and overcome your empty-stomach XP penalty)."
    },
    chimera: { 
        name: "The Chimera", 
        icon: "🦄", 
        hp: 22500, 
        desc: "A chaotic mix of different spirits. Highly unpredictable.",
        mechanics: "A multi-headed monstrosity born from mixing too many different types of alcohol.",
        weakness: "Cocktails and mixed drinks. (Caipirinhas, Mojitos, etc., deal 2x Damage to destabilize its core)."
    },
    hivemind: { 
        name: "The Hive Mind", 
        icon: "🧠", 
        hp: 27500, 
        desc: "Requires the entire clan to drink in absolute sync to defeat.",
        mechanics: "A psychic entity that isolates drinkers who drink alone.",
        weakness: "Clan Synchronization. (Drinks logged during an active clan HAPPY HOUR deal 3x devastating resonance damage)."
    }
};

let cachedClanKills = {};

function ensureBossCabinetModal() {
    if (document.getElementById('bossCabinetModal')) return;

    const style = document.createElement('style');
    style.innerHTML = `
        .boss-cabinet-bg {
            position: fixed; inset: 0; background: rgba(0,0,0,0.92); z-index: 99995;
            display: none; justify-content: center; align-items: center; padding: 16px; backdrop-filter: blur(8px);
        }
        .boss-cabinet-bg.open { display: flex; }
        .boss-cabinet-in {
            width: 100%; max-width: 420px; background: var(--bg-card); padding: 24px 16px; 
            border-radius: 20px; border: 1px solid var(--border-color); max-height: 85vh; overflow-y: auto;
            animation: bossIn 0.45s cubic-bezier(.34,1.56,.64,1) forwards;
        }
        @keyframes bossIn { from { opacity:0; transform:scale(0.85) translateY(30px); } to { opacity:1; transform:scale(1) translateY(0); } }
        
        .boss-card {
            border-radius: 12px; padding: 12px 6px; text-align: center; display: flex; flex-direction: column;
            align-items: center; justify-content: center; border: 1px solid rgba(255,255,255,0.1);
            position: relative; overflow: hidden; aspect-ratio: 1 / 1.15; cursor: pointer; transition: transform 0.15s ease;
            background: linear-gradient(145deg, #2a0800, #1a0000);
        }
        .boss-card:active { transform: scale(0.95); }
        .boss-card.locked { background: #111 !important; border: 1px dashed rgba(255,255,255,0.1) !important; filter: grayscale(100%); opacity: 0.6; }
        
        .boss-kill-count {
            position: absolute; top: 6px; right: 6px; background: #FF1744; color: white;
            font-size: 10px; font-weight: bold; padding: 2px 6px; border-radius: 10px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.5);
        }
    `;
    document.head.appendChild(style);

    // Main Cabinet Modal
    const modal = document.createElement('div');
    modal.id = 'bossCabinetModal';
    modal.className = 'boss-cabinet-bg';
    modal.innerHTML = `
        <button style="position:absolute; top:20px; right:20px; background:rgba(255,255,255,0.1); border:none; color:#fff; width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:20px; display:flex; align-items:center; justify-content:center; z-index: 99996;" onclick="document.getElementById('bossCabinetModal').classList.remove('open')">✕</button>
        <div class="boss-cabinet-in">
            <div style="text-align:center;">
                <span class="material-symbols-rounded" style="font-size:40px; color:#FF1744;">swords</span>
                <h2 style="margin:5px 0 0 0;">Boss Trophies</h2>
                <div style="font-size:12px; color:var(--text-secondary); margin-top:5px;" id="bossCabinetCount">
                    Defeated: 0 / 6
                </div>
            </div>
            <div id="bossCabinetGrid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 16px;"></div>
        </div>
    `;

    // Boss Details Modal
    const detailsModal = document.createElement('div');
    detailsModal.id = 'bossCabinetDetailsModal';
    detailsModal.className = 'boss-cabinet-bg';
    detailsModal.style.zIndex = '99998'; 
    detailsModal.innerHTML = `
        <div class="boss-cabinet-in" style="padding:30px 24px 24px; position:relative; text-align:center;">
            <button style="position:absolute; top:12px; right:12px; background:rgba(255,255,255,0.1); border:none; color:#fff; width:30px; height:30px; border-radius:50%; cursor:pointer; font-size:16px; display:flex; align-items:center; justify-content:center;" onclick="document.getElementById('bossCabinetDetailsModal').classList.remove('open')">✕</button>
            <div id="bcdIcon" style="font-size:64px; margin-bottom:12px; line-height:1; filter:drop-shadow(0 0 16px rgba(255,23,68,0.4));"></div>
            <div id="bcdTitle" style="font-size:24px; font-weight:900; color:#fff; line-height:1.1; margin-bottom:6px;"></div>
            <div id="bcdKills" style="font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:1px; margin-bottom:16px; color:#FF1744;"></div>
            <div id="bcdDesc" style="font-size:13px; color:rgba(255,255,255,0.6); font-style:italic; margin-bottom:24px; padding:0 10px; line-height:1.4;"></div>
        </div>
    `;

    document.querySelector('.app-container').appendChild(modal);
    document.querySelector('.app-container').appendChild(detailsModal);

    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
    detailsModal.addEventListener('click', (e) => { if (e.target === detailsModal) detailsModal.classList.remove('open'); });

    window.showBossCabinetDetails = (bossId) => {
        const boss = BOSSES_CONFIG[bossId];
        if (!boss) return;
        
        const kills = cachedClanKills[bossId] || 0;
        const isUnlocked = kills > 0;

        document.getElementById('bcdIcon').innerText = isUnlocked ? boss.icon : '🔒';
        document.getElementById('bcdTitle').innerText = isUnlocked ? boss.name : 'Unknown Entity';
        document.getElementById('bcdKills').innerText = isUnlocked ? `Defeated ${kills} time${kills === 1 ? '' : 's'}` : 'Unconquered';
        document.getElementById('bcdDesc').innerText = isUnlocked ? boss.desc : 'Your clan must defeat this boss in a Raid to reveal its details.';

        document.getElementById('bossCabinetDetailsModal').classList.add('open');
    };
}

export async function openBossCabinet() {
    ensureBossCabinetModal();
    
    const clanCode = getLocalClan();
    if (!clanCode) {
        alert("You must be in a clan to view Boss Trophies!");
        return;
    }

    // Fetch the absolute latest kill count from the DB
    const clanSnap = await getDoc(doc(db, "clans", clanCode));
    const clanData = clanSnap.exists() ? clanSnap.data() : {};
    cachedClanKills = clanData.bossKills || {};

    const modal = document.getElementById('bossCabinetModal');
    const grid  = document.getElementById('bossCabinetGrid');
    const countText = document.getElementById('bossCabinetCount');
    
    const bossKeys = Object.keys(BOSSES_CONFIG);
    let defeatedCount = 0;
    bossKeys.forEach(k => { if (cachedClanKills[k] > 0) defeatedCount++; });
    
    countText.innerText = `Unique Defeated: ${defeatedCount} / ${bossKeys.length}`;

    grid.innerHTML = bossKeys.map(k => {
        const boss = BOSSES_CONFIG[k];
        const kills = cachedClanKills[k] || 0;
        
        if (kills > 0) {
            return `
            <div class="boss-card" style="border-color: rgba(255,23,68,0.5);" onclick="window.showBossCabinetDetails('${k}')">
                <div class="boss-kill-count">x${kills}</div>
                <div style="font-size:32px; margin-bottom:6px; filter:drop-shadow(0 0 10px rgba(255,23,68,0.6));">${boss.icon}</div>
                <div style="font-size:11px; font-weight:bold; color:#fff; line-height:1.2;">${boss.name}</div>
            </div>`;
        } else {
            return `
            <div class="boss-card locked" onclick="window.showBossCabinetDetails('${k}')">
                <span class="material-symbols-rounded" style="font-size:28px; color:rgba(255,255,255,0.3); margin-bottom:6px;">lock</span>
                <div style="font-size:11px; font-weight:bold; color:rgba(255,255,255,0.4);">???</div>
            </div>`;
        }
    }).join('');

    modal.classList.add('open');
    closeMenuIfOpen();
}

// Bind to window so the HTML can call it directly
window.openBossCabinet = openBossCabinet;