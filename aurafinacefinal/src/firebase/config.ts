import { initializeApp, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration from Firebase Console
const firebaseConfig = {
  apiKey: 'AIzaSyD68iWDjK5LekkTHoGUsn-Q9ROWMWhBpco',
  authDomain: 'aurafinance-79ce1.firebaseapp.com',
  projectId: 'aurafinance-79ce1',
  storageBucket: 'aurafinance-79ce1.firebasestorage.app',
  messagingSenderId: '255854401546',
  appId: '1:255854401546:web:98de06b7a94667afa727f3',
};

// Validate Firebase configuration
const validateFirebaseConfig = (config: typeof firebaseConfig): void => {
  const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'] as const;
  const missingKeys = requiredKeys.filter((key) => !config[key]);

  if (missingKeys.length > 0) {
    console.error(
      `❌ Firebase Config Error: Missing required keys: ${missingKeys.join(', ')}`,
    );
    throw new Error(`Firebase configuration incomplete. Missing: ${missingKeys.join(', ')}`);
  }

  // Check for placeholder values
  const placeholders = ['YOUR_', 'REPLACE_', 'INSERT_', 'AIzaSy'];
  const hasPlaceholders = Object.values(config).some((value) =>
    placeholders.some((p) => typeof value === 'string' && value.includes(p) && p !== 'AIzaSy'),
  );

  if (hasPlaceholders) {
    console.warn('⚠️ Firebase Config Warning: Contains placeholder values. Update with real values.');
  }

  console.log('✅ Firebase Config: Valid');
};

// Initialize Firebase
validateFirebaseConfig(firebaseConfig);

let app;
try {
  app = getApp();
} catch {
  app = initializeApp(firebaseConfig);
}

export const auth = getAuth(app);
export const db = getFirestore(app);

// Log Firebase initialization
console.log('🔥 Firebase initialized:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  apiKeyExists: Boolean(firebaseConfig.apiKey),
});

export default app;

