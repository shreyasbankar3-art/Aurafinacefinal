import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD68iWDjK5LekkTHoGUsn-Q9ROWMWhBpco",
  authDomain: "aurafinance-79ce1.firebaseapp.com",
  projectId: "aurafinance-79ce1",
  storageBucket: "aurafinance-79ce1.firebasestorage.app",
  messagingSenderId: "255854401546",
  appId: "1:255854401546:web:98de06b7a94667afa727f3",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;