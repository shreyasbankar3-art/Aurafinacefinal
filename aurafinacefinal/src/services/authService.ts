import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

// Type for Firebase errors
interface FirebaseErrorType {
  code: string;
  message: string;
}

// Type for user profile in Firestore
interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAt: ReturnType<typeof serverTimestamp>;
}


// Firebase error code to user-friendly message mapping
const getErrorMessage = (error: unknown): string => {
  const err = error as FirebaseErrorType;

  if (err && typeof err === 'object' && 'code' in err) {
    const errorCode = (err.code as string).toLowerCase();
    const errorMessages: Record<string, string> = {
      'auth/invalid-email': 'The email address is invalid.',
      'auth/user-disabled': 'This user account has been disabled.',
      'auth/user-not-found': 'No account exists with this email address.',
      'auth/wrong-password': 'The password is incorrect.',
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password must be at least 6 characters.',
      'auth/operation-not-allowed': 'Email/password sign-in is not enabled.',
      'auth/api-key-not-valid': 'Firebase API key is invalid. Check Firebase Console settings.',
      'auth/invalid-credential': 'Invalid email or password. Please try again.',
      'auth/network-request-failed': 'Network error. Check your connection and try again.',
      'auth/too-many-requests': 'Too many login attempts. Try again later.',
    };

    const message = errorMessages[errorCode] || `Firebase Error: ${err.code}`;
    console.error(`🔴 Firebase Auth Error [${err.code}]:`, err.message);
    return message;
  }

  const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
  console.error('🔴 Auth Error:', errorMessage);
  return errorMessage;
};

/**
 * Sign in with email and password
 * @param email User email
 * @param password User password
 */
export async function login(email: string, password: string) {
  if (!email || !password) {
    const err = new Error('Email and password are required.');
    console.warn('⚠️ Login validation failed:', err.message);
    throw err;
  }

  try {
    console.log('📧 Attempting login with email:', email.substring(0, 5) + '***');
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    console.log('✅ Login successful for user:', result.user.uid);
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Register a new user with email and password
 * Creates both Firebase Auth user and Firestore user profile document
 * @param name User display name
 * @param email User email
 * @param password User password
 */
export async function register(name: string, email: string, password: string) {
  if (!name || !email || !password) {
    const err = new Error('Name, email, and password are required.');
    console.warn('⚠️ Registration validation failed:', err.message);
    throw err;
  }

  try {
    console.log('📝 Attempting registration with email:', email.substring(0, 5) + '***');
    
    // Step 1: Create user in Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const uid = userCredential.user.uid;
    console.log('✅ User created in Firebase Auth:', uid);

    // Step 2: Update user profile with display name
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, {
        displayName: name.trim(),
      });
      console.log('✅ User profile updated with display name:', name.trim());
    }

    // Step 3: Create user document in Firestore
    try {
      const userProfile: UserProfile = {
        uid,
        name: name.trim(),
        email: email.trim(),
        createdAt: serverTimestamp(),
      };

      const usersCollection = collection(db, 'users');
      const userDocRef = doc(usersCollection, uid);
      
      await setDoc(userDocRef, userProfile, { merge: false });
      console.log('✅ Firestore user document created:', uid);
    } catch (firestoreError) {
      // If Firestore document creation fails, rollback auth user
      console.error('🔴 Firestore document creation failed, rolling back auth user...');
      try {
        await auth.currentUser?.delete();
        console.log('✅ Auth user rolled back');
      } catch (deleteError) {
        console.error('❌ Failed to rollback auth user:', deleteError);
      }
      
      const message = getErrorMessage(firestoreError);
      throw new Error(`Profile creation failed: ${message}`);
    }

    return userCredential;
  } catch (error) {
    const message = getErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Sign out current user
 */
export async function logout() {
  try {
    console.log('📤 Signing out user...');
    await signOut(auth);
    console.log('✅ User signed out successfully');
  } catch (error) {
    const message = getErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Send password reset email
 * @param email User email
 */
export async function resetPassword(email: string) {
  if (!email) {
    const err = new Error('Email is required to reset password.');
    console.warn('⚠️ Password reset validation failed:', err.message);
    throw err;
  }

  try {
    console.log('🔑 Sending password reset email to:', email.substring(0, 5) + '***');
    await sendPasswordResetEmail(auth, email.trim());
    console.log('✅ Password reset email sent');
  } catch (error) {
    const message = getErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Get current user
 */
export function getCurrentUser() {
  return auth.currentUser;
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return Boolean(auth.currentUser);
}

