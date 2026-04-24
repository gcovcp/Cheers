// public/js/auth.js
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-auth.js";
// IMPORT THE READY-MADE AUTH OBJECT
import { auth } from "./firebase-config.js"; 

// Export it again so other files (like app.js) can use it easily
export { auth };

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export function login() {
    signInWithPopup(auth, provider)
        .then((result) => {
            console.log("Logged in:", result.user.email);
        })
        .catch((error) => {
            console.error("Login failed:", error);
            alert("Login failed: " + error.message);
        });
}

export function logout() {
    signOut(auth).then(() => {
        console.log("User signed out.");
        window.location.reload();
    }).catch((error) => {
        console.error("Logout Error:", error);
    });
}

export function monitorAuthState(onLogin, onLogout) {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            onLogin(user);
        } else {
            onLogout();
        }
    });
}

// ==========================================
// 👑 FEATURE FLAG ENGINE (GOD MODE)
// ==========================================

// 1. You: The Developer (Sees absolutely everything)
const GOD_MODE_UIDS = [
    'hBJMVeqqDdPOuRLLDf0e42aqCtq2' // Gonçalo
];

// 2. Specific Feature Access for friends
const FEATURE_FLAGS = {
    'hallOfFame': [
        // 'friend_uid_here' (Uncomment to let a friend see the HOF)
    ],
    'experimentalChart': [
        // 'another_friend_uid'
    ]
};

// 3. The check function you will use everywhere
export function canSeeFeature(user, featureName) {
    if (!user) return false;

    // Developer always gets access to everything
    if (GOD_MODE_UIDS.includes(user.uid)) return true;

    // Check if the specific feature exists and if the user is on that list
    if (FEATURE_FLAGS[featureName] && FEATURE_FLAGS[featureName].includes(user.uid)) {
        return true;
    }

    return false; // Hide it by default
}