// public/js/db.js
import { 
    collection, addDoc, onSnapshot, query, where, deleteDoc, doc, updateDoc, setDoc, getDoc, arrayUnion, limit, writeBatch, getDocs,
    arrayRemove, orderBy, increment 
} from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import { db } from "./firebase-config.js"; 
import { getAdjustedDate } from './ui/shared.js';
import { calculateXP } from './ui/levels.js';

// --- DRINK FUNCTIONS ---

export async function addDrink(user, name, vol, abv, dateObj = new Date(), hadFood = false) {
    try {
        const newDrink = {
            uid: user.uid,
            user: user.displayName || "Anonymous",
            drinkName: name,
            volume: Number(vol),
            abv: Number(abv),
            timestamp: dateObj, 
            food: hadFood,
            isAggregated: true 
        };

        await addDoc(collection(db, "global_drinks"), newDrink);

        const clanCode = getLocalClan();
        if (clanCode) {
            const adjustedDate = getAdjustedDate(dateObj);
            const year = adjustedDate.getFullYear();
            const month = adjustedDate.getMonth();

            const clanRef = doc(db, "clans", clanCode);
            const singleDrinkXP = calculateXP([newDrink]).drinkXP; 

            // 1. Fetch the current clan state
            const clanSnap = await getDoc(clanRef);
            const clanData = clanSnap.exists() ? clanSnap.data() : null;

            // 2. Prepare the standard aggregated scoreboard updates
            const updates = {
                [`stats.${year}.total.${user.uid}`]: increment(Number(vol)),
                [`stats.${year}.${month}.${user.uid}`]: increment(Number(vol)),
                [`stats.allTime.${user.uid}`]: increment(Number(vol)),
                [`stats.allTimeXP.${user.uid}`]: increment(singleDrinkXP) 
            };

            // 3. --- BOSS DAMAGE INJECTION WITH WEAKNESS MULTIPLIERS ---
            if (clanData && clanData.activeBoss && clanData.activeBoss.status === "active") {
                let damage = singleDrinkXP; 
                const bossId = clanData.activeBoss.id;
                const dName = name.toLowerCase();
                const dHour = dateObj.getHours();

                // Evaluate Weaknesses
                switch(bossId) {
                    case 'kraken':
                        if (Number(vol) >= 500) damage *= 2; 
                        break;
                    case 'elementalist':
                        if (Number(abv) >= 20) damage *= 2; 
                        break;
                    case 'wraith':
                        if (dHour >= 6 && dHour < 20) damage *= 2; 
                        break;
                    case 'glutton':
                        if (hadFood) damage *= 3; 
                        break;
                    case 'chimera':
                        const cocktails = ['cocktail', 'caipirinha', 'mojito', 'margarita', 'martini', 'daiquiri', 'piña', 'pina', 'caipi', 'cuba libre'];
                        if (cocktails.some(k => dName.includes(k))) damage *= 2;
                        break;
                    case 'hivemind':
                        if (clanData.happyHourEnds && clanData.happyHourEnds > Date.now()) damage *= 3; 
                        break;
                }

                damage = Math.round(damage);

                updates[`activeBoss.currentHp`] = increment(-damage);
                updates[`activeBoss.damageLeaderboard.${user.uid}`] = increment(damage);

                // --- NEW TROPHY CABINET LOGIC ---
                if (clanData.activeBoss.currentHp - damage <= 0) {
                    updates[`activeBoss.status`] = "defeated";
                    // Increment the persistent kill counter for this specific boss!
                    updates[`bossKills.${bossId}`] = increment(1); 
                }
            }

            // 4. Commit everything
            await updateDoc(clanRef, updates);
        }
        console.log("Drink added:", name, "| Food:", hadFood, "| Stats updated!");
    } catch (e) {
        console.error("Error adding drink: ", e);
        alert("Could not save drink. Check internet?");
    }
}

export async function deleteDrink(id) {
    try {
        await deleteDoc(doc(db, "global_drinks", id));
        console.log("Drink deleted:", id);
    } catch (e) {
        console.error("Error deleting drink: ", e);
    }
}

export function subscribeToDrinks(userId, callback) {
    if (!userId) return;
    const q = query(collection(db, "global_drinks"), where("uid", "==", userId));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const drinks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        drinks.sort((a, b) => {
            const dateA = a.timestamp && a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp || 0);
            const dateB = b.timestamp && b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp || 0);
            return dateB - dateA; 
        });
        callback(drinks);
    }, (error) => console.error("🔥 Firebase Snapshot Error:", error));
    return unsubscribe;
}

export async function saveUserProfile(userId, data) {
    if(!userId) return;
    try {
        await setDoc(doc(db, "users", userId), data, { merge: true });
        const clanCode = getLocalClan();
        if (clanCode) {
            const clanRef  = doc(db, "clans", clanCode);
            const clanUpdate = {};
            if (data.displayedBadges !== undefined) clanUpdate[`memberBadges.${userId}`] = data.displayedBadges;
            if (data.unlockedBadges !== undefined) clanUpdate[`memberUnlockedBadges.${userId}`] = data.unlockedBadges;
            if (data.badgeUnlockDates !== undefined) clanUpdate[`memberBadgeUnlockDates.${userId}`] = data.badgeUnlockDates;
            if (Object.keys(clanUpdate).length > 0) await updateDoc(clanRef, clanUpdate);
        }
    } catch(e) {
        console.error("Error saving profile", e);
        throw e;
    }
}

export async function getUserProfile(userId) {
    if(!userId) return null;
    try {
        const snap = await getDoc(doc(db, "users", userId));
        if(snap.exists()) return snap.data();
        return null;
    } catch(e) { return null; }
}

export async function createClan(clanName, user) {
    const clanCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const userName = user.displayName ? user.displayName.split(" ")[0] : "Anon";
    const userProfileSnap = await getDoc(doc(db, "users", user.uid));
    let existingBadges = [];
    if (userProfileSnap.exists() && userProfileSnap.data().displayedBadges) existingBadges = userProfileSnap.data().displayedBadges;

    await setDoc(doc(db, "clans", clanCode), {
        name: clanName, createdBy: user.uid, members: [user.uid],
        memberNames: { [user.uid]: userName }, memberBadges: { [user.uid]: existingBadges } 
    });
    return clanCode;
}

export async function joinClan(clanCode, user) {
    const clanRef = doc(db, "clans", clanCode.toUpperCase());
    const clanSnap = await getDoc(clanRef);
    if (!clanSnap.exists()) throw new Error("Clan code not found!");

    const userName = user.displayName ? user.displayName.split(" ")[0] : "Anon";
    const userProfileSnap = await getDoc(doc(db, "users", user.uid));
    let existingBadges = [];
    if (userProfileSnap.exists() && userProfileSnap.data().displayedBadges) existingBadges = userProfileSnap.data().displayedBadges;

    await updateDoc(clanRef, {
        members: arrayUnion(user.uid), [`memberNames.${user.uid}`]: userName, [`memberBadges.${user.uid}`]: existingBadges 
    });
    return clanSnap.data().name;
}

export async function leaveClan(clanCode, userId) {
    if(!clanCode || !userId) return;
    await updateDoc(doc(db, "clans", clanCode.toUpperCase()), { members: arrayRemove(userId) });
}

export function subscribeToClan(clanCode, callback) {
    if (!clanCode) return;
    return onSnapshot(doc(db, "clans", clanCode), (doc) => {
        if (doc.exists()) callback(doc.data()); else callback(null); 
    });
}

export function subscribeToClanFeed(memberUids, callback) {
    if (!memberUids || memberUids.length === 0) return callback([]);

    const safeMembers = memberUids.slice(0, 30);
    const q = query(
        collection(db, "global_drinks"),
        where("uid", "in", safeMembers), 
        orderBy("timestamp", "desc"),
        limit(50) 
    );

    const unsub = onSnapshot(q, (snapshot) => {
        const drinks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(drinks);
    });
    return unsub;
}

export function getLocalClan() { return localStorage.getItem('myClanCode'); }
export function setLocalClan(code) {
    if(code) localStorage.setItem('myClanCode', code.toUpperCase()); else localStorage.removeItem('myClanCode');
    window.location.reload();
}
export async function triggerHappyHour(clanCode, starterName, turnOff = false) {
    await updateDoc(doc(db, 'clans', clanCode), {
        happyHourEnds: turnOff ? 0 : Date.now() + (60 * 60 * 1000), happyHourStarter: starterName
    });
}

// --- ABSOLUTE TRUTH MIGRATION ---
export async function runTruthSync() {
    const clanCode = getLocalClan();
    if (!clanCode) return;

    console.log("Wiping inflated stats and calculating absolute truth...");
    
    // 1. Fetch Clan Data
    const clanRef = doc(db, "clans", clanCode);
    const clanSnap = await getDoc(clanRef);
    if (!clanSnap.exists()) return;
    const clanData = clanSnap.data();

    let updates = {};

    // 2. GLOBAL BADGE SANITIZATION SWEEP
    console.log("Sanitizing bloated badges for all clan members...");
    for (const uid of clanData.members) {
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const uData = userSnap.data();
            const rawUnlocked = uData.unlockedBadges || [];
            const cleanUnlocked = [...new Set(rawUnlocked)];
            
            const rawDisplayed = uData.displayedBadges || [];
            const cleanDisplayed = [...new Set(rawDisplayed)];
            
            if (rawUnlocked.length !== cleanUnlocked.length || rawDisplayed.length !== cleanDisplayed.length) {
                console.log(`Cleaned duplicates for UID: ${uid}. Removed ${rawUnlocked.length - cleanUnlocked.length} badges.`);
                await updateDoc(userRef, { 
                    unlockedBadges: cleanUnlocked,
                    displayedBadges: cleanDisplayed
                });
            }
            
            updates[`memberUnlockedBadges.${uid}`] = cleanUnlocked;
            updates[`memberBadges.${uid}`] = cleanDisplayed;
        }
    }

    // 3. DRINK SYNC
    const snap = await getDocs(collection(db, "global_drinks"));
    let userDrinks = {};
    let chunks = [];
    for (let i = 0; i < snap.docs.length; i += 400) chunks.push(snap.docs.slice(i, i + 400));

    snap.forEach(docSnap => {
        const d = docSnap.data();
        if (!d.uid || !d.volume) return;

        if (!userDrinks[d.uid]) userDrinks[d.uid] = [];
        userDrinks[d.uid].push(d);

        const dateReal = d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp);
        const adjustedDate = getAdjustedDate(dateReal);
        const year = adjustedDate.getFullYear();
        const month = adjustedDate.getMonth();
        const vol = Number(d.volume);

        if (!updates[`stats.${year}.total.${d.uid}`]) updates[`stats.${year}.total.${d.uid}`] = 0;
        if (!updates[`stats.${year}.${month}.${d.uid}`]) updates[`stats.${year}.${month}.${d.uid}`] = 0;
        if (!updates[`stats.allTime.${d.uid}`]) updates[`stats.allTime.${d.uid}`] = 0;

        updates[`stats.${year}.total.${d.uid}`] += vol;
        updates[`stats.${year}.${month}.${d.uid}`] += vol;
        updates[`stats.allTime.${d.uid}`] += vol;
    });

    for (const [uid, drinksArray] of Object.entries(userDrinks)) {
        updates[`stats.allTimeXP.${uid}`] = calculateXP(drinksArray).drinkXP;
    }

    await updateDoc(doc(db, "clans", clanCode), updates);

    for (const chunk of chunks) {
        let miniBatch = writeBatch(db);
        chunk.forEach(d => miniBatch.update(d.ref, { isAggregated: true }));
        await miniBatch.commit();
    }

    console.log("✅ INFLATION FIXED. Scoreboard and Badges are perfect.");
    alert("Absolute Truth Restored! Clan badges and drinks are fully synced.");
}
window._runTruthSync = runTruthSync;

// --- BOSS RAID SUMMONING ---
export async function spawnBoss(clanCode, bossData, multiplier) {
    if (!clanCode) return;
    const maxHp = bossData.hp * multiplier;
    
    await updateDoc(doc(db, "clans", clanCode), {
        activeBoss: {
            status: "active",
            id: bossData.id,
            name: bossData.name,
            icon: bossData.icon,
            description: bossData.desc,
            maxHp: maxHp,
            currentHp: maxHp,
            endsAt: Date.now() + (48 * 60 * 60 * 1000), 
            damageLeaderboard: {}
        }
    });
}

export async function cancelBossRaid(clanCode) {
    if (!clanCode) return;
    await updateDoc(doc(db, "clans", clanCode), {
        "activeBoss.status": "cancelled",
        "activeBoss.endsAt": 0
    });
}

export async function adminGrantBadge(userId, badgeId) {
    const userProfile = await getUserProfile(userId);
    const unlocked = userProfile.unlockedBadges || [];
    if (!unlocked.includes(badgeId)) {
        unlocked.push(badgeId);
        await saveUserProfile(userId, { unlockedBadges: unlocked });
        alert("Badge granted manually.");
    }
}
window.adminGrantBadge = adminGrantBadge;