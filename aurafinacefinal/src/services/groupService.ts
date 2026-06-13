import {
  collection,
  query,
  where,
  orderBy,
  addDoc,
  doc,
  serverTimestamp,
  QueryConstraint,
  onSnapshot,
  Unsubscribe,
  getDocs,
  getDoc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Type for Group member
export interface GroupMember {
  uid: string;
  name: string;
}

// Type for Group document
export interface Group {
  id: string;
  name: string;
  createdBy: string;
  memberUids: string[];
  members: GroupMember[];
  createdAt: ReturnType<typeof serverTimestamp>;
}

// Type for Group input (without id and createdAt)
export interface GroupInput {
  name: string;
  createdBy: string;
  memberUids: string[];
  members: GroupMember[];
}

// Type for Expense document
export interface Expense {
  id: string;
  groupId: string;
  title: string;
  amount: number;
  paidBy: string;
  splitType: 'equal';
  splits: { uid: string; amount: number }[];
  createdAt: ReturnType<typeof serverTimestamp>;
}

// Type for Expense input (without id and createdAt)
export interface ExpenseInput {
  groupId: string;
  title: string;
  amount: number;
  paidBy: string;
  splitType: 'equal';
  splits: { uid: string; amount: number }[];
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
      'not-found': 'Document not found.',
      'already-exists': 'This document already exists.',
      'invalid-argument': 'Invalid data.',
      'network-error': 'Network error. Check your connection.',
      'internal': 'An internal error occurred. Please try again.',
    };

    const message = errorMessages[errorCode] || `Firestore Error: ${err.code}`;
    console.error(`🔴 Firestore Error [${err.code}]:`, err.message);
    return message;
  }

  const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
  console.error('🔴 Group/Expense Error:', errorMessage);
  return errorMessage;
};

/**
 * Validate group input
 */
const validateGroupInput = (input: Partial<GroupInput>): void => {
  if (!input.name || input.name.trim().length === 0) {
    throw new Error('Group name is required.');
  }

  if (!input.createdBy || input.createdBy.trim().length === 0) {
    throw new Error('Creator user ID is required.');
  }

  if (!input.memberUids || input.memberUids.length === 0) {
    throw new Error('At least one member is required.');
  }

  if (!input.members || input.members.length === 0) {
    throw new Error('At least one member is required.');
  }

  // Validate each member has uid and name
  input.members.forEach((member) => {
    if (!member.uid || member.uid.trim().length === 0) {
      throw new Error('Each member must have a valid UID.');
    }
    if (!member.name || member.name.trim().length === 0) {
      throw new Error('Each member must have a valid name.');
    }
  });
};

/**
 * Validate expense input
 */
const validateExpenseInput = (input: Partial<ExpenseInput>): void => {
  if (!input.groupId || input.groupId.trim().length === 0) {
    throw new Error('Group ID is required.');
  }

  if (!input.title || input.title.trim().length === 0) {
    throw new Error('Expense title is required.');
  }

  if (!input.amount || input.amount <= 0) {
    throw new Error('Expense amount must be greater than 0.');
  }

  if (!input.paidBy || input.paidBy.trim().length === 0) {
    throw new Error('Payer user ID is required.');
  }

  if (!input.splits || input.splits.length === 0) {
    throw new Error('At least one split is required.');
  }
};

/**
 * Create a new group
 * @param name Group name
 * @param createdBy User ID of the creator
 * @param members Array of member objects with uid and name
 * @returns Group data with generated ID
 */
export async function createGroup(
  name: string,
  createdBy: string,
  members: GroupMember[],
): Promise<Group> {
  const input: Partial<GroupInput> = { name, createdBy, members };

  try {
    validateGroupInput(input);

    console.log(`📝 Creating group: ${name} with ${members.length} member(s)`);

    const groupData = {
      name: name.trim(),
      createdBy: createdBy.trim(),
      members: members.map((m) => ({ uid: m.uid.trim(), name: m.name.trim() })),
      createdAt: serverTimestamp(),
    };

    const groupsCollection = collection(db, 'groups');
    const docRef = await addDoc(groupsCollection, groupData);

    const newGroup: Group = {
      id: docRef.id,
      name: name.trim(),
      createdBy: createdBy.trim(),
      members: members.map((m) => ({ uid: m.uid.trim(), name: m.name.trim() })),
      createdAt: serverTimestamp(),
    };

    console.log(`✅ Group created successfully:`, docRef.id);
    return newGroup;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to create group:`, message);
    throw new Error(message);
  }
}

/**
 * Get all groups where the current user is a member
 * @param userId User ID (Firebase Auth UID)
 * @returns Array of groups
 */
export async function getGroups(userId: string): Promise<Group[]> {
  if (!userId || userId.trim().length === 0) {
    const err = new Error('User ID is required.');
    console.warn('⚠️ Get groups validation failed:', err.message);
    throw err;
  }

  try {
    console.log(`📂 Fetching groups for user:`, userId);

    const groupsCollection = collection(db, 'groups');
    const constraints: QueryConstraint[] = [
      where('members', 'array-contains', { uid: userId.trim(), name: '' }),
      orderBy('createdAt', 'desc'),
    ];

    const q = query(groupsCollection, ...constraints);
    const querySnapshot = await getDocs(q);

    const groups: Group[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Group));

    console.log(`✅ Retrieved ${groups.length} group(s)`);
    return groups;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to get groups:`, message);
    throw new Error(message);
  }
}

/**
 * Get a single group by ID
 * @param groupId Group ID
 * @returns Group data
 */
export async function getGroup(groupId: string): Promise<Group> {
  if (!groupId || groupId.trim().length === 0) {
    const err = new Error('Group ID is required.');
    console.warn('⚠️ Get group validation failed:', err.message);
    throw err;
  }

  try {
    console.log(`📂 Fetching group:`, groupId);

    const groupDocRef = doc(db, 'groups', groupId.trim());
    const docSnapshot = await getDoc(groupDocRef);

    if (!docSnapshot.exists()) {
      throw new Error('Group not found.');
    }

    const group: Group = {
      id: docSnapshot.id,
      ...docSnapshot.data(),
    } as Group;

    console.log(`✅ Retrieved group:`, group.name);
    return group;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to get group:`, message);
    throw new Error(message);
  }
}

/**
 * Subscribe to real-time group updates for a user
 * @param userId User ID (Firebase Auth UID)
 * @param callback Function to call when groups change
 * @returns Unsubscribe function to stop listening
 */
export function subscribeToGroups(
  userId: string,
  callback: (groups: Group[]) => void,
): Unsubscribe {
  if (!userId || userId.trim().length === 0) {
    const err = new Error('User ID is required.');
    console.warn('⚠️ Subscribe to groups validation failed:', err.message);
    throw err;
  }

  console.log(`🔔 Subscribing to real-time groups for user:`, userId);

  const groupsCollection = collection(db, 'groups');
  const constraints: QueryConstraint[] = [
    where('members', 'array-contains', userId.trim()),
    orderBy('createdAt', 'desc'),
  ];

  const q = query(groupsCollection, ...constraints);

  const unsubscribe = onSnapshot(
    q,
    (querySnapshot) => {
      const groups: Group[] = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Group));

      console.log(`📡 Real-time group update: ${groups.length} group(s)`);
      callback(groups);
    },
    (error) => {
      const message = getErrorMessage(error);
      console.error(`❌ Real-time group subscription error:`, message);
      throw new Error(message);
    },
  );

  return unsubscribe;
}

/**
 * Create a new expense in a group
 * @param groupId Group ID
 * @param title Expense title
 * @param amount Expense amount
 * @param paidBy User ID who paid
 * @param splits Array of splits
 * @returns Expense data with generated ID
 */
export async function createExpense(
  groupId: string,
  title: string,
  amount: number,
  paidBy: string,
  splits: { uid: string; amount: number }[],
): Promise<Expense> {
  const input: Partial<ExpenseInput> = { groupId, title, amount, paidBy, splitType: 'equal', splits };

  try {
    validateExpenseInput(input);

    console.log(`📝 Creating expense: ${title} ($${amount}) in group ${groupId}`);

    const expenseData = {
      groupId: groupId.trim(),
      title: title.trim(),
      amount: parseFloat(amount.toString()),
      paidBy: paidBy.trim(),
      splitType: 'equal' as const,
      splits,
      createdAt: serverTimestamp(),
    };

    const expensesCollection = collection(db, 'expenses');
    const docRef = await addDoc(expensesCollection, expenseData);

    const newExpense: Expense = {
      id: docRef.id,
      groupId: groupId.trim(),
      title: title.trim(),
      amount: parseFloat(amount.toString()),
      paidBy: paidBy.trim(),
      splitType: 'equal',
      splits,
      createdAt: serverTimestamp(),
    };

    console.log(`✅ Expense created successfully:`, docRef.id);
    return newExpense;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to create expense:`, message);
    throw new Error(message);
  }
}

/**
 * Get all expenses for a group
 * @param groupId Group ID
 * @returns Array of expenses
 */
export async function getExpenses(groupId: string): Promise<Expense[]> {
  if (!groupId || groupId.trim().length === 0) {
    const err = new Error('Group ID is required.');
    console.warn('⚠️ Get expenses validation failed:', err.message);
    throw err;
  }

  try {
    console.log(`📂 Fetching expenses for group:`, groupId);

    const expensesCollection = collection(db, 'expenses');
    const constraints: QueryConstraint[] = [
      where('groupId', '==', groupId.trim()),
      orderBy('createdAt', 'desc'),
    ];

    const q = query(expensesCollection, ...constraints);
    const querySnapshot = await getDocs(q);

    const expenses: Expense[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Expense));

    console.log(`✅ Retrieved ${expenses.length} expense(s)`);
    return expenses;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to get expenses:`, message);
    throw new Error(message);
  }
}

/**
 * Subscribe to real-time expense updates for a group
 * @param groupId Group ID
 * @param callback Function to call when expenses change
 * @returns Unsubscribe function to stop listening
 */
export function subscribeToExpenses(
  groupId: string,
  callback: (expenses: Expense[]) => void,
): Unsubscribe {
  if (!groupId || groupId.trim().length === 0) {
    const err = new Error('Group ID is required.');
    console.warn('⚠️ Subscribe to expenses validation failed:', err.message);
    throw err;
  }

  console.log(`🔔 Subscribing to real-time expenses for group:`, groupId);

  const expensesCollection = collection(db, 'expenses');
  const constraints: QueryConstraint[] = [
    where('groupId', '==', groupId.trim()),
    orderBy('createdAt', 'desc'),
  ];

  const q = query(expensesCollection, ...constraints);

  const unsubscribe = onSnapshot(
    q,
    (querySnapshot) => {
      const expenses: Expense[] = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Expense));

      console.log(`📡 Real-time expense update: ${expenses.length} expense(s)`);
      callback(expenses);
    },
    (error) => {
      const message = getErrorMessage(error);
      console.error(`❌ Real-time expense subscription error:`, message);
      throw new Error(message);
    },
  );

  return unsubscribe;
}

/**
 * Calculate equal split amounts
 * @param totalAmount Total expense amount
 * @param memberIds Array of member user IDs
 * @returns Array of splits with equal amounts
 */
export function calculateEqualSplit(
  totalAmount: number,
  memberIds: string[],
): { uid: string; amount: number }[] {
  const splitAmount = totalAmount / memberIds.length;
  return memberIds.map((uid) => ({
    uid: uid.trim(),
    amount: parseFloat(splitAmount.toFixed(2)),
  }));
}

/**
 * Add a member to a group
 * @param groupId Group ID
 * @param memberUid User ID to add
 * @returns Success status
 */
export async function addMemberToGroup(groupId: string, memberUid: string): Promise<void> {
  if (!groupId || groupId.trim().length === 0) {
    const err = new Error('Group ID is required.');
    console.warn('⚠️ Add member validation failed:', err.message);
    throw err;
  }

  if (!memberUid || memberUid.trim().length === 0) {
    const err = new Error('Member user ID is required.');
    console.warn('⚠️ Add member validation failed:', err.message);
    throw err;
  }

  try {
    console.log(`👤 Adding member ${memberUid} to group ${groupId}`);

    const groupDocRef = doc(db, 'groups', groupId.trim());
    await updateDoc(groupDocRef, {
      members: arrayUnion(memberUid.trim()),
    });

    console.log(`✅ Member added successfully to group`);
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`❌ Failed to add member to group:`, message);
    throw new Error(message);
  }
}
