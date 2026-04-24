/*import { login, logout } from './auth.js';
import { getLocalClan, setLocalClan, deleteDrink, addDrink } from './db.js';
import { auth } from './auth.js';

// DOM Elements
const views = {
    login: document.getElementById('login-view'),
    app: document.getElementById('app-view'),
    loading: document.getElementById('loading-view')
};

// STATE VARIABLES
let rawDrinksData = []; 
let activeFilter = new Date().getFullYear().toString(); 
let rankingMode = 'intensity'; 
let timelineLimit = 30; 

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
    
    // Set default date to NOW (Local time)
    const now = new Date();
    const localIso = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
    
    if(manualModal.inputs.date) manualModal.inputs.date.value = localIso;
    if(manualModal.inputs.name) manualModal.inputs.name.value = "";
    // Keep Vol/ABV defaults or reset? Let's reset to defaults
    if(manualModal.inputs.vol) manualModal.inputs.vol.value = "200";
    if(manualModal.inputs.abv) manualModal.inputs.abv.value = "5.4";

    manualModal.overlay.style.display = 'flex';
}

function closeManualModal() {
    manualModal.overlay.style.display = 'none';
}

function saveManualEntry() {
    const name = manualModal.inputs.name.value;
    const vol = manualModal.inputs.vol.value;
    const abv = manualModal.inputs.abv.value;
    const dateStr = manualModal.inputs.date.value; // "YYYY-MM-DDTHH:MM"

    if(!name || !vol || !abv || !dateStr) {
        alert("Please fill all fields");
        return;
    }

    const dateObj = new Date(dateStr);
    
    // Call DB
    addDrink(auth.currentUser, name, vol, parseFloat(abv)/100, dateObj);
    closeManualModal();
}

// Wire up Manual Modal Events
if(manualModal.btnClose) manualModal.btnClose.onclick = closeManualModal;
if(manualModal.btnSave) manualModal.btnSave.onclick = saveManualEntry;
if(manualModal.overlay) {
    manualModal.overlay.onclick = (e) => {
        if(e.target === manualModal.overlay) closeManualModal();
    };
}


// --- SIDEBAR MENU LOGIC ---
const menu = {
    overlay: document.getElementById('menuOverlay'),
    panel: document.getElementById('sideMenu')
};

export function toggleMenu() {
    if(menu.panel.classList.contains('open')) {
        menu.panel.classList.remove('open');
        menu.overlay.style.display = 'none';
    } else {
        menu.panel.classList.add('open');
        menu.overlay.style.display = 'block';
    }
}

if(menu.overlay) {
    menu.overlay.onclick = toggleMenu;
}

export function setFilter(year, element) {
    activeFilter = year;
    timelineLimit = 30; 
    document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
    if(element) element.classList.add('active');
    toggleMenu();
    applyFilterAndRender();
}

export function switchRanking(mode) {
    rankingMode = mode;
    const btnInt = document.getElementById('btnRankIntensity');
    const btnQty = document.getElementById('btnRankQuantity');
    
    if(mode === 'intensity') {
        btnInt.classList.add('active');
        btnQty.classList.remove('active');
    } else {
        btnInt.classList.remove('active');
        btnQty.classList.add('active');
    }
    applyFilterAndRender();
}

export function loadMoreHistory() {
    timelineLimit += 50;
    applyFilterAndRender(); 
}

// --- CHANGELOG MODAL LOGIC ---
const modal = {
    overlay: document.getElementById('changelogModal'),
    btnOpen: document.getElementById('btnChangelog'),
    btnClose: document.getElementById('btnCloseChangelog')
};
if(modal.btnOpen && modal.overlay) {
    modal.btnOpen.onclick = () => { modal.overlay.style.display = 'flex'; };
    if(modal.btnClose) modal.btnClose.onclick = () => { modal.overlay.style.display = 'none'; };
    modal.overlay.onclick = (e) => { if(e.target === modal.overlay) modal.overlay.style.display = 'none'; };
}

function parseDate(timestamp) {
    if (!timestamp) return new Date(); 
    if (timestamp.toDate) return timestamp.toDate(); 
    return new Date(timestamp); 
}

function getAdjustedDate(dateObj) {
    const adjusted = new Date(dateObj);
    if (adjusted.getHours() < 7) { 
        adjusted.setDate(adjusted.getDate() - 1);
    }
    return adjusted;
}

window.confirmDelete = async (id, name) => {
    if(confirm(`Delete ${name}?`)) {
        await deleteDrink(id);
    }
};

export function initUI(user) {
    if(views.loading) views.loading.style.display = 'none';
    views.login.style.display = 'none';
    views.app.style.display = 'block';
    const badge = document.getElementById('userBadge');
    if(badge) badge.innerText = user.displayName ? user.displayName.split(" ")[0] : "User";
}

export function switchTab(tabName) {
    document.querySelectorAll('.page-content').forEach(el => el.style.display = 'none');
    const selectedPage = document.getElementById(`page-${tabName}`);
    if(selectedPage) selectedPage.style.display = 'block';
    const headerTitle = document.getElementById('headerTitle');
    if(headerTitle) headerTitle.innerText = tabName.charAt(0).toUpperCase() + tabName.slice(1);
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(el => el.classList.remove('active'));
    const map = { 'log': 0, 'stats': 1, 'clan': 2 };
    if(navItems[map[tabName]]) navItems[map[tabName]].classList.add('active');
}

export function renderFeed(drinks) {
    rawDrinksData = drinks;
    applyFilterAndRender();
}

function applyFilterAndRender() {
    let filteredDrinks = rawDrinksData;

    if (activeFilter !== 'ALL') {
        filteredDrinks = rawDrinksData.filter(d => {
            const date = getAdjustedDate(parseDate(d.timestamp));
            return date.getFullYear().toString() === activeFilter;
        });
    }

    renderTimeline(filteredDrinks);
    renderStats(filteredDrinks); 
    renderLeaderboard(filteredDrinks);
}

function renderTimeline(drinks) {
    try {
        const totalVol = drinks.reduce((acc, curr) => acc + (Number(curr.volume) || 0), 0);
        const volDisplay = document.getElementById('totalVolDisplay');
        if(volDisplay) volDisplay.innerText = `${(totalVol/1000).toFixed(1)} L`;

        const list = document.getElementById('activityLog');
        if(list) {
            list.innerHTML = "";
            const visibleDrinks = drinks.slice(0, timelineLimit);
            
            const btnContainer = document.getElementById('loadMoreContainer');
            if(btnContainer) {
                if(drinks.length > timelineLimit) {
                    btnContainer.style.display = 'block';
                } else {
                    btnContainer.style.display = 'none';
                }
            }

            let lastDateHeader = null;

            visibleDrinks.forEach((d) => {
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
                    ">${dateHeader}</div>`;
                    
                    headerLi.style.listStyle = "none";
                    list.appendChild(headerLi);
                    lastDateHeader = dateHeader;
                }

                const timeStr = rawDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                
                const li = document.createElement("li");
                li.className = "timeline-item";
                li.style.display = "flex";
                li.style.alignItems = "center";
                li.style.justifyContent = "space-between";
                
                li.innerHTML = `
                    <div style="display:flex; align-items:center; flex-grow:1;">
                        <div class="time-pill">${timeStr}</div>
                        <div class="timeline-track"></div>
                        <div class="drink-info">
                            <div class="drink-title">${d.drinkName || "Unknown"}</div>
                            <div class="drink-meta">${d.volume || 0}ml • ${((d.abv||0)*100).toFixed(1)}%</div>
                        </div>
                    </div>
                    <button onclick="window.confirmDelete('${d.id}', '${d.drinkName}')" 
                        style="background:none; border:none; color:#E53935; cursor:pointer; padding:8px; opacity:0.6;">
                        <span class="material-symbols-rounded" style="font-size:20px;">delete</span>
                    </button>
                `;
                list.appendChild(li);
            });
        }
    } catch (err) {
        console.error("Render Timeline Error:", err);
    }
}

function renderStats(drinks) {
    if (drinks.length === 0) {
        document.getElementById('statTotalVol').innerText = "0 L";
        document.getElementById('statPureAlc').innerText = "0 L";
        document.getElementById('statCount').innerText = "0";
        document.getElementById('rankingList').innerHTML = "";
        document.getElementById('dailyAvgDisplay').innerText = "0.0 L";
        // Continue to render empty charts
    }

    const totalVol = drinks.reduce((acc, d) => acc + (Number(d.volume)||0), 0);
    const pureAlcMl = drinks.reduce((acc, d) => acc + ((Number(d.volume)||0) * (Number(d.abv)||0)), 0);
    const totalCount = drinks.length;

    const elVol = document.getElementById('statTotalVol');
    const elAlc = document.getElementById('statPureAlc');
    const elCount = document.getElementById('statCount');

    if(elVol) elVol.innerText = (totalVol / 1000).toFixed(1) + ' L';
    if(elAlc) elAlc.innerText = (pureAlcMl / 1000).toFixed(2) + ' L';
    if(elCount) elCount.innerText = totalCount;

    renderRankings(drinks);

    // HEATMAP
    const heatmapContainer = document.getElementById('heatmap-container');
    if (heatmapContainer) {
        heatmapContainer.innerHTML = "";
        heatmapContainer.style.display = "grid";
        heatmapContainer.style.gridTemplateColumns = "20px repeat(12, 1fr)";
        heatmapContainer.style.gap = "1px"; 
        heatmapContainer.style.width = "100%";
        heatmapContainer.style.height = "auto";
        heatmapContainer.style.overflow = "visible";
        heatmapContainer.style.padding = "0 4px";
        
        const intensityMap = {};
        drinks.forEach(d => {
            const dateObj = getAdjustedDate(parseDate(d.timestamp)); 
            const key = dateObj.toISOString().split('T')[0];
            intensityMap[key] = (intensityMap[key] || 0) + (d.volume || 0);
        });

        heatmapContainer.appendChild(document.createElement('div')); 
        const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
        months.forEach(m => {
            const header = document.createElement('div');
            header.innerText = m;
            header.style.textAlign = "center";
            header.style.fontSize = "9px";
            header.style.color = "var(--text-secondary)";
            header.style.fontWeight = "bold";
            header.style.marginBottom = "4px";
            heatmapContainer.appendChild(header);
        });

        const displayYear = (activeFilter !== 'ALL') ? parseInt(activeFilter) : 2026; 

        for (let day = 1; day <= 31; day++) {
            const dayLabel = document.createElement('div');
            dayLabel.innerText = day;
            dayLabel.style.fontSize = "9px";
            dayLabel.style.color = "var(--text-secondary)";
            dayLabel.style.textAlign = "right";
            dayLabel.style.paddingRight = "6px";
            dayLabel.style.lineHeight = "10px"; 
            heatmapContainer.appendChild(dayLabel);

            for (let month = 0; month < 12; month++) {
                const d = new Date(displayYear, month, day);
                const isValidDate = d.getMonth() === month;

                const box = document.createElement('div');
                box.style.width = "100%";
                box.style.height = "10px"; 
                box.style.borderRadius = "1px";

                if (isValidDate) {
                    const key = d.toISOString().split('T')[0];
                    const vol = intensityMap[key] || 0;
                    
                    if (vol === 0) box.style.background = '#2A2A2A'; 
                    else if (vol < 600) box.style.background = '#4E342E';
                    else if (vol < 1500) box.style.background = '#BF360C';
                    else if (vol < 3000) box.style.background = '#F57C00';
                    else if (vol < 4500) box.style.background = '#FFC107';
                    else box.style.background = '#D500F9';
                    
                    box.title = `${d.toLocaleDateString()}: ${vol}ml`;
                } else {
                    box.style.background = "transparent";
                }
                heatmapContainer.appendChild(box);
            }
        }
    }

    // PIE CHART
    const prefContainer = document.getElementById('preferences-container');
    if (prefContainer) {
        prefContainer.innerHTML = "";
        if (drinks.length > 0) {
            const counts = {};
            drinks.forEach(d => {
                const name = (d.drinkName || "").toLowerCase();
                let type = "Other";
                if (name.includes('fino') || name.includes('mini') || name.includes('caneca') || name.includes('príncipe') || name.includes('beer') || name.includes('cerveja')) type = "Beer";
                else if (name.includes('whisky') || name.includes('gin') || name.includes('vodka')) type = "Spirits";
                else if (name.includes('wine') || name.includes('vinho')) type = "Wine";
                else if (name.includes('shot')) type = "Shots";
                counts[type] = (counts[type] || 0) + 1;
            });

            const total = drinks.length;
            const colors = { "Beer": "#FBC531", "Spirits": "#E84118", "Wine": "#9C27B0", "Shots": "#4CD137", "Other": "#7F8FA6" };
            let gradientStr = "";
            let currentDeg = 0;
            const types = Object.keys(counts).sort();
            types.forEach((type, index) => {
                const count = counts[type];
                const deg = (count / total) * 360;
                const color = colors[type] || colors["Other"];
                gradientStr += `${color} ${currentDeg}deg ${currentDeg + deg}deg`;
                if (index < types.length - 1) gradientStr += ", ";
                currentDeg += deg;
            });

            const wrapper = document.createElement("div");
            wrapper.style.display = "flex";
            wrapper.style.alignItems = "center";
            wrapper.style.justifyContent = "space-around";
            wrapper.style.padding = "10px";

            const pie = document.createElement("div");
            pie.style.width = "100px";
            pie.style.height = "100px";
            pie.style.borderRadius = "50%";
            pie.style.background = `conic-gradient(${gradientStr})`;
            pie.style.border = "4px solid var(--bg-card)";
            pie.style.boxShadow = "0 0 10px rgba(0,0,0,0.2)";

            const legend = document.createElement("div");
            legend.style.display = "flex";
            legend.style.flexDirection = "column";
            legend.style.gap = "6px";

            types.forEach(type => {
                const pct = Math.round((counts[type] / total) * 100);
                const color = colors[type] || colors["Other"];
                const item = document.createElement("div");
                item.style.display = "flex";
                item.style.alignItems = "center";
                item.style.fontSize = "11px";
                item.style.color = "var(--text-secondary)";
                item.innerHTML = `
                    <div style="width:8px; height:8px; border-radius:50%; background:${color}; margin-right:8px;"></div>
                    <span>${type} <strong style="color:var(--text-primary)">${pct}%</strong></span>
                `;
                legend.appendChild(item);
            });
            wrapper.appendChild(pie);
            wrapper.appendChild(legend);
            prefContainer.appendChild(wrapper);
        }
    }
    
    // CHART REFRESH
    renderMonthlyChart(drinks);
}

function renderRankings(drinks) {
    const list = document.getElementById('rankingList');
    if(!list) return;
    list.innerHTML = "";

    const dailyStats = {};
    drinks.forEach(d => {
        const adjusted = getAdjustedDate(parseDate(d.timestamp));
        const dateKey = adjusted.toISOString().split('T')[0]; 
        const displayDate = adjusted.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

        if(!dailyStats[dateKey]) {
            dailyStats[dateKey] = { date: displayDate, vol: 0, alc: 0 };
        }
        
        dailyStats[dateKey].vol += (Number(d.volume) || 0);
        dailyStats[dateKey].alc += ((Number(d.volume) || 0) * (Number(d.abv) || 0));
    });

    const daysArray = Object.values(dailyStats);
    
    if(rankingMode === 'intensity') {
        daysArray.sort((a, b) => b.alc - a.alc);
    } else {
        daysArray.sort((a, b) => b.vol - a.vol);
    }

    const top5 = daysArray.slice(0, 5);

    top5.forEach((day, index) => {
        const li = document.createElement('li');
        li.className = 'ranking-item';
        
        let valueDisplay = "";
        if(rankingMode === 'intensity') {
            valueDisplay = `${day.alc.toFixed(0)} ml (PA)`;
        } else {
            valueDisplay = `${(day.vol / 1000).toFixed(1)} L`;
        }

        li.innerHTML = `
            <span class="ranking-rank">#${index + 1}</span>
            <span class="ranking-date">${day.date}</span>
            <span class="ranking-val">${valueDisplay}</span>
        `;
        list.appendChild(li);
    });

    const totalPA = daysArray.reduce((acc, curr) => acc + curr.alc, 0);
    const uniqueDays = daysArray.length;
    
    const avgDisplay = document.getElementById('dailyAvgDisplay');
    if(avgDisplay) {
        if(uniqueDays > 0) {
            avgDisplay.innerText = `${(totalPA / uniqueDays).toFixed(0)} ml`;
        } else {
            avgDisplay.innerText = "0 ml";
        }
    }
}

function renderMonthlyChart(drinks) {
    const container = document.getElementById('monthly-chart-container');
    if (!container) return;
    
    container.innerHTML = "";
    
    const monthlyVols = new Array(12).fill(0);
    drinks.forEach(d => {
        const date = getAdjustedDate(parseDate(d.timestamp));
        const monthIndex = date.getMonth(); 
        monthlyVols[monthIndex] += (Number(d.volume) || 0);
    });

    const rawMax = Math.max(...monthlyVols) || 1000;
    const maxVol = rawMax; 

    const axis = document.createElement('div');
    axis.style.width = "24px"; 
    axis.style.height = "100%";
    axis.style.display = "flex";
    axis.style.flexDirection = "column";
    axis.style.justifyContent = "space-between";
    axis.style.paddingBottom = "15px"; 
    axis.style.fontSize = "8px";
    axis.style.color = "var(--text-secondary)";
    axis.style.textAlign = "right";
    axis.style.paddingRight = "4px";
    axis.style.borderRight = "1px solid var(--border-color)";
    axis.style.marginRight = "4px";

    axis.innerHTML = `
        <div>${(maxVol/1000).toFixed(1)}</div>
        <div>${(maxVol*0.80/1000).toFixed(1)}</div>
        <div>${(maxVol*0.60/1000).toFixed(1)}</div>
        <div>${(maxVol*0.40/1000).toFixed(1)}</div>
        <div>${(maxVol*0.20/1000).toFixed(1)}</div>
        <div>0</div>
    `;
    container.appendChild(axis);

    const monthLabels = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
    
    monthlyVols.forEach((vol, index) => {
        const heightPct = (vol / maxVol) * 100;
        
        const wrapper = document.createElement('div');
        wrapper.style.display = "flex";
        wrapper.style.flexDirection = "column";
        wrapper.style.alignItems = "center";
        wrapper.style.flex = "1"; 
        wrapper.style.height = "100%";
        wrapper.style.justifyContent = "flex-end";

        const bar = document.createElement('div');
        bar.style.width = "70%"; 
        bar.style.height = heightPct > 0 ? `${heightPct}%` : "1px"; 
        bar.style.backgroundColor = vol > 0 ? "var(--accent-primary)" : "var(--border-color)";
        bar.style.borderRadius = "2px 2px 0 0";
        bar.style.transition = "height 0.3s ease";
        bar.title = `${monthLabels[index]}: ${(vol/1000).toFixed(1)} L`;

        const label = document.createElement('div');
        label.innerText = monthLabels[index];
        label.style.fontSize = "9px";
        label.style.color = "var(--text-secondary)";
        label.style.marginTop = "4px";

        wrapper.appendChild(bar);
        wrapper.appendChild(label);
        container.appendChild(wrapper);
    });
}

function renderLeaderboard(drinks) {
    const list = document.getElementById('leaderboardList');
    if(!list) return;
    const stats = {};
    drinks.forEach(d => {
        const u = d.user || "Anonymous";
        stats[u] = (stats[u] || 0) + (Number(d.volume) || 0);
    });
    const sorted = Object.entries(stats).sort((a,b) => b[1] - a[1]);
    list.innerHTML = "";
    sorted.forEach(([name, vol], index) => {
        const li = document.createElement("li");
        li.style.padding = "12px 0";
        li.style.borderBottom = "1px solid var(--border-color)";
        li.style.display = "flex";
        li.style.justifyContent = "space-between";
        const rank = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index+1}`;
        const color = index < 3 ? "var(--text-primary)" : "var(--text-secondary)";
        li.innerHTML = `
            <div>
                <span style="margin-right:8px; font-size:14px;">${rank}</span>
                <span style="font-weight:600; color:${color}">${name}</span>
            </div>
            <span style="color:var(--accent-primary); font-weight:bold;">${(vol/1000).toFixed(1)} L</span>
        `;
        list.appendChild(li);
    });
}
*/