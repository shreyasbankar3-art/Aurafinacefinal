import { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { addTransaction } from '../../services/transactionService';
import { getCurrentUser } from '../../services/authService';

const COLORS = {
  background: '#0F172A',
  card: '#1E293B',
  primary: '#3B82F6',
  success: '#22C55E',
  text: '#FFFFFF',
  muted: '#94A3B8',
  error: '#F87171',
  lightBorder: 'rgba(148, 163, 184, 0.12)',
  lightBg: 'rgba(148, 163, 184, 0.08)',
};

// Category options
const CATEGORIES = [
  'Salary',
  'Freelance',
  'Bonus',
  'Investment',
  'Food',
  'Transportation',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Healthcare',
  'Education',
  'Other',
];

type RootStackParamList = {
  Home: undefined;
  AddTransaction: undefined;
  TransactionList: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'AddTransaction'>;

export default function AddTransactionScreen({ navigation }: Props) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [showCategories, setShowCategories] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveTransaction = async () => {
    if (loading) {
      return;
    }

    // Validate inputs
    if (!title.trim()) {
      setError('Please enter a title.');
      return;
    }

    if (!amount.trim() || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    if (!category.trim()) {
      setError('Please select a category.');
      return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser?.uid) {
      setError('Unable to locate the current user. Please sign in again.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await addTransaction(
        currentUser.uid,
        title.trim(),
        parseFloat(amount),
        category,
        type,
      );

      Alert.alert('Success', 'Transaction saved successfully.', [
        { text: 'OK', onPress: () => navigation.navigate('TransactionList') },
      ]);
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save transaction.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const selectCategory = (selectedCategory: string) => {
    setCategory(selectedCategory);
    setShowCategories(false);
    setError('');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleCancel}>
              <Text style={styles.cancelButton}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Add Transaction</Text>
            <View style={styles.headerPlaceholder} />
          </View>

          {/* Error Message */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Transaction Type Selector */}
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeButton, type === 'expense' && styles.typeButtonActive]}
              onPress={() => {
                setType('expense');
                setError('');
              }}
            >
              <Text style={[styles.typeButtonText, type === 'expense' && styles.typeButtonTextActive]}>
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeButton, type === 'income' && styles.typeButtonActive]}
              onPress={() => {
                setType('income');
                setError('');
              }}
            >
              <Text style={[styles.typeButtonText, type === 'income' && styles.typeButtonTextActive]}>
                Income
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            {/* Title Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  setError('');
                }}
                placeholder="Enter transaction title"
                placeholderTextColor={COLORS.muted}
                style={styles.input}
                maxLength={50}
              />
              <Text style={styles.charCount}>{title.length}/50</Text>
            </View>

            {/* Amount Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Amount</Text>
              <View style={styles.amountInputContainer}>
                <Text style={styles.currencySymbol}>$</Text>
                <TextInput
                  value={amount}
                  onChangeText={(text) => {
                    setAmount(text);
                    setError('');
                  }}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="decimal-pad"
                  style={styles.amountInput}
                  maxLength={10}
                />
              </View>
            </View>

            {/* Category Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Category</Text>
              <TouchableOpacity
                style={[styles.categoryButton, showCategories && styles.categoryButtonActive]}
                onPress={() => setShowCategories(!showCategories)}
              >
                <Text style={[styles.categoryButtonText, !category && styles.categoryButtonTextPlaceholder]}>
                  {category || 'Select a category'}
                </Text>
                <Text style={styles.dropdownIcon}>{showCategories ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {/* Category Dropdown */}
              {showCategories && (
                <View style={styles.categoryDropdown}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.categoryOption, category === cat && styles.categoryOptionSelected]}
                      onPress={() => selectCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.categoryOptionText,
                          category === cat && styles.categoryOptionTextSelected,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Transaction Summary */}
            {title && amount && category && (
              <View style={styles.summary}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Type:</Text>
                  <Text style={[styles.summaryValue, type === 'income' && styles.incomeText]}>
                    {type === 'income' ? '📥 Income' : '📤 Expense'}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Category:</Text>
                  <Text style={styles.summaryValue}>{category}</Text>
                </View>
                <View style={[styles.summaryRow, styles.summaryRowTotal]}>
                  <Text style={styles.summaryLabel}>Amount:</Text>
                  <Text style={[styles.summaryValueTotal, type === 'income' && styles.incomeText]}>
                    {type === 'income' ? '+' : '-'}${parseFloat(amount || '0').toFixed(2)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.saveBtn,
              (!title || !amount || !category || loading) && styles.saveBtnDisabled,
            ]}
            onPress={handleSaveTransaction}
            disabled={!title || !amount || !category || loading}
          >
            <Text style={styles.saveBtnText}>{loading ? 'Saving...' : 'Save Transaction'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
  },
  cancelButton: {
    color: COLORS.muted,
    fontSize: 24,
  },
  headerPlaceholder: {
    width: 24,
  },
  errorText: {
    color: COLORS.error,
    marginBottom: 16,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    backgroundColor: COLORS.card,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeButtonText: {
    color: COLORS.muted,
    fontSize: 15,
    fontWeight: '600',
  },
  typeButtonTextActive: {
    color: COLORS.text,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.lightBg,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    fontSize: 15,
  },
  charCount: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  currencySymbol: {
    color: COLORS.muted,
    fontSize: 18,
    fontWeight: '700',
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    color: COLORS.text,
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 15,
  },
  categoryButton: {
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
  },
  categoryButtonText: {
    color: COLORS.text,
    fontSize: 15,
    flex: 1,
  },
  categoryButtonTextPlaceholder: {
    color: COLORS.muted,
  },
  dropdownIcon: {
    color: COLORS.muted,
    fontSize: 12,
  },
  categoryDropdown: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 10,
    marginTop: 6,
    maxHeight: 250,
  },
  categoryOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.08)',
  },
  categoryOptionSelected: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  categoryOptionText: {
    color: COLORS.text,
    fontSize: 14,
  },
  categoryOptionTextSelected: {
    fontWeight: '600',
    color: COLORS.primary,
  },
  summary: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    borderRadius: 8,
    padding: 14,
    marginTop: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryRowTotal: {
    marginBottom: 0,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(59, 130, 246, 0.2)',
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '500',
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  summaryValueTotal: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  incomeText: {
    color: COLORS.success,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightBorder,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.muted,
    fontSize: 15,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
