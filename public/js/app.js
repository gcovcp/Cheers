// public/js/app.js
// RULE: NO ?v= tags on any import — causes Firebase double-init black screen on F5

// 1. IMPORTS
import { monitorAuthState, login, logout } from './auth.js';
import { subscribeToDrinks, addDrink, setLocalClan, deleteDrink, saveUserProfile, getUserProfile } from './db.js';
import { auth } from './auth.js';
import { checkAndUpdateLevel } from './ui/levels.js';

import { initUI, switchTab, toggleMenu, updateFilterUI, initChangelog, parseDate } from './ui/shared.js';
import { renderLogView, showManualEntry, confirmDelete, loadMoreHistory } from './ui/log.js';
import { renderStatsView, switchRanking } from './ui/stats.js';
import { renderClanView } from './ui/clan.js';

import { initBadges, checkBadges, updateHeaderBadges, BADGES_CONFIG } from './ui/badges.js';
import { initWallet, updateWalletData } from './ui/wallet.js';
import { initPersona, openPersonaCard, openPersonaAlbum, runPersonaTimeMachine } from './ui/persona.js';

import { initWrapped, openWrapped } from './ui/wrapped.js';

// 2. STATE MANAGEMENT
let globalDrinks = [];      
let currentYearFilter = '2026'; 
let currentUserProfile = null; 

// Default Fallback Buttons
const DEFAULT_BUTTONS = [
    { name: "Fino", vol: 200, abv: 5.4, icon: "sports_bar", isMaterial: true },
    { name: "Mini", vol: 200, abv: 5.0, icon: "sports_bar", isMaterial: true },
    { name: "Caneca", vol: 500, abv: 5.4, icon: "sports_bar", isMaterial: true },
    { name: "Whisky", vol: 40, abv: 40.0, icon: "local_bar", isMaterial: true },
    { name: "Príncipe", vol: 375, abv: 5.4, icon: "sports_bar", isMaterial: true }
];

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
window.openWrapped = openWrapped;

window.setFilter = (year, element) => {
    currentYearFilter = year;
    updateFilterUI(year, element); 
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
        
        addDrink(auth.currentUser, name, vol, abv, new Date(), hasFood);
    }
};

window.selectSex = (sex) => {
    document.getElementById('btnSexMale').classList.toggle('active', sex === 'male');
    document.getElementById('btnSexFemale').classList.toggle('active', sex === 'female');
};

window.adjustWeight = (amount) => {
    const input = document.getElementById('inWeight');
    let currentVal = parseInt(input.value) || 75;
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
        const age = parseInt(document.getElementById('inAge').value);
        const height = parseInt(document.getElementById('inHeight').value);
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
        
        const iconSpan = btn.isMaterial 
            ? `<span class="material-symbols-rounded icon">${btn.icon}</span>`
            : `<span class="icon" style="font-family:sans-serif;">${btn.icon}</span>`;

        btnEl.innerHTML = `
            ${iconSpan}
            <span class="name">${btn.name}</span>
            <span class="vol">${btn.vol}ml</span>
        `;
        
        let isLongPress = false;
        let pressTimer;
        
        const startPress = () => {
            isLongPress = false;
            pressTimer = setTimeout(() => {
                isLongPress = true;
                if(navigator.vibrate) navigator.vibrate(50);
                openSingleEditModal(index, btn);
            }, 500);
        };
        
        const cancelPress = () => clearTimeout(pressTimer);

        btnEl.addEventListener('touchstart', startPress, {passive: true});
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
                    <input type="text" id="editBtnIcon" class="form-input" value="${btnData.icon}">
                </div>
                <div class="form-group">
                    <label class="form-label">Drink Name</label>
                    <input type="text" id="editBtnName" class="form-input" value="${btnData.name}">
                </div>
                <div style="display:flex; gap:10px;">
                    <div class="form-group" style="flex:1;">
                        <label class="form-label">Vol (ml)</label>
                        <input type="number" id="editBtnVol" class="form-input" value="${btnData.vol}">
                    </div>
                    <div class="form-group" style="flex:1;">
                        <label class="form-label">ABV (%)</label>
                        <input type="number" id="editBtnABV" step="0.1" class="form-input" value="${btnData.abv}">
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
        
        const updatedBtn = { 
            icon: newIcon, 
            name: document.getElementById('editBtnName').value, 
            vol: Number(document.getElementById('editBtnVol').value), 
            abv: Number(document.getElementById('editBtnABV').value), 
            isMaterial: isMat 
        };
        
        let currentArray = currentUserProfile.quickButtons || JSON.parse(JSON.stringify(DEFAULT_BUTTONS));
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
            const date = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
            const adjustedDate = new Date(date);
            if(adjustedDate.getHours() < 7) adjustedDate.setDate(adjustedDate.getDate() - 1);
            return adjustedDate.getFullYear().toString() === currentYearFilter;
        });
    }
    
    renderLogView(filteredDrinks);
    renderStatsView(filteredDrinks, currentYearFilter, currentUserProfile);
    updateWalletData(filteredDrinks, currentUserProfile); 
    renderClanView(filteredDrinks);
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
    const versionText = document.getElementById('appVersionText');
    if (!versionText) return;

    let secretPressTimer;
    let isSecretPress = false;

    const startSecretPress = (e) => {
        isSecretPress = false;
        secretPressTimer = setTimeout(() => {
            isSecretPress = true;
            if(navigator.vibrate) navigator.vibrate([50, 50, 50]); 
            
            const pinModal = document.getElementById('pinModal');
            const pinInput = document.getElementById('inSecretPin');
            if(pinModal && pinInput) {
                if(window.toggleMenu) window.toggleMenu(); 
                pinInput.value = '';
                pinInput.style.borderColor = 'var(--border-color)';
                pinModal.style.display = 'flex';
                // Small timeout to allow modal to render before focusing
                setTimeout(() => pinInput.focus(), 100);
            }
        }, 1000); 
    };

    const cancelSecretPress = () => clearTimeout(secretPressTimer);

    versionText.addEventListener('touchstart', startSecretPress, {passive: true});
    versionText.addEventListener('touchend', cancelSecretPress);
    versionText.addEventListener('touchmove', cancelSecretPress);
    versionText.addEventListener('mousedown', startSecretPress);
    versionText.addEventListener('mouseup', cancelSecretPress);
    versionText.addEventListener('mouseleave', cancelSecretPress);
    
    versionText.addEventListener('contextmenu', e => e.preventDefault());

    // Wire up the Unlock Button
    const btnUnlock = document.getElementById('btnUnlockVault');
    const pinInput = document.getElementById('inSecretPin');
    if(btnUnlock && pinInput) {
        btnUnlock.onclick = () => {
            if(pinInput.value === '1904') {
                document.getElementById('pinModal').style.display = 'none';
                if(window.openWalletSummary) window.openWalletSummary();
            } else {
                // Flash red and clear if incorrect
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
    
    // Wire up the secret trigger
    setupSecretBarTab();

    const profile = await getUserProfile(user.uid);
    currentUserProfile = profile || {};
    
    renderQuickButtons(currentUserProfile);
    
    initBadges(currentUserProfile, (updatedProfile) => {
        currentUserProfile = updatedProfile;
        // Re-calculate levels immediately when badges change (badge XP just updated)
        const unlockedBadges = currentUserProfile?.unlockedBadges || [];
        checkAndUpdateLevel(globalDrinks, currentUserProfile, unlockedBadges, BADGES_CONFIG);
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
    
    subscribeToDrinks(user.uid, (drinks) => {
        globalDrinks = drinks;
        checkBadges(drinks);
        
        // Pass both drinks and profile explicitly so levels.js can calculate badge XP
        checkAndUpdateLevel(drinks, currentUserProfile, currentUserProfile?.unlockedBadges || [], BADGES_CONFIG);
        
        // Pass profile so it can save your unlocked Archetypes!
        initPersona(drinks, currentUserProfile); 

        initWrapped(drinks, currentUserProfile);
        
        updateViews();
    });
}, () => initUI(null));