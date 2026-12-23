// public/js/app.js
// RULE: NO ?v= tags on any import — causes Firebase double-init black screen on F5

// 1. IMPORTS
import { monitorAuthState, login, logout, auth, canSeeFeature } from './auth.js';
import { subscribeToDrinks, addDrink, setLocalClan, saveUserProfile, getUserProfile } from './db.js';
import { checkAndUpdateLevel } from './ui/levels.js';

import { initUI, switchTab, toggleMenu, closeMenuIfOpen, updateFilterUI, initChangelog, getAdjustedDate } from './ui/shared.js';
import { renderLogView, showManualEntry, confirmDelete, loadMoreHistory, setLogContextProvider } from './ui/log.js';
import { renderStatsView, switchRanking } from './ui/stats.js';
import { renderClanView } from './ui/clan.js';

import { initBadges, checkBadges, updateHeaderBadges, awardExternalBadges } from './ui/badges.js';
import { initWallet, updateWalletData } from './ui/wallet.js';
import { initPersona, openPersonaCard, openPersonaAlbum, runPersonaTimeMachine } from './ui/persona.js';
import { initWrapped, openWrapped } from './ui/wrapped.js';
import { computeWrappedData } from './ui/wrappedData.js';
import { evaluateYearlyIdentity } from './ui/yearlyPersonas.js';
import { escapeHtml, toDateObj } from './utils/alcohol.js';
import { buildDrinksExportPayload } from './utils/exportData.js';

// 2. STATE MANAGEMENT
let globalDrinks = [];
let currentYearFilter = getAdjustedDate(new Date()).getFullYear().toString();
let currentUserProfile = null;
let unsubscribeDrinks = null;
let secretBarTabWired = false;

// Default Fallback Buttons
const DEFAULT_BUTTONS = [
    { name: "Fino", vol: 200, abv: 5.4, icon: "sports_bar", isMaterial: true },
    { name: "Mini", vol: 200, abv: 5.0, icon: "sports_bar", isMaterial: true },
    { name: "Caneca", vol: 500, abv: 5.4, icon: "sports_bar", isMaterial: true },
    { name: "Whisky", vol: 40, abv: 40.0, icon: "local_bar", isMaterial: true },
    { name: "Príncipe", vol: 375, abv: 5.4, icon: "sports_bar", isMaterial: true }
];

function getActiveWrappedYear() {
    if (currentYearFilter && currentYearFilter !== 'ALL' && !isNaN(currentYearFilter)) {
        return parseInt(currentYearFilter, 10);
    }
    return getAdjustedDate(new Date()).getFullYear();
}

function buildDrinkContext() {
    return {
        allDrinks: globalDrinks,
        userProfile: currentUserProfile,
        onRaidBadges: (ids) => awardExternalBadges(ids)
    };
}

setLogContextProvider(buildDrinkContext);

// 3. GLOBAL BINDINGS
window.switchTab = switchTab;
window.toggleMenu = toggleMenu;
window.switchRanking = switchRanking;
window.loadMoreHistory = loadMoreHistory;
window.showManualEntry = showManualEntry;
window.confirmDelete = confirmDelete;
window.openPersonaCard = openPersonaCard;
window.openPersonaAlbum = openPersonaAlbum;
window.runPersonaTimeMachine = runPersonaTimeMachine;
window.openWrapped = (year) => openWrapped(year ?? getActiveWrappedYear());

// Admin-only JSON data exporter (usable directly from Browser Console or Admin panel)
window.exportDrinksJSON = async (year = 2026, { download = true } = {}) => {
    if (!auth.currentUser || !canSeeFeature(auth.currentUser, 'exportData')) {
        console.warn('Unauthorized: exportDrinksJSON is restricted to admin accounts.');
        return null;
    }

    const isAll = String(year).toUpperCase() === 'ALL';
    let wrapped = null;
    let yearlyIdentity = null;

    if (!isAll) {
        const numericYear = Number.isInteger(Number(year)) ? Number(year) : 2026;
        wrapped = await computeWrappedData(globalDrinks, currentUserProfile, numericYear);
        if (wrapped && !wrapped.empty) {
            yearlyIdentity = evaluateYearlyIdentity(wrapped.personaMetrics);
        }
    }

    const payload = buildDrinksExportPayload(
        globalDrinks,
        currentUserProfile,
        auth.currentUser,
        year,
        { wrapped, yearlyIdentity }
    );

    if (download) {
        const jsonStr = JSON.stringify(payload, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cheers-drinks-${String(year).toLowerCase()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    console.log(
        `📦 Exported ${payload.totals.totalDrinks} drinks (${payload.totals.totalLiters} L) for ${payload.meta.year}`,
        payload
    );
    return payload;
};

window.setFilter = (year, element) => {
    currentYearFilter = String(year);
    updateFilterUI(currentYearFilter, element);
    updateWrappedLabels();
    updateViews();
};

window.quickAdd = (name, vol, abv) => {
    if (!auth.currentUser) {
        alert("Please log in first!");
        return;
    }

    if (confirm(`Add ${name} (${vol}ml)?`)) {
        const toggle = document.getElementById('foodToggle');
        const hasFood = toggle ? toggle.checked : false;

        addDrink(auth.currentUser, name, vol, abv, new Date(), hasFood, buildDrinkContext());
    }
};

window.selectSex = (sex) => {
    document.getElementById('btnSexMale').classList.toggle('active', sex === 'male');
    document.getElementById('btnSexFemale').classList.toggle('active', sex === 'female');
};

window.adjustWeight = (amount) => {
    const input = document.getElementById('inWeight');
    let currentVal = parseInt(input.value, 10) || 75;
    let newVal = currentVal + amount;

    if (newVal < 30) newVal = 30;
    if (newVal > 300) newVal = 300;

    input.value = newVal;
};

const inMetabolism = document.getElementById('inMetabolism');
if (inMetabolism) {
    inMetabolism.oninput = (e) => {
        document.getElementById('metabolismDisplay').innerText = parseFloat(e.target.value).toFixed(3) + '% / hr';
    };
}

window.openProfile = () => {
    document.getElementById('profileModal').style.display = 'flex';
};

window.closeProfile = () => {
    document.getElementById('profileModal').style.display = 'none';
};

window.toggleFood = () => {
    updateViews();
};

const btnSaveProfile = document.getElementById('btnSaveProfile');
if (btnSaveProfile) {
    btnSaveProfile.onclick = async () => {
        if (!auth.currentUser) return;

        const weight = parseFloat(document.getElementById('inWeight').value);
        const age = parseInt(document.getElementById('inAge').value, 10);
        const height = parseInt(document.getElementById('inHeight').value, 10);
        const metabolism = parseFloat(document.getElementById('inMetabolism').value);

        const isMale = document.getElementById('btnSexMale').classList.contains('active');
        const isFemale = document.getElementById('btnSexFemale').classList.contains('active');

        if (!weight || !age || !height || (!isMale && !isFemale)) {
            alert("Please fill in Age, Height, Weight, and Biological Sex to use the Watson Formula.");
            return;
        }

        const sex = isMale ? 'male' : 'female';

        try {
            const profileData = { weight, sex, age, height, metabolism };
            await saveUserProfile(auth.currentUser.uid, profileData);

            currentUserProfile = { ...currentUserProfile, ...profileData };

            updateViews();
            window.closeProfile();
        } catch (e) {
            alert("Failed to save profile.");
        }
    };
}

// --- DYNAMIC YEAR FILTERS & WRAPPED LABELS ---
function updateWrappedLabels() {
    const wrappedYear = getActiveWrappedYear();
    const menuLabel = document.getElementById('menuWrappedLabel');
    if (menuLabel) menuLabel.innerText = `Wrapped ${wrappedYear}`;
    const statsTitle = document.getElementById('statsWrappedTitle');
    if (statsTitle) statsTitle.innerText = `O teu Cheers Wrapped ${wrappedYear} ✨`;
}

function renderYearFilters(drinks) {
    const slot = document.getElementById('yearFilterList');
    if (!slot) return;

    const currentYear = getAdjustedDate(new Date()).getFullYear();
    const yearsSet = new Set([currentYear, currentYear - 1]);
    (drinks || []).forEach(d => {
        const y = getAdjustedDate(toDateObj(d.timestamp)).getFullYear();
        if (y >= 2020 && y <= currentYear + 1) yearsSet.add(y);
    });

    const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);

    const items = [
        `<li class="menu-item ${currentYearFilter === 'ALL' ? 'active' : ''}" data-year="ALL" onclick="setFilter('ALL', this)">
            <span>All Time</span>
            <span class="material-symbols-rounded" style="font-size:16px;">all_inclusive</span>
        </li>`
    ];

    sortedYears.forEach(y => {
        const yStr = String(y);
        const icon = y === currentYear ? 'calendar_today' : 'history';
        items.push(`
            <li class="menu-item ${currentYearFilter === yStr ? 'active' : ''}" data-year="${yStr}" onclick="setFilter('${yStr}', this)">
                <span>${yStr}</span>
                <span class="material-symbols-rounded" style="font-size:16px;">${icon}</span>
            </li>
        `);
    });

    slot.innerHTML = items.join('');
    updateWrappedLabels();
}

// --- DYNAMIC QUICK BUTTON RENDERING (LONG PRESS) ---
function getBgClass(abv) {
    return abv >= 15 ? 'bg-whisky' : 'bg-beer';
}

function renderQuickButtons(profile) {
    const container = document.getElementById('quickAddContainer');
    if (!container) return;

    const buttons = profile.quickButtons || DEFAULT_BUTTONS;
    container.innerHTML = '';

    buttons.forEach((btn, index) => {
        const btnEl = document.createElement('button');
        btnEl.className = `drink-btn ${getBgClass(btn.abv)}`;

        const safeIcon = escapeHtml(btn.icon);
        const safeName = escapeHtml(btn.name);
        const safeVol = Number(btn.vol) || 0;

        const iconSpan = btn.isMaterial
            ? `<span class="material-symbols-rounded icon">${safeIcon}</span>`
            : `<span class="icon" style="font-family:sans-serif;">${safeIcon}</span>`;

        btnEl.innerHTML = `
            ${iconSpan}
            <span class="name">${safeName}</span>
            <span class="vol">${safeVol}ml</span>
        `;

        let isLongPress = false;
        let pressTimer;

        const startPress = () => {
            isLongPress = false;
            pressTimer = setTimeout(() => {
                isLongPress = true;
                if (navigator.vibrate) navigator.vibrate(50);
                openSingleEditModal(index, btn);
            }, 500);
        };

        const cancelPress = () => clearTimeout(pressTimer);

        btnEl.addEventListener('touchstart', startPress, { passive: true });
        btnEl.addEventListener('touchend', cancelPress);
        btnEl.addEventListener('touchmove', cancelPress);
        btnEl.addEventListener('mousedown', startPress);
        btnEl.addEventListener('mouseup', cancelPress);
        btnEl.addEventListener('mouseleave', cancelPress);

        btnEl.onclick = (e) => {
            if (isLongPress) {
                e.preventDefault();
                return;
            }
            window.quickAdd(btn.name, btn.vol, btn.abv);
        };

        container.appendChild(btnEl);
    });

    // Custom Button (Always standard)
    const customBtn = document.createElement('button');
    customBtn.className = 'drink-btn';
    customBtn.innerHTML = `
        <span class="material-symbols-rounded icon" style="color:var(--text-secondary)">edit</span>
        <span class="name">Custom</span>
        <span class="vol">Any</span>
    `;
    customBtn.onclick = () => window.showManualEntry();
    container.appendChild(customBtn);

    const tooltip = document.createElement('div');
    tooltip.style.cssText = "grid-column: 1 / -1; text-align: center; font-size: 10px; color: var(--text-secondary); margin-top: 4px; font-weight: bold; letter-spacing: 0.5px; text-transform: uppercase;";
    tooltip.innerText = "Hold any button to edit";
    container.appendChild(tooltip);
}

function openSingleEditModal(index, btnData) {
    let modal = document.getElementById('editSingleBtnModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'editSingleBtnModal';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    }

    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <span class="modal-title">Edit Button ${index + 1}</span>
                <button class="modal-close" onclick="document.getElementById('editSingleBtnModal').style.display='none'">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
            <div style="display:flex; flex-direction:column; gap:12px; padding-top:10px;">
                <div class="form-group">
                    <label class="form-label">Icon (Emoji or Material Name)</label>
                    <input type="text" id="editBtnIcon" class="form-input" value="${escapeHtml(btnData.icon)}">
                </div>
                <div class="form-group">
                    <label class="form-label">Drink Name</label>
                    <input type="text" id="editBtnName" class="form-input" value="${escapeHtml(btnData.name)}">
                </div>
                <div style="display:flex; gap:10px;">
                    <div class="form-group" style="flex:1;">
                        <label class="form-label">Vol (ml)</label>
                        <input type="number" id="editBtnVol" class="form-input" value="${Number(btnData.vol) || 0}">
                    </div>
                    <div class="form-group" style="flex:1;">
                        <label class="form-label">ABV (%)</label>
                        <input type="number" id="editBtnABV" step="0.1" class="form-input" value="${Number(btnData.abv) || 0}">
                    </div>
                </div>
                <button class="btn-primary" id="btnSaveSingleEdit">Save Changes</button>
            </div>
        </div>
    `;

    modal.style.display = 'flex';

    document.getElementById('btnSaveSingleEdit').onclick = async () => {
        const newIcon = document.getElementById('editBtnIcon').value.trim() || '🍺';
        const isMat = /^[a-z_]+$/.test(newIcon);
        const newName = document.getElementById('editBtnName').value.trim();
        const newVol = Number(document.getElementById('editBtnVol').value);
        const newAbv = Number(document.getElementById('editBtnABV').value);

        if (!newName || !Number.isFinite(newVol) || newVol <= 0 || !Number.isFinite(newAbv) || newAbv < 0) {
            alert("Please enter valid name, volume, and ABV.");
            return;
        }

        const updatedBtn = {
            icon: newIcon,
            name: newName,
            vol: newVol,
            abv: newAbv,
            isMaterial: isMat
        };

        const currentArray = currentUserProfile.quickButtons
            ? [...currentUserProfile.quickButtons]
            : JSON.parse(JSON.stringify(DEFAULT_BUTTONS));
        currentArray[index] = updatedBtn;
        currentUserProfile.quickButtons = currentArray;

        renderQuickButtons(currentUserProfile);
        modal.style.display = 'none';

        await saveUserProfile(auth.currentUser.uid, { quickButtons: currentArray });
    };
}

// 4. DATA PIPELINE
function updateViews() {
    let filteredDrinks = globalDrinks;

    if (currentYearFilter !== 'ALL') {
        filteredDrinks = globalDrinks.filter(d => {
            const adjustedDate = getAdjustedDate(toDateObj(d.timestamp));
            return adjustedDate.getFullYear().toString() === currentYearFilter;
        });
    }

    renderLogView(filteredDrinks);
    renderStatsView(filteredDrinks, currentYearFilter, currentUserProfile, globalDrinks);
    updateWalletData(filteredDrinks, currentUserProfile);
    updateHeaderBadges();
}

// 5. EVENT LISTENERS
const btnJoin = document.getElementById('btnJoinClan');
if (btnJoin) {
    btnJoin.onclick = () => {
        const code = prompt("Enter Clan Code:");
        if (code) setLocalClan(code);
    };
}

const btnLogin = document.getElementById('btnLogin');
if (btnLogin) btnLogin.onclick = login;

const btnLogout = document.getElementById('btnLogout');
if (btnLogout) btnLogout.onclick = logout;

// --- SECRET BAR TAB TRIGGER & PIN LOGIC ---
const setupSecretBarTab = () => {
    if (secretBarTabWired) return;
    const versionText = document.getElementById('appVersionText');
    if (!versionText) return;
    secretBarTabWired = true;

    let secretPressTimer;

    const startSecretPress = () => {
        secretPressTimer = setTimeout(() => {
            if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

            const pinModal = document.getElementById('pinModal');
            const pinInput = document.getElementById('inSecretPin');
            const adminTools = document.getElementById('adminPinTools');
            if (adminTools) {
                adminTools.style.display = canSeeFeature(auth.currentUser, 'admin') ? 'block' : 'none';
            }
            if (pinModal && pinInput) {
                closeMenuIfOpen();
                pinInput.value = '';
                pinInput.style.borderColor = 'var(--border-color)';
                pinModal.style.display = 'flex';
                setTimeout(() => pinInput.focus(), 100);
            }
        }, 1000);
    };

    const cancelSecretPress = () => clearTimeout(secretPressTimer);

    versionText.addEventListener('touchstart', startSecretPress, { passive: true });
    versionText.addEventListener('touchend', cancelSecretPress);
    versionText.addEventListener('touchmove', cancelSecretPress);
    versionText.addEventListener('mousedown', startSecretPress);
    versionText.addEventListener('mouseup', cancelSecretPress);
    versionText.addEventListener('mouseleave', cancelSecretPress);
    versionText.addEventListener('contextmenu', e => e.preventDefault());

    const btnUnlock = document.getElementById('btnUnlockVault');
    const pinInput = document.getElementById('inSecretPin');
    if (btnUnlock && pinInput) {
        btnUnlock.onclick = () => {
            if (pinInput.value === '1904') {
                document.getElementById('pinModal').style.display = 'none';
                if (window.openWalletSummary) window.openWalletSummary();
            } else {
                pinInput.style.borderColor = '#F44336';
                setTimeout(() => {
                    pinInput.value = '';
                    pinInput.style.borderColor = 'var(--border-color)';
                }, 500);
            }
        };
    }
};

// 6. INITIALIZATION
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');

monitorAuthState(async (user) => {
    initUI(user);
    initChangelog();

    const userBadge = document.getElementById('userBadge');
    if (userBadge && user) {
        userBadge.innerText = user.displayName || (user.email ? user.email.split('@')[0] : 'Brewer');
    }

    setupSecretBarTab();
    renderYearFilters([]);

    const profile = await getUserProfile(user.uid);
    currentUserProfile = profile || {};

    renderQuickButtons(currentUserProfile);

    initBadges(currentUserProfile, (updatedProfile) => {
        currentUserProfile = updatedProfile;
        checkAndUpdateLevel(globalDrinks, currentUserProfile);
    });
    initWallet(currentUserProfile);

    if (currentUserProfile.weight) document.getElementById('inWeight').value = currentUserProfile.weight;
    if (currentUserProfile.sex) window.selectSex(currentUserProfile.sex);
    if (currentUserProfile.age) document.getElementById('inAge').value = currentUserProfile.age;
    if (currentUserProfile.height) document.getElementById('inHeight').value = currentUserProfile.height;
    if (currentUserProfile.metabolism) {
        document.getElementById('inMetabolism').value = currentUserProfile.metabolism;
        document.getElementById('metabolismDisplay').innerText = parseFloat(currentUserProfile.metabolism).toFixed(3) + '% / hr';
    }

    switchTab('log');

    // Initialize Clan view & listeners ONCE per login session
    renderClanView(true);

    if (unsubscribeDrinks) {
        unsubscribeDrinks();
        unsubscribeDrinks = null;
    }

    unsubscribeDrinks = subscribeToDrinks(user.uid, (drinks) => {
        globalDrinks = drinks;
        renderYearFilters(drinks);
        checkBadges(drinks);
        checkAndUpdateLevel(drinks, currentUserProfile);
        initPersona(drinks, currentUserProfile);
        initWrapped(drinks, currentUserProfile);
        updateViews();
    });
}, () => {
    if (unsubscribeDrinks) {
        unsubscribeDrinks();
        unsubscribeDrinks = null;
    }
    initUI(null);
});
