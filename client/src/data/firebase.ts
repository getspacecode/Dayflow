// src/data/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, Auth } from "firebase/auth";
// @ts-ignore - getReactNativePersistence is sometimes missing types in Firebase v10+
import { getReactNativePersistence } from "firebase/auth";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAHmIbaw4h6i3wtHgmTtjONOtcck5yOXUs",
  authDomain: "dayflow-39ca4.firebaseapp.com",
  projectId: "dayflow-39ca4",
  storageBucket: "dayflow-39ca4.firebasestorage.app",
  messagingSenderId: "794464971776",
  appId: "1:794464971776:web:2c52bcc464535d7f41bce5",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
} catch (e) {
  auth = getAuth(app);
}
const db = getFirestore(app);
export { app, auth, db };
