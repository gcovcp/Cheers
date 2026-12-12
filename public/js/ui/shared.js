// public/js/ui/shared.js

import { CHANGELOG_DATA } from '../data/changelogData.js';

export function parseDate(timestamp) {
    if (!timestamp) return new Date();
    if (timestamp.toDate) return timestamp.toDate();
    return new Date(timestamp);
}

// Any drink logged before 7:00 AM counts as the previous night's drinking session
export function getAdjustedDate(dateObj) {
    const adjusted = new Date(dateObj);
    if (adjusted.getHours() < 7) {
        adjusted.setDate(adjusted.getDate() - 1);
    }
    return adjusted;
}

export function initUI(user) {
    const loginView = document.getElementById('login-view');
    const appView = document.getElementById('app-view');
    const loadingView = document.getElementById('loading-view');

    if (loadingView) loadingView.style.display = 'none';

    if (user) {
        if (loginView) loginView.style.display = 'none';
        if (appView) appView.style.display = 'block';
    } else {
        if (loginView) loginView.style.display = 'flex';
        if (appView) appView.style.display = 'none';
    }
}

export function switchTab(tabId) {
    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');

    const selectedPage = document.getElementById('page-' + tabId);
    if (selectedPage) selectedPage.style.display = 'block';

    document.querySelectorAll('.bottom-nav .nav-item').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.querySelector(`.bottom-nav .nav-item[onclick="switchTab('${tabId}')"]`);
    if (activeBtn) activeBtn.classList.add('active');

    const titleMap = {
        'log': 'Log',
        'stats': 'Stats',
        'clan': 'Clan'
    };
    const headerTitle = document.getElementById('headerTitle');
    if (headerTitle) headerTitle.innerText = titleMap[tabId] || 'Cheers';
}

export function closeMenuIfOpen() {
    const menu = document.getElementById('sideMenu');
    const overlay = document.getElementById('menuOverlay');
    if (menu && menu.classList.contains('open')) {
        menu.classList.remove('open');
        if (overlay) overlay.style.display = 'none';
    }
}

export function toggleMenu() {
    const menu = document.getElementById('sideMenu');
    const overlay = document.getElementById('menuOverlay');
    if (!menu || !overlay) return;

    if (menu.classList.contains('open')) {
        menu.classList.remove('open');
        overlay.style.display = 'none';
    } else {
        menu.classList.add('open');
        overlay.style.display = 'block';
    }
}

export function updateFilterUI(year, element) {
    document.querySelectorAll('#yearFilterList .menu-item').forEach(item => {
        item.classList.remove('active');
    });

    if (element) {
        element.classList.add('active');
    } else {
        const match = document.querySelector(`#yearFilterList .menu-item[data-year="${year}"]`);
        if (match) match.classList.add('active');
    }

    closeMenuIfOpen();
}

export function initChangelog() {
    const btnOpen = document.getElementById('btnChangelog');
    const btnClose = document.getElementById('btnCloseChangelog');
    const modal = document.getElementById('changelogModal');
    const container = document.getElementById('changelogContainer');

    if (btnOpen) {
        btnOpen.onclick = () => {
            if (container && CHANGELOG_DATA) {
                const yr = new Date().getFullYear();
                container.innerHTML = CHANGELOG_DATA.map((release, index) => {
                    const titleStyle = index > 0 ? 'style="color:var(--text-secondary);"' : '';
                    const listItems = release.changes.map(c => `<li>${c}</li>`).join('');

                    return `
                        <div class="changelog-section">
                            <div class="changelog-version" ${titleStyle}>${release.version}</div>
                            <ul class="changelog-list">
                                ${listItems}
                            </ul>
                        </div>
                    `;
                }).join('') + `<div style="margin-top:20px; text-align:center; color:#555; font-size:11px;">Cheers App &copy; ${yr}</div>`;
            }

            if (modal) modal.style.display = 'flex';
        };
    }

    if (btnClose) btnClose.onclick = () => { if (modal) modal.style.display = 'none'; };

    if (modal) {
        modal.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };
    }

    const menuOverlay = document.getElementById('menuOverlay');
    if (menuOverlay) menuOverlay.onclick = closeMenuIfOpen;
}
