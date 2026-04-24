// public/js/charts.js

let typeChartInstance = null;

/**
 * Entry point to render all stats
 * @param {Array} drinks - Full list of drinks
 */
export function renderStats(drinks) {
    if (!drinks || drinks.length === 0) return;

    renderDonutChart(drinks);
    renderHeatmap(drinks);
}

// --- 1. DONUT CHART (Types) ---
function renderDonutChart(drinks) {
    const ctx = document.getElementById('typeChart');
    if (!ctx) return;

    // A. Aggregate Data (Sum volume by Drink Name)
    const totals = {};
    drinks.forEach(d => {
        const name = d.drinkName || "Other";
        // Simple normalization (e.g., "Fino" and "Caneca" are both Beer)
        // You can expand this logic later. For now, we group by exact name.
        if (!totals[name]) totals[name] = 0;
        totals[name] += (d.volume || 0);
    });

    const labels = Object.keys(totals);
    const dataPoints = Object.values(totals);

    // B. Colors (Matching your CSS variables)
    const colorMap = {
        'Fino': '#FBC531',    // Beer Gold
        'Mini': '#FBC531',
        'Caneca': '#E1B12C',  // Darker Gold
        'Príncipe': '#E1B12C',
        'Whisky': '#D35400',  // Burnt Orange
        'Wine': '#8E44AD',    // Purple
        'Other': '#7F8FA6'    // Gray
    };
    const bgColors = labels.map(label => colorMap[label] || '#7F8FA6');

    // C. Render Chart.js
    if (typeChartInstance) typeChartInstance.destroy(); // Cleanup old chart

    typeChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataPoints,
                backgroundColor: bgColors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#B0B0B0', font: { family: 'Roboto' } }
                }
            }
        }
    });
}

// --- 2. HEATMAP (Calendar) ---
function renderHeatmap(drinks) {
    const grid = document.getElementById('heatmapGrid');
    if (!grid) return;
    grid.innerHTML = ""; // Clear existing

    // A. Prepare Data: Map "YYYY-MM-DD" -> Total Pure Alcohol (ml)
    const intensityMap = {};
    drinks.forEach(d => {
        if (!d.timestamp) return;
        const date = d.timestamp.toDate();
        const dateKey = date.toISOString().split('T')[0]; // "2024-02-02"
        
        // Android Logic: Intensity based on PURE ALCOHOL (Vol * ABV)
        const pureAlc = (d.volume || 0) * (d.abv || 0);
        
        if (!intensityMap[dateKey]) intensityMap[dateKey] = 0;
        intensityMap[dateKey] += pureAlc;
    });

    // B. Generate Calendar Grid (Last 12 Months approx)
    // We create a 53-week grid.
    const today = new Date();
    // Start 365 days ago
    const startDate = new Date();
    startDate.setDate(today.getDate() - 365);

    // Align start to previous Sunday for grid alignment
    startDate.setDate(startDate.getDate() - startDate.getDay());

    const endDate = new Date();
    
    let currentDate = new Date(startDate);
    
    // Create fragments to minimize DOM updates
    while (currentDate <= endDate) {
        const dateKey = currentDate.toISOString().split('T')[0];
        const val = intensityMap[dateKey] || 0;

        // Determine Intensity Class (Matches Android "Leg1, Leg2...")
        // Thresholds: 0, 15ml (1 beer), 40ml (2-3 beers), 80ml (Heavy)
        let intensityClass = 'level-0';
        if (val > 0) intensityClass = 'level-1';
        if (val > 20) intensityClass = 'level-2';
        if (val > 50) intensityClass = 'level-3';
        if (val > 100) intensityClass = 'level-4';

        const cell = document.createElement('div');
        cell.className = `heatmap-cell ${intensityClass}`;
        cell.title = `${dateKey}: ${val.toFixed(1)}ml Pure`; // Tooltip
        
        grid.appendChild(cell);

        // Next day
        currentDate.setDate(currentDate.getDate() + 1);
    }
}