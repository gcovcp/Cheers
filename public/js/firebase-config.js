// public/js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";

// --- PASTE YOUR CONFIG OBJECT HERE ---
const firebaseConfig = {
    apiKey: "AIzaSyCYR-CxV0jLpUrUifQ-N6j319nc90J-pTQ",
    authDomain: "cheers-fb6a3.firebaseapp.com",
    projectId: "cheers-fb6a3",
    storageBucket: "cheers-fb6a3.appspot.com",
    messagingSenderId: "688144956241",
    appId: "1:688144956241:web:5c096fe9bda177bf9af170"
};

// 1. Initialize the App
const app = initializeApp(firebaseConfig);

// 2. Initialize Services ONCE
export const auth = getAuth(app);
export const db = getFirestore(app);

// 3. Export Config (optional, if needed elsewhere)
export { firebaseConfig };