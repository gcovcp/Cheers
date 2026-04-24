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
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
    
    // Show selected page
    const selectedPage = document.getElementById('page-' + tabId);
    if (selectedPage) selectedPage.style.display = 'block';

    // Update Bottom Nav active state
    document.querySelectorAll('.bottom-nav .nav-item').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.querySelector(`.bottom-nav .nav-item[onclick="switchTab('${tabId}')"]`);
    if (activeBtn) activeBtn.classList.add('active');

    // Update Header Title
    const titleMap = {
        'log': 'Log',
        'stats': 'Stats',
        'clan': 'Clan'
    };
    const headerTitle = document.getElementById('headerTitle');
    if (headerTitle) headerTitle.innerText = titleMap[tabId] || 'Cheers';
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
    if (!element) return;
    
    // Remove active class from all menu items
    document.querySelectorAll('.menu-list .menu-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to the clicked item
    element.classList.add('active');
    
    // Close the menu after selection
    toggleMenu(); 
}

export function initChangelog() {
    const btnOpen = document.getElementById('btnChangelog');
    const btnClose = document.getElementById('btnCloseChangelog');
    const modal = document.getElementById('changelogModal');
    const container = document.getElementById('changelogContainer');

    if (btnOpen) {
        btnOpen.onclick = () => {
            // DEBUGGING LOGS (Press F12 to see these!)
            console.log("INFO BUTTON CLICKED");
            console.log("Is Container found? ", !!container);
            console.log("Did Data load? ", CHANGELOG_DATA);

            // Force the HTML to rebuild every time the button is clicked
            if (container && CHANGELOG_DATA) {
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
                }).join('') + `<div style="margin-top:20px; text-align:center; color:#555; font-size:11px;">Cheers App &copy; 2026</div>`;
            }
            
            if (modal) modal.style.display = 'flex';
        };
    }

    if (btnClose) btnClose.onclick = () => modal.style.display = 'none';
    
    if (modal) {
        modal.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        }
    }
    
    const menuOverlay = document.getElementById('menuOverlay');
    if (menuOverlay) menuOverlay.onclick = toggleMenu;
}