import { Expense } from '../services/groupService';

/**
 * Calculate net balances for all users based on expenses
 * @param expenses Array of expenses
 * @returns Object mapping user IDs to their net balance (positive = gets money, negative = owes money)
 */
export function calculateBalances(expenses: Expense[]): Record<string, number> {
  const balances: Record<string, number> = {};

  // Initialize balances for all users involved
  expenses.forEach((expense) => {
    // Credit the payer with the full amount
    if (!balances[expense.paidBy]) {
      balances[expense.paidBy] = 0;
    }
    balances[expense.paidBy] += expense.amount;

    // Debit each member in the split
    expense.splits.forEach((split) => {
      if (!balances[split.uid]) {
        balances[split.uid] = 0;
      }
      balances[split.uid] -= split.amount;
    });
  });

  // Round all balances to 2 decimal places
  Object.keys(balances).forEach((uid) => {
    balances[uid] = parseFloat(balances[uid].toFixed(2));
  });

  return balances;
}

/**
 * Format balance for display
 * @param balance Net balance amount
 * @returns Formatted string (e.g., "gets ₹500" or "owes ₹300")
 */
export function formatBalance(balance: number): string {
  const absBalance = Math.abs(balance);
  if (balance > 0) {
    return `gets ₹${absBalance.toFixed(2)}`;
  } else if (balance < 0) {
    return `owes ₹${absBalance.toFixed(2)}`;
  } else {
    return 'settled up';
  }
}

/**
 * Get balance color based on value
 * @param balance Net balance amount
 * @returns Color string (green for positive, red for negative, gray for zero)
 */
export function getBalanceColor(balance: number): string {
  if (balance > 0) {
    return '#22C55E'; // Green
  } else if (balance < 0) {
    return '#EF4444'; // Red
  } else {
    return '#94A3B8'; // Gray
  }
}
