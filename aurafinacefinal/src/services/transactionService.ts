import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  QueryConstraint,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Type for transaction type
export type TransactionType = 'income' | 'expense';

// Type for Firestore transaction document
export interface Transaction {
  id: string;
  uid: string;
  title: string;
  amount: number;
  category: string;
  type: TransactionType;
  createdAt: ReturnType<typeof serverTimestamp>;
}

// Type for transaction input (without id and createdAt)
export interface TransactionInput {
  uid: string;
  title: string;
  amount: number;
  category: string;
  type: TransactionType;
}

// Type for Firebase errors
interface FirebaseErrorType {
  code: string;
  message: string;
}

/**
 * Convert Firebase error to user-friendly message
 */
const getErrorMessage = (error: unknown): string => {
  const err = error as FirebaseErrorType;

  if (err && typeof err === 'object' && 'code' in err) {
    const errorCode = (err.code as string).toLowerCase();
    const errorMessages: Record<string, string> = {
      'permission-denied': 'You do not have permission to perform this action.',
      'not-found': 'Transaction not found.',
      'already-exists': 'This transaction already exists.',
      'invalid-argument': 'Invalid transaction data.',
      'network-error': 'Network error. Check your connection.',
      'internal': 'An internal error occurred. Please try again.',
    };

    const message = errorMessages[errorCode] || `Firestore Error: ${err.code}`;
    console.error(`🔴 Firestore Error [${err.code}]:`, err.message);
    return message;
  }

  const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
  console.error('🔴 Transaction Error:', errorMessage);
  return errorMessage;
};

/**
 * Validate transaction input
 */
const validateTransactionInput = (input: Partial<TransactionInput>): void => {
  if (!input.uid) {
    throw new Error('User ID is required.');
  }

  if (!input.title || input.title.trim().length === 0) {
    throw new Error('Transaction title is required.');
  }

  if (!input.amount || input.amount <= 0) {
    throw new Error('Transaction amount must be greater than 0.');
  }

  if (!input.category || input.category.trim().length === 0) {
    throw new Error('Transaction category is required.');
  }

  if (!input.type || !['income', 'expense'].includes(input.type)) {
    throw new Error('Transaction type must be either "income" or "expense".');
  }
};

/**
 * Add a new transaction to Firestore
 * @param uid User ID (Firebase Auth UID)
 * @param title Transaction title
 * @param amount Transaction amount
 * @param category Transaction category
 * @param type Transaction type ('income' or 'expense')
 * @returns Transaction data with generated ID
 */
export async function addTransaction(
  uid: string,
  title: string,
  amount: number,
  category: string,
  type: TransactionType,
): Promise<Transaction> {
  const input: Partial<TransactionInput> = { uid, title, amount, category, type };

  try {
    validateTransactionInput(input);

    console.log(`📝 Adding transaction: ${type} - ${title} ($${amount})`);

    const transactionData = {
      uid: uid.trim(),
      title: title.trim(),
      amount: parseFloat(amount.toString()),
      category: category.trim(),
      type,
      createdAt: serverTimestamp(),
    };

    const transactionsCollection = collection(db, 'transactions');
    const docRef = await addDoc(transactionsCollection, transactionData);

    const newTransaction: Transaction = {
      id: docRef.id,
      uid: uid.trim(),
      title: title.trim(),
      amount: parseFloat(amount.toString()),
      category: category.trim(),
      type,
      createdAt: serverTimestamp(),
    };

    console.log(`✅ Transaction created successfully:`, docRef.id);
    return newTransaction;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to add transaction:`, message);
    throw new Error(message);
  }
}

/**
 * Get all transactions for a user, ordered by creation date (newest first)
 * @param uid User ID (Firebase Auth UID)
 * @returns Array of user transactions
 */
export async function getTransactions(uid: string): Promise<Transaction[]> {
  if (!uid || uid.trim().length === 0) {
    const err = new Error('User ID is required.');
    console.warn('⚠️ Get transactions validation failed:', err.message);
    throw err;
  }

  try {
    console.log(`📂 Fetching transactions for user:`, uid);

    const transactionsCollection = collection(db, 'transactions');
    const constraints: QueryConstraint[] = [
      where('uid', '==', uid.trim()),
      orderBy('createdAt', 'desc'),
    ];

    const q = query(transactionsCollection, ...constraints);
    const querySnapshot = await getDocs(q);

    const transactions: Transaction[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Transaction));

    console.log(`✅ Retrieved ${transactions.length} transaction(s)`);
    return transactions;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to get transactions:`, message);
    throw new Error(message);
  }
}

/**
 * Subscribe to real-time transaction updates for a user
 * @param uid User ID (Firebase Auth UID)
 * @param callback Function to call when transactions change
 * @returns Unsubscribe function to stop listening
 */
export function subscribeToTransactions(
  uid: string,
  callback: (transactions: Transaction[]) => void,
): Unsubscribe {
  if (!uid || uid.trim().length === 0) {
    const err = new Error('User ID is required.');
    console.warn('⚠️ Subscribe to transactions validation failed:', err.message);
    throw err;
  }

  console.log(`🔔 Subscribing to real-time transactions for user:`, uid);

  const transactionsCollection = collection(db, 'transactions');
  const constraints: QueryConstraint[] = [
    where('uid', '==', uid.trim()),
    orderBy('createdAt', 'desc'),
  ];

  const q = query(transactionsCollection, ...constraints);

  const unsubscribe = onSnapshot(
    q,
    (querySnapshot) => {
      const transactions: Transaction[] = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Transaction));

      console.log(`📡 Real-time update: ${transactions.length} transaction(s)`);
      callback(transactions);
    },
    (error) => {
      const message = getErrorMessage(error);
      console.error(`❌ Real-time subscription error:`, message);
      throw new Error(message);
    },
  );

  return unsubscribe;
}

/**
 * Delete a transaction by ID
 * @param transactionId Transaction document ID
 */
export async function deleteTransaction(transactionId: string): Promise<void> {
  if (!transactionId || transactionId.trim().length === 0) {
    const err = new Error('Transaction ID is required.');
    console.warn('⚠️ Delete transaction validation failed:', err.message);
    throw err;
  }

  try {
    console.log(`🗑️ Deleting transaction:`, transactionId);

    const transactionDocRef = doc(db, 'transactions', transactionId.trim());
    await deleteDoc(transactionDocRef);

    console.log(`✅ Transaction deleted successfully:`, transactionId);
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to delete transaction:`, message);
    throw new Error(message);
  }
}

/**
 * Calculate total income for a user
 * @param transactions Array of transactions
 * @returns Total income amount
 */
export function calculateTotalIncome(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Calculate total expenses for a user
 * @param transactions Array of transactions
 * @returns Total expense amount
 */
export function calculateTotalExpenses(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Calculate net balance (income - expenses)
 * @param transactions Array of transactions
 * @returns Net balance
 */
export function calculateNetBalance(transactions: Transaction[]): number {
  const totalIncome = calculateTotalIncome(transactions);
  const totalExpenses = calculateTotalExpenses(transactions);
  return totalIncome - totalExpenses;
}

/**
 * Group transactions by category
 * @param transactions Array of transactions
 * @returns Object with categories as keys and transaction arrays as values
 */
export function groupTransactionsByCategory(
  transactions: Transaction[],
): Record<string, Transaction[]> {
  return transactions.reduce(
    (grouped, transaction) => {
      const category = transaction.category;
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(transaction);
      return grouped;
    },
    {} as Record<string, Transaction[]>,
  );
}
