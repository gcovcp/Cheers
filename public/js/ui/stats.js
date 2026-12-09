// public/js/ui/stats.js
// RULE: NO ?v= tags — causes Firebase double-init black screen on F5
import { parseDate, getAdjustedDate } from './shared.js';

// --- STATE ---
let rankingMode = 'intensity'; 
let cachedDrinks = []; 

function getNormalizedABV(abvValue) {
    let abv = Number(abvValue) || 0;
    if (abv > 0 && abv <= 1.0) {
        return abv * 100;
    }
    return abv;
}

// --- EXPORTED FUNCTIONS ---

export function switchRanking(mode) {
    rankingMode = mode;
    const btnInt = document.getElementById('btnRankIntensity');
    const btnQty = document.getElementById('btnRankQuantity');
    
    if(btnInt && btnQty) {
        if(mode === 'intensity') {
            btnInt.classList.add('active');
            btnQty.classList.remove('active');
        } else {
            btnInt.classList.remove('active');
            btnQty.classList.add('active');
        }
    }
    
    if (cachedDrinks.length > 0) {
        renderRankings(cachedDrinks);
    }
}

export function renderStatsView(drinks, currentYearFilter, userProfile = null) {
    cachedDrinks = drinks;

    // 1. RENDER SOBRIETY ANALYZER
    renderSobriety(drinks, userProfile);

    // 2. SUMMARY CARDS
    if (!drinks || drinks.length === 0) {
        updateSummary(0, 0, 0);
        const list = document.getElementById('rankingList');
        if(list) list.innerHTML = "";
        const avg = document.getElementById('dailyAvgDisplay');
        if(avg) avg.innerText = "0.0 L";
        return;
    }

    const totalVol = drinks.reduce((acc, d) => acc + (Number(d.volume)||0), 0);
    const pureAlcMl = drinks.reduce((acc, d) => acc + ((Number(d.volume)||0) * (getNormalizedABV(d.abv)/100)), 0);
    const totalCount = drinks.length;

    updateSummary(totalVol, pureAlcMl, totalCount);

    // 3. RENDER COMPONENTS
    renderRankings(drinks);
    
    const displayYear = (currentYearFilter !== 'all' && currentYearFilter !== 'ALL') 
        ? parseInt(currentYearFilter) 
        : new Date().getFullYear();

    renderHeatmap(drinks, displayYear);
    renderPieChart(drinks);
    renderMonthlyChart(drinks);
}

// --- ADVANCED SOBRIETY MATH ENGINE (WATSON FORMULA) ---

function renderSobriety(drinks, profile) {
    const card = document.getElementById('sobrietyCard');
    if(!card) return;

    if(!profile || !profile.weight || !profile.sex || !profile.age || !profile.height) {
        card.style.display = 'none'; 
        return;
    }

    card.style.display = 'block';

    const weightKg = parseFloat(profile.weight);
    const age = parseFloat(profile.age);
    const heightCm = parseFloat(profile.height);

    // 1. CALCULATE TOTAL BODY WATER (TBW) IN LITERS
    let TBW;
    if (profile.sex === 'male') {
        TBW = 2.447 - (0.09156 * age) + (0.1074 * heightCm) + (0.3362 * weightKg);
    } else {
        TBW = -2.097 + (0.1069 * heightCm) + (0.2466 * weightKg);
    }

    // 2. VOLUME OF DISTRIBUTION (Water ratio in blood is ~80.6%)
    const volumeOfDistribution = TBW / 0.806;

    // 3. METABOLIC BURN RATE
    const userMetabolism = profile.metabolism ? parseFloat(profile.metabolism) : 0.015;
    const metabolismRateGramsPerLiter = userMetabolism * 10; 
    
    const burnRateGramsPerHour = metabolismRateGramsPerLiter * volumeOfDistribution;

    // 4. READ THE FOOD TOGGLE STATE
    const foodToggle = document.getElementById('foodToggle');
    const hasFood = foodToggle ? foodToggle.checked : false;
    const absorptionFactor = hasFood ? 0.75 : 1.0; 

    // 5. FETCH RECENT DRINKS
    const now = new Date();
    const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);
    
    const recentDrinks = drinks.filter(d => {
        const dDate = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        return dDate > twentyFourHoursAgo;
    });

    recentDrinks.sort((a, b) => {
        const dateA = a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp);
        const dateB = b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp);
        return dateA - dateB;
    });

    // 6. TIME-DECAY ALGORITHM
    let alcoholPoolGrams = 0;
    let lastTime = null;

    recentDrinks.forEach(d => {
        const dTime = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        
        if (lastTime) {
            const gapHours = (dTime - lastTime) / (1000 * 60 * 60);
            alcoholPoolGrams -= (gapHours * burnRateGramsPerHour);
            if(alcoholPoolGrams < 0) alcoholPoolGrams = 0;
        }

        const grams = (Number(d.volume) * (getNormalizedABV(d.abv)/100)) * 0.789 * absorptionFactor;
        alcoholPoolGrams += grams;
        lastTime = dTime;
    });

    if (lastTime) {
        const finalGapHours = (now - lastTime) / (1000 * 60 * 60);
        alcoholPoolGrams -= (finalGapHours * burnRateGramsPerHour);
        if(alcoholPoolGrams < 0) alcoholPoolGrams = 0;
    }

    // 7. FINAL BAC CALCULATION
    const currentBAC = alcoholPoolGrams / volumeOfDistribution;
    
    // 8. UPDATE UI
    const elStatus = document.getElementById('sobrietyStatus');
    const elValue = document.getElementById('bacValueDisplay');
    const elFill = document.getElementById('bacFill');
    const elTime = document.getElementById('soberTimeDisplay');

    elValue.innerHTML = `${currentBAC.toFixed(2)} <span style="font-size:12px; font-weight:normal; color:var(--text-secondary);">g/L</span>`;

    const pct = Math.min((currentBAC / 2.5) * 100, 100);
    elFill.style.width = `${pct}%`;
    
    // NEW, SAFE, FUN LABELS APPLIED HERE
    if(currentBAC < 0.1) {
        elStatus.innerText = "Sober";
        elStatus.style.color = "#4CAF50"; 
        elStatus.style.background = "rgba(76, 175, 80, 0.1)";
    } else if (currentBAC < 0.5) {
        elStatus.innerText = "Still Safe"; 
        elStatus.style.color = "#8BC34A"; 
        elStatus.style.background = "rgba(139, 195, 74, 0.1)";
    } else if (currentBAC < 0.8) {
        elStatus.innerText = "Buzzed"; 
        elStatus.style.color = "#FFC107"; 
        elStatus.style.background = "rgba(255, 193, 7, 0.1)";
    } else if (currentBAC < 1.2) {
        elStatus.innerText = "Drunk"; 
        elStatus.style.color = "#FF9800"; 
        elStatus.style.background = "rgba(255, 152, 0, 0.1)";
    } else {
        elStatus.innerText = "Wasted"; 
        elStatus.style.color = "#F44336"; 
        elStatus.style.background = "rgba(244, 67, 54, 0.1)";
    }

    if(currentBAC > 0.01) {
        const hoursToZero = alcoholPoolGrams / burnRateGramsPerHour;
        const soberDate = new Date(now.getTime() + (hoursToZero * 60 * 60 * 1000));
        const timeStr = soberDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        const h = Math.floor(hoursToZero);
        const m = Math.round((hoursToZero - h) * 60);
        elTime.innerText = `Sober in ~${h}h ${m}m (${timeStr})`;
    } else {
        elTime.innerText = "";
    }
}

// --- INTERNAL RENDERERS ---

function updateSummary(vol, alc, count) {
    const elVol = document.getElementById('statTotalVol');
    const elAlc = document.getElementById('statPureAlc');
    const elCount = document.getElementById('statCount');

    if(elVol) elVol.innerText = (vol / 1000).toFixed(1) + ' L';
    if(elAlc) elAlc.innerText = (alc / 1000).toFixed(2) + ' L';
    if(elCount) elCount.innerText = count;
}

function renderRankings(drinks) {
    const list = document.getElementById('rankingList');
    if(!list) return;
    list.innerHTML = "";

    const dailyStats = {};
    const toLocalKey2 = (dateObj) => {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };
    drinks.forEach(d => {
        const adjusted = getAdjustedDate(parseDate(d.timestamp));
        const dateKey = toLocalKey2(adjusted);
        const displayDate = adjusted.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

        if(!dailyStats[dateKey]) {
            dailyStats[dateKey] = { date: displayDate, vol: 0, alc: 0 };
        }
        
        dailyStats[dateKey].vol += (Number(d.volume) || 0);
        dailyStats[dateKey].alc += ((Number(d.volume) || 0) * (getNormalizedABV(d.abv)/100));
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

    const uniqueDays = daysArray.length;
    const avgDisplay = document.getElementById('dailyAvgDisplay');
    
    if(avgDisplay) {
        if(uniqueDays === 0) {
            avgDisplay.innerText = "0";
            return;
        }

        if(rankingMode === 'intensity') {
            const totalPA = daysArray.reduce((acc, curr) => acc + curr.alc, 0);
            avgDisplay.innerText = `${(totalPA / uniqueDays).toFixed(0)} ml (PA)`;
        } else {
            const totalVol = daysArray.reduce((acc, curr) => acc + curr.vol, 0);
            avgDisplay.innerText = `${(totalVol / uniqueDays / 1000).toFixed(2)} L`;
        }
    }
}

function renderHeatmap(drinks, displayYear) {
    const heatmapContainer = document.getElementById('heatmap-container');
    if (!heatmapContainer) return;

    heatmapContainer.innerHTML = "";
    heatmapContainer.style.display = "grid";
    heatmapContainer.style.gridTemplateColumns = "20px repeat(12, 1fr)";
    heatmapContainer.style.gap = "1px"; 
    heatmapContainer.style.width = "100%";
    heatmapContainer.style.padding = "0 4px";
    
    const intensityMap = {};
    // Helper: build a YYYY-MM-DD key from LOCAL date components.
    // NEVER use .toISOString() here — it converts to UTC and in timezones
    // east of UTC it shifts the date back by 1-2 hours, splitting a single
    // adjusted session across two different keys.
    const toLocalKey = (dateObj) => {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    drinks.forEach(d => {
        const dateObj = getAdjustedDate(parseDate(d.timestamp));
        if (dateObj.getFullYear() === displayYear) {
            const key = toLocalKey(dateObj);
            intensityMap[key] = (intensityMap[key] || 0) + (d.volume || 0);
        }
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
                // Build key from LOCAL date components to match intensityMap exactly.
                // new Date(year, month, day) is local midnight, but .toISOString() would
                // convert it to UTC and produce the previous day's date in UTC+1/+2.
                const key = toLocalKey(d);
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

    const legendContainer = document.createElement('div');
    legendContainer.style.gridColumn = "1 / -1"; 
    legendContainer.style.display = "flex";
    legendContainer.style.justifyContent = "flex-end"; 
    legendContainer.style.flexWrap = "wrap";
    legendContainer.style.gap = "6px"; 
    legendContainer.style.marginTop = "12px";
    legendContainer.style.paddingTop = "8px";
    legendContainer.style.borderTop = "1px solid var(--border-color)";

    const levels = [
        { color: '#2A2A2A', label: '0' },
        { color: '#4E342E', label: '< 0.6L' },
        { color: '#BF360C', label: '< 1.5L' },
        { color: '#F57C00', label: '< 3.0L' },
        { color: '#FFC107', label: '< 4.5L' },
        { color: '#D500F9', label: '> 4.5L' }
    ];

    levels.forEach(l => {
        const item = document.createElement('div');
        item.style.display = "flex";
        item.style.alignItems = "center";
        item.style.gap = "4px";
        
        const box = document.createElement('div');
        box.style.width = "10px";
        box.style.height = "10px";
        box.style.backgroundColor = l.color;
        box.style.borderRadius = "1px";
        
        const text = document.createElement('span');
        text.innerText = l.label;
        text.style.fontSize = "9px";
        text.style.color = "var(--text-secondary)";

        item.appendChild(box);
        item.appendChild(text);
        legendContainer.appendChild(item);
    });

    heatmapContainer.appendChild(legendContainer);
}

function renderPieChart(drinks) {
    const container = document.getElementById('preferences-container');
    if (!container) return;
    container.innerHTML = "";
    if (drinks.length === 0) return;

    const counts = {};
    drinks.forEach(d => {
        const name = (d.drinkName || "").toLowerCase();
        let type = "Other";
        
        if (name.includes('fino') || name.includes('mini') || name.includes('caneca') || 
            name.includes('príncipe') || name.includes('beer') || name.includes('cerveja') || 
            name.includes('imperial') || name.includes('33cl') || name.includes('20cl') || 
            name.includes('50cl') || name.includes('1l')) {
            type = "Beer";
        }
        else if (name.includes('whisky') || name.includes('gin') || name.includes('vodka') || 
                 name.includes('rum') || name.includes('tequila') || name.includes('bagaço') || name.includes('bagaco')) {
            type = "Spirits";
        }
        else if (name.includes('wine') || name.includes('vinho') || name.includes('tinto') || name.includes('branco')) {
            type = "Wine";
        }
        else if (name.includes('jerupiga') || name.includes('jerupica') || name.includes('jeropiga') || 
                 name.includes('licor') || name.includes('beirão') || name.includes('beirao') || 
                 name.includes('moscatel') || name.includes('favaios') || name.includes('porto') || 
                 name.includes('macieira')) { 
            type = "Liquor";
        }
        else if (name.includes('shot')) {
            type = "Shots";
        }
        
        counts[type] = (counts[type] || 0) + 1;
    });

    const total = drinks.length;
    const colors = { "Beer": "#FBC531", "Spirits": "#E84118", "Wine": "#9C27B0", "Liquor": "#E91E63", "Shots": "#4CD137", "Other": "#7F8FA6" };
    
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
    container.appendChild(wrapper);
}

function renderMonthlyChart(drinks) {
    const container = document.getElementById('monthly-chart-container');
    if (!container) return;
    container.innerHTML = "";
    
    const monthlyVols = new Array(12).fill(0);
    drinks.forEach(d => {
        const date = getAdjustedDate(parseDate(d.timestamp));
        monthlyVols[date.getMonth()] += (Number(d.volume) || 0);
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