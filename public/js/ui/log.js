// public/js/ui/log.js
// RULE: NO ?v= tags on imports
import { parseDate, getAdjustedDate } from './shared.js';
import { addDrink, deleteDrink } from '../db.js';
import { auth } from '../auth.js';
import { triggerFalseStartBadge } from './badges.js';
import { getNormalizedABV, escapeHtml } from '../utils/alcohol.js';

// --- STATE ---
let timelineLimit = 30;
let cachedDrinks = [];
let getAddDrinkContext = () => ({});

export function setLogContextProvider(fn) {
    if (typeof fn === 'function') getAddDrinkContext = fn;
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

    if (manualModal.inputs.date) manualModal.inputs.date.value = localIso;
    if (manualModal.inputs.name) manualModal.inputs.name.value = "";
    if (manualModal.inputs.vol) manualModal.inputs.vol.value = "200";
    if (manualModal.inputs.abv) manualModal.inputs.abv.value = "5.4";

    if (manualModal.overlay) manualModal.overlay.style.display = 'flex';
}

function closeManualModal() {
    if (manualModal.overlay) manualModal.overlay.style.display = 'none';
}

function saveManualEntry() {
    const name = manualModal.inputs.name.value.trim();
    const vol = Number(manualModal.inputs.vol.value);
    const abv = parseFloat(manualModal.inputs.abv.value);
    const dateStr = manualModal.inputs.date.value;

    if (!name || !Number.isFinite(vol) || vol <= 0 || !Number.isFinite(abv) || abv < 0 || !dateStr) {
        alert("Please fill all fields with valid values");
        return;
    }

    const dateObj = new Date(dateStr);
    const toggle = document.getElementById('foodToggle');
    const hasFood = toggle ? toggle.checked : false;

    addDrink(auth.currentUser, name, vol, abv, dateObj, hasFood, getAddDrinkContext());
    closeManualModal();
}

if (manualModal.btnClose) manualModal.btnClose.onclick = closeManualModal;
if (manualModal.btnSave) manualModal.btnSave.onclick = saveManualEntry;
if (manualModal.overlay) {
    manualModal.overlay.onclick = (e) => {
        if (e.target === manualModal.overlay) closeManualModal();
    };
}

// --- LOG VIEW RENDERING ---

export function loadMoreHistory() {
    timelineLimit += 50;
    renderLogView(cachedDrinks, true);
}

export async function confirmDelete(id, name, drinkTimestamp) {
    if (confirm(`Delete ${name}?`)) {
        await deleteDrink(id);

        // FALSE START BADGE LOGIC (only if logged within the last 60s and not future-dated)
        if (drinkTimestamp) {
            const drinkTime = new Date(drinkTimestamp).getTime();
            const timeElapsed = Date.now() - drinkTime;
            if (timeElapsed >= 0 && timeElapsed < 60000) {
                triggerFalseStartBadge();
            }
        }
    }
}

export function renderLogView(drinks, isUpdate = false) {
    cachedDrinks = drinks;

    if (!isUpdate) timelineLimit = 30;

    const totalVol = drinks.reduce((acc, curr) => acc + (Number(curr.volume) || 0), 0);
    const volDisplay = document.getElementById('totalVolDisplay');
    if (volDisplay) volDisplay.innerText = `${(totalVol / 1000).toFixed(1)} L`;

    const list = document.getElementById('activityLog');
    if (!list) return;
    list.innerHTML = "";

    const visibleDrinks = drinks.slice(0, timelineLimit);

    const btnContainer = document.getElementById('loadMoreContainer');
    if (btnContainer) {
        btnContainer.style.display = (drinks.length > visibleDrinks.length) ? 'block' : 'none';
        const btn = document.getElementById('btnLoadMore');
        if (btn) btn.onclick = loadMoreHistory;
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
            ">${escapeHtml(dateHeader)}</div>`;

            headerLi.style.listStyle = "none";
            list.appendChild(headerLi);

            lastDateHeader = dateHeader;
        }

        const timeStr = rawDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const foodIcon = d.food ? `<span class="material-symbols-rounded" style="font-size:12px; color:var(--accent-primary); margin-left:6px; vertical-align:middle;">restaurant</span>` : '';
        const rawIso = rawDate.toISOString();
        const displayName = d.drinkName || "Unknown";

        const li = document.createElement("li");
        li.className = "timeline-item";
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.justifyContent = "space-between";

        li.innerHTML = `
            <div style="display:flex; align-items:center; flex-grow:1;">
                <div class="time-pill">${escapeHtml(timeStr)}</div>
                <div class="timeline-track"></div>
                <div class="drink-info">
                    <div class="drink-title" style="display:flex; align-items:center;">
                        ${escapeHtml(displayName)} ${foodIcon}
                    </div>
                    <div class="drink-meta">${Number(d.volume) || 0}ml • ${getNormalizedABV(d.abv, d).toFixed(1)}%</div>
                </div>
            </div>
        `;

        const delBtn = document.createElement("button");
        delBtn.style.cssText = "background:none; border:none; color:#E53935; cursor:pointer; padding:8px; opacity:0.6;";
        delBtn.innerHTML = `<span class="material-symbols-rounded" style="font-size:20px;">delete</span>`;
        delBtn.addEventListener("click", () => confirmDelete(d.id, displayName, rawIso));

        li.appendChild(delBtn);
        list.appendChild(li);
    });
}
