# Changelog

## Version 3.0.0 - Architecture & Clan Foundation
**Date:** 2026-02-05

### 🏗 Architecture
* **Modular Codebase:** Refactored the monolithic `ui.js` into feature-specific modules (`app.js`, `log.js`, `stats.js`, `clan.js`) for better stability and debugging.
* **Database Migration:** Migrated data storage to the `global_drinks` collection to support future shared history features.
* **Performance:** Implemented client-side sorting to resolve database indexing delays and ensure instant feed updates.

### 🛡 Clans (Beta)
* **Backend Logic:** Added database functions for creating clans, joining via code, and fetching member feeds.
* **UI Foundation:** Added the Clan tab and "Join/Create" placeholders.

---

## Version 2.8.0 - Manual Entry Update
**Date:** 2026-02-04

### ✨ Features
* **Custom Drink Modal:** Added a dedicated form to log custom drinks with specific Name, Volume, and ABV.
* **Backdating:** Added a Date/Time picker to allow logging drinks from the past.

---

## Version 2.7.0 - Analysis & Performance Update
**Date:** 2026-02-04

### 📈 Deep Analysis
* **Rankings System:** Added a toggleable "Top 5 Days" card comparing **Intensity** (Pure Alcohol) vs. **Quantity** (Total Volume).
* **Monthly Volume Chart:** Implemented a CSS-only vertical bar chart with a dynamic Y-Axis scale (0%, 20%, 40%, 60%, 80%, 100%).
* **Daily Average:** Added calculation for "Average Pure Alcohol per Active Drinking Day" in the rankings footer.

### ⚡ Performance & UI
* **Pagination:** History feed now limits to 30 items initially with a "Load More" button to improve loading speed.
* **Layout Optimization:** Moved Heatmap to the top of the Stats page for immediate visibility.
* **Responsive Charts:** Doubled the vertical height of bar charts (240px) for better readability on mobile screens.

---

## Version 2.4.0 - Visuals & Logic Overhaul
**Date:** 2026-02-04

### 🎨 Visuals
* **Heatmap 2.0:** Upgraded to a 5-Tier Intensity Scale (Dark Brown → Neon Purple) with a visual Legend to handle extreme outliers.
* **Sidebar Menu:** Added a slide-out "Hamburger" menu for navigation and filters.

### 🧠 Core Logic
* **Time Travel Filters:** Added global Year Filters (2025, 2026, All Time) that instantly update all stats and charts.
* **Night Mode:** Drinks logged between 12:00 AM and 7:00 AM now visually count towards the *previous* calendar day.
* **Pure Alcohol:** Stats now calculate and display Pure Alcohol in Liters based on drink ABV.

---

## Version 2.0.0 - The Stats Update
**Date:** 2026-02-04

### 📊 New Stats Page
* **Consistency Heatmap:** GitHub-style yearly matrix (Month x Day) to track drinking habits.
* **Preferences:** CSS-only Pie Chart showing drink type distribution (Beer, Spirits, Wine, etc.).
* **Summary Card:** At-a-glance view of Total Volume, Pure Alcohol, and Drink Count.

### 🛠 Fixes & Actions
* **Deletion:** Added direct delete button (Trash icon) to history items.
* **Sync Fix:** Resolved "Ghost Data" issues on mobile by enforcing cloud-first data fetching.

---

## Version 1.0.0 - Stable Release (Backup)
**Date:** 2026-02-04

### 🚀 Main Features
* **Social Drink Tracking:** Cloud-based storage using Firebase Firestore.
* **Cross-Platform UI:** Fully responsive layout that works on Mobile (App-like) and Laptop (Centered/Scrollable).
* **Authentication:** Google Sign-In with persistent sessions.

### 📊 Stats & Visualization
* **Total Volume:** Calculates total liters consumed across history.
* **Basic History:** Chronological list of all drinks.

### 🛠 Technical Features
* **Real-time Database:** Listeners for instant updates without refreshing.
* **Optimistic UI:** Instant visual updates for adding/deleting items.
* **Clan System:** Shared leaderboards via Clan Codes.
* **Sticky History Headers:** Date banners stick to the top while scrolling the timeline.
* **Safety Features:** Alert system for sync errors (e.g., missing database indexes).

### 🐛 Bug Fixes
* Fixed "Ghost Data" on mobile by disabling aggressive offline caching.
* Fixed laptop scrolling issues by forcing block display.
* Fixed "Add Lag" by handling pending server timestamps.