// public/js/ui/log.js
import { parseDate, getAdjustedDate } from './shared.js?v=436';
import { addDrink, deleteDrink } from '../db.js?v=436';
import { auth } from '../auth.js?v=436';

// --- STATE ---
let timelineLimit = 30;
let cachedDrinks = []; 

// --- THE MATH FIX (Corrects old 0.054 entries to 5.4) ---
function getNormalizedABV(abvValue) {
    let abv = Number(abvValue) || 0;
    if (abv > 0 && abv <= 1.0) {
        return abv * 100;
    }
    return abv; 
}

// --- MANUAL ENTRY MODAL LOGIC ---
const manualModal = {
    overlay: document.getElementById('manualEntryModal'),
    btnClose: document.getElementById('btnCloseManual'),
    btnSave: document.getElementById('btnSaveManual'),
    inputs: {
        name: document.getElementById('inName'),
        vol: document.getElementById('inVol'),
        abv: document.getElementById('inABV'),
        date: document.getElementById('inDate')
    }
};

export function showManualEntry() {
    if (!auth.currentUser) { alert("Please log in first!"); return; }
    
    const now = new Date();
    const localIso = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
    
    if(manualModal.inputs.date) manualModal.inputs.date.value = localIso;
    if(manualModal.inputs.name) manualModal.inputs.name.value = "";
    if(manualModal.inputs.vol) manualModal.inputs.vol.value = "200";
    if(manualModal.inputs.abv) manualModal.inputs.abv.value = "5.4";

    if(manualModal.overlay) manualModal.overlay.style.display = 'flex';
}

function closeManualModal() {
    if(manualModal.overlay) manualModal.overlay.style.display = 'none';
}

function saveManualEntry() {
    const name = manualModal.inputs.name.value;
    const vol = manualModal.inputs.vol.value;
    const abv = manualModal.inputs.abv.value;
    const dateStr = manualModal.inputs.date.value; 

    if(!name || !vol || !abv || !dateStr) {
        alert("Please fill all fields");
        return;
    }

    const dateObj = new Date(dateStr);
    const toggle = document.getElementById('foodToggle');
    const hasFood = toggle ? toggle.checked : false;
    
    addDrink(auth.currentUser, name, vol, parseFloat(abv), dateObj, hasFood);
    closeManualModal();
}

if(manualModal.btnClose) manualModal.btnClose.onclick = closeManualModal;
if(manualModal.btnSave) manualModal.btnSave.onclick = saveManualEntry;
if(manualModal.overlay) {
    manualModal.overlay.onclick = (e) => {
        if(e.target === manualModal.overlay) closeManualModal();
    };
}

// --- LOG VIEW RENDERING ---

export function loadMoreHistory() {
    timelineLimit += 50;
    renderLogView(cachedDrinks, true); 
}

// NEW: Added drinkTimestamp to check for False Start badge
export async function confirmDelete(id, name, drinkTimestamp) {
    if(confirm(`Delete ${name}?`)) {
        await deleteDrink(id);
        
        // FALSE START BADGE LOGIC
        if (drinkTimestamp) {
            const drinkTime = new Date(drinkTimestamp).getTime();
            const timeElapsed = Date.now() - drinkTime;
            
            // If the drink was consumed less than 60 seconds ago and deleted...
            if (timeElapsed < 60000) {
                import('./badges.js?v=436').then(module => {
                    module.triggerFalseStartBadge();
                });
            }
        }
    }
}

export function renderLogView(drinks, isUpdate = false) {
    cachedDrinks = drinks;
    
    if (!isUpdate) timelineLimit = 30; 

    const totalVol = drinks.reduce((acc, curr) => acc + (Number(curr.volume) || 0), 0);
    const volDisplay = document.getElementById('totalVolDisplay');
    if(volDisplay) volDisplay.innerText = `${(totalVol/1000).toFixed(1)} L`;

    const list = document.getElementById('activityLog');
    if(!list) return;
    list.innerHTML = "";

    const visibleDrinks = drinks.slice(0, timelineLimit);
    
    const btnContainer = document.getElementById('loadMoreContainer');
    if(btnContainer) {
        btnContainer.style.display = (drinks.length > visibleDrinks.length) ? 'block' : 'none';
        const btn = document.getElementById('btnLoadMore');
        if(btn) btn.onclick = loadMoreHistory;
    }

    let lastDateHeader = null;

    visibleDrinks.forEach(d => {
        const rawDate = parseDate(d.timestamp);
        const adjustedDate = getAdjustedDate(rawDate);
        
        const dateHeader = adjustedDate.toLocaleDateString('en-GB', { 
            weekday: 'long', day: 'numeric', month: 'short' 
        });

        if (dateHeader !== lastDateHeader) {
            const headerLi = document.createElement("li");
            
            headerLi.style.position = "sticky"; 
            headerLi.style.top = "74px"; 
            headerLi.style.zIndex = "100"; 
            headerLi.style.padding = "8px 0 4px 0"; 
            headerLi.style.backgroundColor = "var(--bg-app)"; 
            
            headerLi.innerHTML = `<div style="
                background: var(--bg-card); 
                color: var(--accent-primary); 
                padding: 8px 16px; 
                border-radius: 8px; 
                font-size: 13px; 
                font-weight: bold; 
                text-transform: uppercase; 
                letter-spacing: 1px; 
                border-bottom: 2px solid var(--border-color);
                width: 100%;
                box-sizing: border-box;
                text-align: left;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            ">${dateHeader}</div>`;
            
            headerLi.style.listStyle = "none";
            list.appendChild(headerLi);
            
            lastDateHeader = dateHeader;
        }

        const timeStr = rawDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const foodIcon = d.food ? `<span class="material-symbols-rounded" style="font-size:12px; color:var(--accent-primary); margin-left:6px; vertical-align:middle;">restaurant</span>` : '';
        const safeName = (d.drinkName || 'Drink').replace(/'/g, "\\'");
        const rawIso = d.timestamp.toDate ? d.timestamp.toDate().toISOString() : new Date(d.timestamp).toISOString();

        const li = document.createElement("li");
        li.className = "timeline-item";
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.justifyContent = "space-between";
        
        // Pass the rawIso timestamp to confirmDelete so we can do the 60s math!
        li.innerHTML = `
            <div style="display:flex; align-items:center; flex-grow:1;">
                <div class="time-pill">${timeStr}</div>
                <div class="timeline-track"></div>
                <div class="drink-info">
                    <div class="drink-title" style="display:flex; align-items:center;">
                        ${d.drinkName || "Unknown"} ${foodIcon}
                    </div>
                    <div class="drink-meta">${d.volume}ml • ${getNormalizedABV(d.abv).toFixed(1)}%</div>
                </div>
            </div>
            <button onclick="window.confirmDelete('${d.id}', '${safeName}', '${rawIso}')" 
                style="background:none; border:none; color:#E53935; cursor:pointer; padding:8px; opacity:0.6;">
                <span class="material-symbols-rounded" style="font-size:20px;">delete</span>
            </button>
        `;
        list.appendChild(li);
    });
}