// public/js/db.js
import { 
    collection, addDoc, onSnapshot, query, where, deleteDoc, doc, updateDoc, setDoc, getDoc, arrayUnion, limit, writeBatch, getDocs,
    arrayRemove 
} from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import { db } from "./firebase-config.js"; 

// --- DRINK FUNCTIONS ---

// NEW: Added hadFood parameter (defaults to false if not provided)
export async function addDrink(user, name, vol, abv, dateObj = new Date(), hadFood = false) {
    try {
        await addDoc(collection(db, "global_drinks"), {
            uid: user.uid,
            user: user.displayName || "Anonymous",
            drinkName: name,
            volume: Number(vol),
            abv: Number(abv),
            timestamp: dateObj, 
            food: hadFood // <--- SAVING FOOD STATE TO DB
        });
        console.log("Drink added:", name, "| Food:", hadFood);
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
    if (!userId) {
        console.error("subscribeToDrinks called without userId!");
        return;
    }

    console.log(`📡 Subscribing to GLOBAL_DRINKS for: ${userId}`);

    const q = query(
        collection(db, "global_drinks"),
        where("uid", "==", userId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        console.log(`📥 Downloaded ${snapshot.docs.length} drinks.`);
        
        const drinks = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // SORT IN JAVASCRIPT
        drinks.sort((a, b) => {
            const dateA = a.timestamp && a.timestamp.toDate ? a.timestamp.toDate() : new Date(a.timestamp || 0);
            const dateB = b.timestamp && b.timestamp.toDate ? b.timestamp.toDate() : new Date(b.timestamp || 0);
            return dateB - dateA; 
        });
        
        callback(drinks);
    }, (error) => {
        console.error("🔥 Firebase Snapshot Error:", error);
    });
    return unsubscribe;
}

// --- USER PROFILE FUNCTIONS ---

export async function saveUserProfile(userId, data) {
    if(!userId) return;
    try {
        await setDoc(doc(db, "users", userId), data, { merge: true });
        console.log("Profile saved successfully");

        // Sync badge data to the clan doc so teammates can see it in the Player Wiki
        const clanCode = getLocalClan();
        if (clanCode) {
            const clanRef  = doc(db, "clans", clanCode);
            const clanUpdate = {};

            if (data.displayedBadges !== undefined) {
                clanUpdate[`memberBadges.${userId}`] = data.displayedBadges;
            }
            // Sync full unlocked list so wiki can show all earned badges
            if (data.unlockedBadges !== undefined) {
                clanUpdate[`memberUnlockedBadges.${userId}`] = data.unlockedBadges;
            }
            // Sync unlock dates so wiki can show "Unlocked on X"
            if (data.badgeUnlockDates !== undefined) {
                clanUpdate[`memberBadgeUnlockDates.${userId}`] = data.badgeUnlockDates;
            }

            if (Object.keys(clanUpdate).length > 0) {
                await updateDoc(clanRef, clanUpdate);
                console.log("Badge data synced to Clan!");
            }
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
    } catch(e) {
        console.error("Error fetching profile", e);
        return null;
    }
}

// --- CLAN FUNCTIONS ---

export async function createClan(clanName, user) {
    const clanCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const userName = user.displayName ? user.displayName.split(" ")[0] : "Anon";

    const userProfileSnap = await getDoc(doc(db, "users", user.uid));
    let existingBadges = [];
    if (userProfileSnap.exists() && userProfileSnap.data().displayedBadges) {
        existingBadges = userProfileSnap.data().displayedBadges;
    }

    try {
        await setDoc(doc(db, "clans", clanCode), {
            name: clanName,
            createdBy: user.uid,
            members: [user.uid],
            memberNames: { [user.uid]: userName },
            memberBadges: { [user.uid]: existingBadges } 
        });
        return clanCode;
    } catch (e) {
        console.error("Error creating clan:", e);
        throw e;
    }
}

export async function joinClan(clanCode, user) {
    const clanRef = doc(db, "clans", clanCode.toUpperCase());
    const clanSnap = await getDoc(clanRef);

    if (!clanSnap.exists()) {
        throw new Error("Clan code not found!");
    }

    const userName = user.displayName ? user.displayName.split(" ")[0] : "Anon";

    const userProfileSnap = await getDoc(doc(db, "users", user.uid));
    let existingBadges = [];
    if (userProfileSnap.exists() && userProfileSnap.data().displayedBadges) {
        existingBadges = userProfileSnap.data().displayedBadges;
    }

    await updateDoc(clanRef, {
        members: arrayUnion(user.uid),
        [`memberNames.${user.uid}`]: userName,
        [`memberBadges.${user.uid}`]: existingBadges 
    });
    
    return clanSnap.data().name;
}

export async function leaveClan(clanCode, userId) {
    if(!clanCode || !userId) return;
    
    const clanRef = doc(db, "clans", clanCode.toUpperCase());
    
    await updateDoc(clanRef, {
        members: arrayRemove(userId)
    });
}

export function subscribeToClan(clanCode, callback) {
    if (!clanCode) return;
    const unsub = onSnapshot(doc(db, "clans", clanCode), (doc) => {
        if (doc.exists()) {
            callback(doc.data());
        } else {
            callback(null); 
        }
    });
    return unsub;
}

export function subscribeToClanFeed(memberUids, callback) {
    if (!memberUids || memberUids.length === 0) {
        callback([]); 
        return;
    }

    const safeMembers = memberUids.slice(0, 30);

    const q = query(
        collection(db, "global_drinks"),
        where("uid", "in", safeMembers), 
        limit(5000) 
    );

    const unsub = onSnapshot(q, (snapshot) => {
        const drinks = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        callback(drinks);
    });
    return unsub;
}

// --- LOCAL HELPERS ---
export function getLocalClan() {
    return localStorage.getItem('myClanCode');
}

export function setLocalClan(code) {
    if(code) {
        localStorage.setItem('myClanCode', code.toUpperCase());
    } else {
        localStorage.removeItem('myClanCode');
    }
    window.location.reload();
}

// --- GOD MODE: HAPPY HOUR ---
export async function triggerHappyHour(clanCode, starterName, turnOff = false) {
    try {
        const clanRef = doc(db, 'clans', clanCode);
        await updateDoc(clanRef, {
            // If turning off, set timestamp to 0 (past). Otherwise, +1 hour.
            happyHourEnds: turnOff ? 0 : Date.now() + (60 * 60 * 1000), 
            happyHourStarter: starterName
        });
        console.log(turnOff ? "Happy Hour Ended" : "Happy Hour Triggered!");
    } catch (e) {
        console.error("Failed to toggle Happy Hour:", e);
    }
}