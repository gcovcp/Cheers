// public/js/db.js
import {
    collection, addDoc, onSnapshot, query, where, deleteDoc, doc, updateDoc, setDoc, getDoc,
    arrayUnion, limit, writeBatch, getDocs, arrayRemove, orderBy, increment, runTransaction
} from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import { db, auth } from "./firebase-config.js";
import { canSeeFeature } from "./auth.js";
import { getAdjustedDate } from "./ui/shared.js";
import { calculateXP } from "./ui/levels.js";
import { isCocktail, getNormalizedABV, computeLiveBAC, toDateObj } from "./utils/alcohol.js";

// --- DRINK FUNCTIONS ---

export async function addDrink(user, name, vol, abv, dateObj = new Date(), hadFood = false, context = {}) {
    try {
        const numericVol = Number(vol) || 0;
        const numericAbv = Number(abv) || 0;
        const drinkDate = dateObj instanceof Date ? dateObj : new Date(dateObj);

        // Compute XP with current session momentum if context.recentDrinks is provided
        const baseDrink = {
            uid: user.uid,
            user: user.displayName || "Anonymous",
            drinkName: String(name || "Drink").trim(),
            volume: numericVol,
            abv: numericAbv,
            abvFormat: "percent",
            timestamp: drinkDate,
            food: Boolean(hadFood),
            isAggregated: true
        };

        let awardedXP = calculateXP([baseDrink]).drinkXP;
        if (Array.isArray(context.allDrinks) && context.allDrinks.length > 0) {
            const beforeXP = calculateXP(context.allDrinks).drinkXP;
            const afterXP = calculateXP([...context.allDrinks, baseDrink]).drinkXP;
            awardedXP = Math.max(0, afterXP - beforeXP);
        }

        const clanCode = getLocalClan();
        let bossDamageDealt = 0;
        let bossRaidId = null;
        const earnedRaidBadges = new Set();

        if (clanCode) {
            const adjustedDate = getAdjustedDate(drinkDate);
            const year = adjustedDate.getFullYear();
            const month = adjustedDate.getMonth();
            const clanRef = doc(db, "clans", clanCode);

            // Compute user's live BAC before adding if profile available (for Glass Cannon raid badge)
            let liveBacAfter = 0;
            if (context.userProfile) {
                const live = computeLiveBAC([...(context.allDrinks || []), baseDrink], context.userProfile, drinkDate.getTime());
                liveBacAfter = live.currentBAC;
            }

            await runTransaction(db, async (tx) => {
                const clanSnap = await tx.get(clanRef);
                if (!clanSnap.exists()) return;
                const clanData = clanSnap.data();

                const updates = {
                    [`stats.${year}.total.${user.uid}`]: increment(numericVol),
                    [`stats.${year}.${month}.${user.uid}`]: increment(numericVol),
                    [`stats.allTime.${user.uid}`]: increment(numericVol),
                    [`stats.allTimeXP.${user.uid}`]: increment(awardedXP)
                };

                // --- BOSS RAID TRANSACTION LOGIC ---
                const boss = clanData.activeBoss;
                const nowMs = Date.now();

                if (boss && boss.status === "active") {
                    // Check if raid timer has already expired
                    if (boss.endsAt && boss.endsAt <= nowMs) {
                        updates["activeBoss.status"] = "expired";
                        earnedRaidBadges.add("dungeon_break");
                    } else if (boss.currentHp > 0) {
                        let damage = awardedXP || calculateXP([baseDrink]).drinkXP;
                        const bossId = boss.id;
                        const dName = baseDrink.drinkName.toLowerCase();
                        const dHour = drinkDate.getHours();
                        let hitWeakness = false;

                        switch (bossId) {
                            case "kraken":
                                if (numericVol >= 500) { damage *= 2; hitWeakness = true; }
                                break;
                            case "elementalist":
                                if (getNormalizedABV(numericAbv, baseDrink) >= 20) { damage *= 2; hitWeakness = true; }
                                break;
                            case "wraith":
                                if (dHour >= 6 && dHour < 20) { damage *= 2; hitWeakness = true; }
                                break;
                            case "glutton":
                                if (hadFood) { damage *= 3; hitWeakness = true; }
                                else { earnedRaidBadges.add("indigestion"); }
                                break;
                            case "chimera":
                                if (isCocktail(dName)) { damage *= 2; hitWeakness = true; }
                                break;
                            case "hivemind":
                                if (clanData.happyHourEnds && clanData.happyHourEnds > nowMs) {
                                    damage *= 3;
                                    hitWeakness = true;
                                }
                                break;
                        }

                        damage = Math.max(0, Math.round(damage));
                        bossDamageDealt = damage;
                        bossRaidId = boss.raidId || boss.id;

                        if (hitWeakness && damage > 0) earnedRaidBadges.add("critical_strike");

                        const prevBoard = boss.damageLeaderboard || {};
                        const prevTotalDmg = Object.values(prevBoard).reduce((s, v) => s + (Number(v) || 0), 0);
                        if (prevTotalDmg === 0 && !boss.firstBloodUid && damage > 0) {
                            updates["activeBoss.firstBloodUid"] = user.uid;
                            earnedRaidBadges.add("raid_first_blood");
                        }

                        const prevUserDmg = Number(prevBoard[user.uid]) || 0;
                        const newUserDmg = prevUserDmg + damage;
                        if (liveBacAfter >= 1.5 && newUserDmg >= 2500) {
                            earnedRaidBadges.add("glass_cannon");
                        }

                        const remainingHpBefore = Number(boss.currentHp) || 0;
                        const newHp = Math.max(0, remainingHpBefore - damage);

                        updates["activeBoss.currentHp"] = newHp;
                        updates[`activeBoss.damageLeaderboard.${user.uid}`] = newUserDmg;

                        if (newHp <= 0) {
                            updates["activeBoss.status"] = "defeated";
                            updates["activeBoss.defeatedAt"] = nowMs;
                            updates["activeBoss.killedBy"] = user.uid;
                            updates[`bossKills.${bossId}`] = increment(1);

                            // Killing blow & raid completion badges
                            earnedRaidBadges.add("the_executioner");
                            if (boss.endsAt && (boss.endsAt - nowMs) <= 60 * 60 * 1000 && (boss.endsAt - nowMs) > 0) {
                                earnedRaidBadges.add("the_last_stand");
                            }
                            if (Number(boss.difficulty) >= 1.5) {
                                earnedRaidBadges.add("david_v_goliath");
                            }
                            if (boss.startedAt && (nowMs - boss.startedAt) <= 12 * 60 * 60 * 1000) {
                                earnedRaidBadges.add("blitzkrieg");
                            }
                            if (bossId === "kraken" && dName.includes("caneca")) {
                                earnedRaidBadges.add("release_the_kraken");
                            }
                            if (remainingHpBefore > 0 && damage >= remainingHpBefore * 3) {
                                earnedRaidBadges.add("overkill");
                            }

                            const updatedBoard = { ...prevBoard, [user.uid]: newUserDmg };
                            const sortedLeaders = Object.entries(updatedBoard).sort((a, b) => b[1] - a[1]);
                            if (sortedLeaders.length > 0 && sortedLeaders[0][0] === user.uid) {
                                earnedRaidBadges.add("the_mvp");
                            }
                            if (boss.maxHp > 0 && newUserDmg >= boss.maxHp * 0.75) {
                                earnedRaidBadges.add("arise");
                            }

                            const updatedKills = { ...(clanData.bossKills || {}), [bossId]: ((clanData.bossKills?.[bossId]) || 0) + 1 };
                            const allSix = ["kraken", "elementalist", "wraith", "glutton", "chimera", "hivemind"];
                            if (allSix.every(id => (updatedKills[id] || 0) > 0)) {
                                earnedRaidBadges.add("monster_slayer");
                            }
                        }
                    }
                }

                tx.update(clanRef, updates);
            });
        }

        const docPayload = {
            ...baseDrink,
            xpAwarded: awardedXP,
            ...(bossRaidId ? { bossRaidId, bossDamageDealt } : {})
        };

        await addDoc(collection(db, "global_drinks"), docPayload);

        if (earnedRaidBadges.size > 0 && typeof context.onRaidBadges === "function") {
            context.onRaidBadges(Array.from(earnedRaidBadges));
        }

        console.log("Drink added:", baseDrink.drinkName, "| Food:", hadFood, "| XP:", awardedXP);
    } catch (e) {
        console.error("Error adding drink: ", e);
        alert("Could not save drink. Check internet?");
    }
}

export async function deleteDrink(id) {
    try {
        const drinkRef = doc(db, "global_drinks", id);
        const drinkSnap = await getDoc(drinkRef);
        const drinkData = drinkSnap.exists() ? drinkSnap.data() : null;

        await deleteDoc(drinkRef);

        // Revert clan aggregated stats & active boss damage if applicable
        const clanCode = getLocalClan();
        if (drinkData && clanCode && drinkData.uid) {
            const clanRef = doc(db, "clans", clanCode);
            const drinkDate = toDateObj(drinkData.timestamp);
            const adjustedDate = getAdjustedDate(drinkDate);
            const year = adjustedDate.getFullYear();
            const month = adjustedDate.getMonth();
            const vol = Number(drinkData.volume) || 0;
            const xpToRevert = Number.isFinite(Number(drinkData.xpAwarded))
                ? Number(drinkData.xpAwarded)
                : calculateXP([drinkData]).drinkXP;
            const uid = drinkData.uid;

            await runTransaction(db, async (tx) => {
                const clanSnap = await tx.get(clanRef);
                if (!clanSnap.exists()) return;
                const clanData = clanSnap.data();

                const curYearTotal = Number(clanData.stats?.[year]?.total?.[uid]) || 0;
                const curMonthTotal = Number(clanData.stats?.[year]?.[month]?.[uid]) || 0;
                const curAllTime = Number(clanData.stats?.allTime?.[uid]) || 0;
                const curAllTimeXP = Number(clanData.stats?.allTimeXP?.[uid]) || 0;

                const updates = {
                    [`stats.${year}.total.${uid}`]: Math.max(0, curYearTotal - vol),
                    [`stats.${year}.${month}.${uid}`]: Math.max(0, curMonthTotal - vol),
                    [`stats.allTime.${uid}`]: Math.max(0, curAllTime - vol),
                    [`stats.allTimeXP.${uid}`]: Math.max(0, curAllTimeXP - xpToRevert)
                };

                // Refund boss damage if the drink belonged to the currently active raid
                const boss = clanData.activeBoss;
                const dmg = Number(drinkData.bossDamageDealt) || 0;
                if (
                    dmg > 0 &&
                    boss &&
                    boss.status === "active" &&
                    (!drinkData.bossRaidId || drinkData.bossRaidId === (boss.raidId || boss.id))
                ) {
                    const curHp = Number(boss.currentHp) || 0;
                    const maxHp = Number(boss.maxHp) || curHp;
                    const curUserDmg = Number(boss.damageLeaderboard?.[uid]) || 0;
                    updates["activeBoss.currentHp"] = Math.min(maxHp, curHp + dmg);
                    updates[`activeBoss.damageLeaderboard.${uid}`] = Math.max(0, curUserDmg - dmg);
                }

                tx.update(clanRef, updates);
            });
        }

        console.log("Drink deleted & clan stats reverted:", id);
    } catch (e) {
        console.error("Error deleting drink: ", e);
    }
}

export function subscribeToDrinks(userId, callback) {
    if (!userId) return () => {};
    const q = query(collection(db, "global_drinks"), where("uid", "==", userId));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const drinks = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
        drinks.sort((a, b) => {
            const dateA = toDateObj(a.timestamp);
            const dateB = toDateObj(b.timestamp);
            return dateB - dateA;
        });
        callback(drinks);
    }, (error) => console.error("🔥 Firebase Snapshot Error:", error));
    return unsubscribe;
}

export async function saveUserProfile(userId, data) {
    if (!userId) return;
    try {
        await setDoc(doc(db, "users", userId), data, { merge: true });
        const clanCode = getLocalClan();
        if (clanCode) {
            const clanRef = doc(db, "clans", clanCode);
            const clanUpdate = {};
            if (data.displayedBadges !== undefined) clanUpdate[`memberBadges.${userId}`] = data.displayedBadges;
            if (data.unlockedBadges !== undefined) clanUpdate[`memberUnlockedBadges.${userId}`] = data.unlockedBadges;
            if (data.badgeUnlockDates !== undefined) clanUpdate[`memberBadgeUnlockDates.${userId}`] = data.badgeUnlockDates;
            if (Object.keys(clanUpdate).length > 0) await updateDoc(clanRef, clanUpdate);
        }
    } catch (e) {
        console.error("Error saving profile", e);
        throw e;
    }
}

export async function getUserProfile(userId) {
    if (!userId) return null;
    try {
        const snap = await getDoc(doc(db, "users", userId));
        if (snap.exists()) return snap.data();
        return null;
    } catch (e) { return null; }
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
        members: arrayUnion(user.uid),
        [`memberNames.${user.uid}`]: userName,
        [`memberBadges.${user.uid}`]: existingBadges
    });
    return clanSnap.data().name;
}

export async function leaveClan(clanCode, userId) {
    if (!clanCode || !userId) return;
    await updateDoc(doc(db, "clans", clanCode.toUpperCase()), { members: arrayRemove(userId) });
}

export function subscribeToClan(clanCode, callback, onError = null) {
    if (!clanCode) return () => {};
    return onSnapshot(
        doc(db, "clans", clanCode),
        (docSnap) => {
            if (docSnap.exists()) callback(docSnap.data());
            else callback(null);
        },
        (error) => {
            if (typeof onError === "function") onError(error);
            else console.warn("Clan snapshot error:", error);
        }
    );
}

export function subscribeToClanFeed(memberUids, callback, onError = null) {
    if (!memberUids || memberUids.length === 0) {
        callback([]);
        return () => {};
    }

    const safeMembers = memberUids.slice(0, 30);
    const q = query(
        collection(db, "global_drinks"),
        where("uid", "in", safeMembers),
        orderBy("timestamp", "desc"),
        limit(150)
    );

    const unsub = onSnapshot(
        q,
        (snapshot) => {
            const drinks = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
            callback(drinks);
        },
        (error) => {
            if (typeof onError === "function") onError(error);
            else console.warn("ClanFeed snapshot error:", error);
        }
    );
    return unsub;
}

export function getLocalClan() { return localStorage.getItem("myClanCode"); }
export function setLocalClan(code) {
    if (code) localStorage.setItem("myClanCode", code.toUpperCase());
    else localStorage.removeItem("myClanCode");
    window.location.reload();
}

export async function triggerHappyHour(clanCode, starterName, turnOff = false) {
    await updateDoc(doc(db, "clans", clanCode), {
        happyHourEnds: turnOff ? 0 : Date.now() + (60 * 60 * 1000),
        happyHourStarter: starterName
    });
}

// --- ABSOLUTE TRUTH MIGRATION (SCOPED TO CLAN MEMBERS) ---
export async function runTruthSync() {
    if (!canSeeFeature(auth.currentUser, "truthSync")) {
        alert("Unauthorized: Admin only.");
        return;
    }

    const clanCode = getLocalClan();
    if (!clanCode) return;

    console.log("Wiping inflated stats and calculating absolute truth for clan members...");

    const clanRef = doc(db, "clans", clanCode);
    const clanSnap = await getDoc(clanRef);
    if (!clanSnap.exists()) return;
    const clanData = clanSnap.data();
    const members = Array.isArray(clanData.members) ? clanData.members : [];
    if (members.length === 0) return;

    const updates = {};

    // 1. BADGE SANITIZATION SWEEP
    for (const uid of members) {
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const uData = userSnap.data();
            const rawUnlocked = uData.unlockedBadges || [];
            const cleanUnlocked = [...new Set(rawUnlocked)];
            const rawDisplayed = uData.displayedBadges || [];
            const cleanDisplayed = [...new Set(rawDisplayed)];

            if (rawUnlocked.length !== cleanUnlocked.length || rawDisplayed.length !== cleanDisplayed.length) {
                await updateDoc(userRef, {
                    unlockedBadges: cleanUnlocked,
                    displayedBadges: cleanDisplayed
                });
            }

            updates[`memberUnlockedBadges.${uid}`] = cleanUnlocked;
            updates[`memberBadges.${uid}`] = cleanDisplayed;
        }
    }

    // 2. DRINK SYNC (only fetch drinks belonging to this clan's members)
    const userDrinks = {};
    const allMemberDocs = [];
    for (let i = 0; i < members.length; i += 30) {
        const memberChunk = members.slice(i, i + 30);
        const q = query(collection(db, "global_drinks"), where("uid", "in", memberChunk));
        const snap = await getDocs(q);
        snap.forEach(docSnap => allMemberDocs.push(docSnap));
    }

    // Rebuild stats cleanly from scratch so deleted/zeroed months do not leave stale values
    const rebuiltStats = { allTime: {}, allTimeXP: {} };

    allMemberDocs.forEach(docSnap => {
        const d = docSnap.data();
        if (!d.uid || !d.volume) return;

        if (!userDrinks[d.uid]) userDrinks[d.uid] = [];
        userDrinks[d.uid].push(d);

        const dateReal = toDateObj(d.timestamp);
        const adjustedDate = getAdjustedDate(dateReal);
        const year = String(adjustedDate.getFullYear());
        const month = String(adjustedDate.getMonth());
        const vol = Number(d.volume) || 0;

        if (!rebuiltStats[year]) rebuiltStats[year] = { total: {} };
        if (!rebuiltStats[year][month]) rebuiltStats[year][month] = {};

        rebuiltStats[year].total[d.uid] = (rebuiltStats[year].total[d.uid] || 0) + vol;
        rebuiltStats[year][month][d.uid] = (rebuiltStats[year][month][d.uid] || 0) + vol;
        rebuiltStats.allTime[d.uid] = (rebuiltStats.allTime[d.uid] || 0) + vol;
    });

    for (const [uid, drinksArray] of Object.entries(userDrinks)) {
        rebuiltStats.allTimeXP[uid] = calculateXP(drinksArray).drinkXP;
    }

    updates.stats = rebuiltStats;
    await updateDoc(clanRef, updates);

    // Mark only unaggregated docs
    const unaggregated = allMemberDocs.filter(d => !d.data().isAggregated);
    for (let i = 0; i < unaggregated.length; i += 400) {
        const miniBatch = writeBatch(db);
        unaggregated.slice(i, i + 400).forEach(d => miniBatch.update(d.ref, { isAggregated: true }));
        await miniBatch.commit();
    }

    console.log("✅ INFLATION FIXED. Scoreboard and Badges are synced.");
    alert("Absolute Truth Restored! Clan badges and drinks are fully synced.");
}
window._runTruthSync = runTruthSync;

// --- BOSS RAID SUMMONING ---
export async function spawnBoss(clanCode, bossData, multiplier) {
    if (!clanCode) return;
    const maxHp = Math.round(bossData.hp * multiplier);
    const nowMs = Date.now();

    await updateDoc(doc(db, "clans", clanCode), {
        activeBoss: {
            raidId: `${bossData.id}_${nowMs}`,
            status: "active",
            id: bossData.id,
            name: bossData.name,
            icon: bossData.icon,
            description: bossData.desc,
            difficulty: multiplier,
            maxHp: maxHp,
            currentHp: maxHp,
            startedAt: nowMs,
            endsAt: nowMs + (48 * 60 * 60 * 1000),
            firstBloodUid: null,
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

export async function markBossExpired(clanCode) {
    if (!clanCode) return;
    await updateDoc(doc(db, "clans", clanCode), {
        "activeBoss.status": "expired"
    });
}

export async function adminGrantBadge(userId, badgeId) {
    if (!canSeeFeature(auth.currentUser, "admin")) {
        alert("Unauthorized: Admin only.");
        return;
    }
    const userProfile = await getUserProfile(userId);
    if (!userProfile) return;
    const unlocked = [...new Set(userProfile.unlockedBadges || [])];
    if (!unlocked.includes(badgeId)) {
        unlocked.push(badgeId);
        const manualBadges = [...new Set([...(userProfile.manualBadges || []), badgeId])];
        const unlockDates = { ...(userProfile.badgeUnlockDates || {}), [badgeId]: new Date().toISOString() };
        await saveUserProfile(userId, { unlockedBadges: unlocked, manualBadges, badgeUnlockDates: unlockDates });
        alert("Badge granted manually.");
    }
}
window.adminGrantBadge = adminGrantBadge;
