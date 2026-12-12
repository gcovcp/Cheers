// public/js/ui/wallet.js
// RULE: NO ?v= tags on imports
import { auth } from '../auth.js';
import { saveUserProfile } from '../db.js';
import { getAdjustedDate, closeMenuIfOpen } from './shared.js';
import { escapeHtml, toDateObj } from '../utils/alcohol.js';

let currentProfile = {};
let currentDrinks = [];

export function initWallet(profile) {
    currentProfile = profile || {};

    window.openWalletSummary = () => {
        closeMenuIfOpen();
        renderWalletSummaryModal();
    };
    window.closeWalletModal = () => {
        const modal = document.getElementById('walletSummaryModal');
        if (modal) modal.style.display = 'none';
    };
    window.openPriceEditor = () => {
        const summary = document.getElementById('walletSummaryModal');
        if (summary) summary.style.display = 'none';
        renderPriceEditorModal();
    };
}

// Logic to calculate stats
function getWalletCalculations(drinks, profile) {
    if (!drinks || drinks.length === 0) return { total: 0, monthly: 0, daily: 0 };

    const prices = profile.prices || {};
    let totalSpent = 0;
    const uniqueDays = new Set();

    drinks.forEach(d => {
        const price = Number(prices[d.drinkName]) || 0;
        totalSpent += price;
        const dateObj = toDateObj(d.timestamp);
        uniqueDays.add(getAdjustedDate(dateObj).toDateString());
    });

    const sortedTimes = drinks.map(d => toDateObj(d.timestamp).getTime()).sort((a, b) => a - b);
    const daysSpan = Math.max(1, (sortedTimes[sortedTimes.length - 1] - sortedTimes[0]) / (1000 * 60 * 60 * 24));
    const monthsSpan = Math.max(1, daysSpan / 30.44);

    return {
        total: totalSpent,
        monthly: totalSpent / monthsSpan,
        daily: uniqueDays.size > 0 ? totalSpent / uniqueDays.size : 0
    };
}

// STEP 1: The Overview Modal
function renderWalletSummaryModal() {
    let modal = document.getElementById('walletSummaryModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'walletSummaryModal';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    }

    const stats = getWalletCalculations(currentDrinks, currentProfile);

    modal.innerHTML = `
        <div class="modal-content" style="text-align:center;">
            <div class="modal-header">
                <div style="display:flex; align-items:center; gap:10px;">
                    <span class="material-symbols-rounded" style="color:#4CAF50;">account_balance_wallet</span>
                    <span class="modal-title">The Bar Tab</span>
                </div>
                <button onclick="closeWalletModal()" class="modal-close"><span class="material-symbols-rounded">close</span></button>
            </div>
            
            <div style="padding: 20px 0;">
                <div style="margin-bottom: 24px;">
                    <div style="font-size:12px; color:var(--text-secondary); text-transform:uppercase; letter-spacing:1px;">Total Spent</div>
                    <div style="font-size:42px; font-weight:900; color:#4CAF50;">€${stats.total.toFixed(2)}</div>
                </div>

                <div style="display:flex; justify-content:space-around; background:var(--bg-app); border-radius:16px; padding:20px; border:1px solid var(--border-color);">
                    <div>
                        <div style="font-size:10px; color:var(--text-secondary); text-transform:uppercase;">Avg / Month</div>
                        <div style="font-size:18px; font-weight:bold; color:var(--text-primary); margin-top:4px;">€${stats.monthly.toFixed(2)}</div>
                    </div>
                    <div style="width:1px; background:var(--border-color);"></div>
                    <div>
                        <div style="font-size:10px; color:var(--text-secondary); text-transform:uppercase;">Avg / Drink Day</div>
                        <div style="font-size:18px; font-weight:bold; color:var(--text-primary); margin-top:4px;">€${stats.daily.toFixed(2)}</div>
                    </div>
                </div>
            </div>

            <button class="btn-primary" onclick="openPriceEditor()" style="background:var(--bg-app); color:var(--text-primary); border:1px solid var(--border-color); margin-top:10px;">
                <span class="material-symbols-rounded" style="font-size:18px; vertical-align:middle; margin-right:8px;">edit_note</span> Manage Prices
            </button>
        </div>
    `;
    modal.style.display = 'flex';
}

// STEP 2: The Detailed Price Editor
function renderPriceEditorModal() {
    let modal = document.getElementById('priceEditorModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'priceEditorModal';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    }

    const prices = currentProfile.prices || {};
    const uniqueDrinks = [...new Set([
        ...currentDrinks.map(d => d.drinkName).filter(Boolean),
        ...Object.keys(prices)
    ])].sort();

    let listHtml = '';
    uniqueDrinks.forEach(name => {
        const val = prices[name] !== undefined ? prices[name] : 0;
        const safeName = escapeHtml(name);
        listHtml += `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:12px; border-bottom:1px solid var(--border-color);">
                <span style="font-size:14px; color:var(--text-primary); flex:1;">${safeName}</span>
                <div style="display:flex; align-items:center; background:var(--bg-card); border:1px solid var(--border-color); border-radius:8px; padding:6px 10px;">
                    <span style="color:var(--text-secondary); margin-right:4px;">€</span>
                    <input type="number" class="wallet-edit-input" data-drink="${safeName}" value="${val}" step="0.01" min="0" style="width:60px; background:transparent; border:none; color:var(--text-primary); font-weight:bold; text-align:right; outline:none;">
                </div>
            </div>
        `;
    });

    modal.innerHTML = `
        <div class="modal-content" style="max-height:80vh; display:flex; flex-direction:column;">
            <div class="modal-header">
                <span class="modal-title">Manage Prices</span>
                <button id="btnPriceEditorBack" class="modal-close">
                    <span class="material-symbols-rounded">arrow_back</span>
                </button>
            </div>
            <div style="overflow-y:auto; flex-grow:1; margin: 15px 0; padding-right:5px;">
                ${listHtml || '<p style="text-align:center; color:var(--text-secondary);">No history found.</p>'}
            </div>
            <button class="btn-primary" id="btnSavePriceList">Save & Close</button>
        </div>
    `;
    modal.style.display = 'flex';

    // Properly bind back button (previously called non-global renderWalletSummaryModal)
    const backBtn = document.getElementById('btnPriceEditorBack');
    if (backBtn) {
        backBtn.onclick = () => {
            modal.style.display = 'none';
            renderWalletSummaryModal();
        };
    }

    document.getElementById('btnSavePriceList').onclick = async () => {
        const mergedPrices = { ...(currentProfile.prices || {}) };
        modal.querySelectorAll('.wallet-edit-input').forEach(input => {
            const key = input.getAttribute('data-drink');
            if (key) mergedPrices[key] = Math.max(0, parseFloat(input.value) || 0);
        });

        currentProfile.prices = mergedPrices;
        modal.style.display = 'none';

        try {
            await saveUserProfile(auth.currentUser.uid, { prices: mergedPrices });
            renderWalletSummaryModal();
        } catch (e) { alert("Error saving."); }
    };
}

// Called by app.js updateViews
export function updateWalletData(drinks, profile) {
    currentDrinks = drinks;
    currentProfile = profile;
}
