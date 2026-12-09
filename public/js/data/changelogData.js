// public/js/data/changelogData.js
export const CHANGELOG_DATA = [
    {
        version: "v4.6.0 (The Enterprise Architecture Update)",
        changes: [
            "<strong>Zero-Read Profiles:</strong> The Clan Player Wiki now loads instantly and efficiently without needing to re-download your entire drink history.",
            "<strong>Scoreboard Optimization:</strong> Re-engineered the Clan Leaderboard and Hall of Fame to read from a single aggregated server document, reducing app load times and database weight by over 99%.",
            "<strong>The Ghost Janitor:</strong> Added an automatic background sync that handles drinks logged from older versions of the app, ensuring flawless 'Midnight Math' for everyone.",
            "<strong>Absolute Truth Sync:</strong> Fixed historical data inconsistencies, catching \"Ghost Drinks\" and permanently locking in true historical volumes and XP."
        ]
    },
    {
        version: "v4.5.0 (The Persona Album Update)",
        changes: [
            "<strong>Persona Album:</strong> You can now collect and view all 8 drinking archetypes! Access the new Persona Album from the side menu to see which ones you've unlocked.",
            "<strong>Weekly Wrap Overhaul:</strong> Fixed the \"Midnight Math\" bug so late-night drinks properly calculate consistency, and patched the 1% ABV scaling bug.",
            "<strong>Player Wiki Sync:</strong> The Clan Player Wiki now accurately includes bonus XP from unlocked badges, fixing level mismatches between the log and the clan page.",
            "<strong>Mythic Animations:</strong> Brought the glowing, pulsing animation for Mythic rarity badges into the Clan Player Wiki."
        ]
    },
    {
        version: "v4.4.0 (The Badges Update)",
        changes: [
            "<strong>The Bar Tab:</strong> Added new badges and formatted the already implemented Trophy Cabinet with a new design.",
        ]
    },
    {
        version: "v4.3.0 (The Bar Tab Update)",
        changes: [
            "<strong>The Bar Tab:</strong> Track exactly how much your weekend cost you.",
            "<strong>Financial Stats:</strong> See your Total Lifetime Spend, Monthly Average, and Average Spend per Drinking Day directly in the Stats tab.",
            "<strong>Smart Extraction:</strong> The app automatically extracts every unique drink you've ever had—just tap \"Edit Prices\" to set the average cost."
        ]
    },
    {
        version: "v4.2.0 (The Trophy Cabinet Update)",
        changes: [
            "<strong>Massive Trophy Expansion:</strong> Added 20+ new End-Game, Mixology, and Calendar-based badges to the Trophy Cabinet.",
            "<strong>Mythic Easter Eggs:</strong> Secret actions (like deleting a drink within 60s) now unlock hidden badges with a custom glowing \"Mythic\" style.",
            "<strong>Custom Shortcuts:</strong> Long-press any Quick Add button to fully customize its Name, Volume, ABV, and Icon!",
            "<strong>Food Integration:</strong> The \"Food\" toggle now saves directly to the database and adds a 🍴 icon to your history timeline.",
            "<strong>Smart Progress Trackers:</strong> Tap any locked badge to see your exact mathematical progress (e.g., 42/100 Shots)."
        ]
    },
    {
        version: "v4.1.0 (The Trophy Cabinet)",
        changes: [
            "<strong>New:</strong> Earn Badges based on your drinking habits. Find your Trophy Cabinet in the side menu!",
            "<strong>New:</strong> Pin up to 3 badges to your header profile."
        ]
    },
    {
        version: "v4.0.0 (Sobriety Analyzer)",
        changes: [
            "<strong>New:</strong> Upgraded BAC Engine to the highly accurate Watson Formula (includes Age, Height, Weight).",
            "<strong>New:</strong> Added customizable Metabolic Burn Rate slider for tailored elimination times.",
            "<strong>Fixed:</strong> Recalibrated the pure alcohol scaling algorithm to correctly parse percentages."
        ]
    },
    {
        version: "v3.2.0 (Alpha Release)",
        changes: [
            "<strong>New:</strong> Added Clan System! Create or join a group to see a live Leaderboard, Recent Activity feed, category competitions.",
            "<strong>Fixed:</strong> Stats now filter correctly for 2026.",
            "<strong>Fixed:</strong> 'Load More' button in history now works properly.",
            "<strong>Fixed:</strong> Added Intensity scale to the Heatmap."
        ]
    },
    {
        version: "v3.0.0 (Architecture)",
        changes: [
            "<strong>System:</strong> Refactored code into modules for better stability.",
            "<strong>Database:</strong> Migrated to 'global_drinks' collection structure."
        ]
    },
    {
        version: "v2.7.0 (Stats Features)",
        changes: [
            "<strong>Rankings:</strong> Added \"Top 5 Days\" toggle (Intensity vs. Quantity).",
            "<strong>Monthly Chart:</strong> Added vertical bar chart with Y-Axis scale.",
            "<strong>Metrics:</strong> Added \"Avg / Active Day\" calculation.",
            "<strong>Performance:</strong> History list is now paginated (Max 30 + \"Load More\").",
            "<strong>Layout:</strong> Optimized Stats page order (Heatmap at top)."
        ]
    },
    {
        version: "v2.4.0 (Visuals & Logic)",
        changes: [
            "<strong>Heatmap:</strong> Upgraded to 5-tier intensity scale (Dark to Neon Purple) with Legend.",
            "<strong>Filters:</strong> Added Sidebar Menu with Year Filters (2025, 2026).",
            "<strong>Night Mode:</strong> Drinks logged before 7:00 AM now count for the previous calendar day."
        ]
    },
    {
        version: "v2.0.0 (Stats Beta)",
        changes: [
            "<strong>Stats Page:</strong> Introduced Consistency Heatmap, Preferences Pie Chart, and Volume Summary.",
            "<strong>Actions:</strong> Enabled direct history deletion (Trash button).",
            "<strong>Sync:</strong> Fixed \"Ghost Data\" synchronization issues on mobile."
        ]
    },
    {
        version: "v1.0.0 (Foundation)",
        changes: [
            "<strong>Core:</strong> Cloud-based drink tracking with Google Auth.",
            "<strong>UI:</strong> Responsive layout with Sticky Date Headers in history.",
            "<strong>System:</strong> Real-time Firestore sync & Offline caching fixes."
        ]
    }
];