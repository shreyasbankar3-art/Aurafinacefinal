import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { createExpense, calculateEqualSplit } from '../../services/groupService';
import { getCurrentUser } from '../../services/authService';

const COLORS = {
  background: '#0F172A',
  card: '#1E293B',
  primary: '#3B82F6',
  text: '#FFFFFF',
  muted: '#94A3B8',
  error: '#F87171',
  success: '#22C55E',
  lightBorder: 'rgba(148, 163, 184, 0.12)',
  lightBg: 'rgba(148, 163, 184, 0.08)',
};

type RootStackParamList = {
  GroupDetail: { groupId: string; groupName: string };
  AddExpense: { groupId: string; groupName: string; members: string[] };
};

type Props = NativeStackScreenProps<RootStackParamList, 'AddExpense'>;

export default function AddExpenseScreen({ route, navigation }: Props) {
  const { groupId, groupName, members } = route.params;
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddExpense = async () => {
    if (loading) {
      return;
    }

    if (!title.trim()) {
      setError('Please enter an expense title.');
      return;
    }

    if (!amount.trim() || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser?.uid) {
      setError('Unable to locate the current user. Please sign in again.');
      return;
    }

    if (members.length === 0) {
      setError('No members in this group. Cannot split expense.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const totalAmount = parseFloat(amount);
      const splits = calculateEqualSplit(totalAmount, members);

      await createExpense(groupId, title.trim(), totalAmount, currentUser.uid, splits);

      Alert.alert('Success', 'Expense added successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not add expense.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const calculatePreview = () => {
    if (!amount || isNaN(parseFloat(amount)) || members.length === 0) {
      return null;
    }
    const totalAmount = parseFloat(amount);
    const splitAmount = totalAmount / members.length;
    return splitAmount;
  };

  const splitPreview = calculatePreview();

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
            <Text style={styles.headerTitle}>Add Expense</Text>
            <View style={styles.headerPlaceholder} />
          </View>

          {/* Group Info */}
          <View style={styles.groupInfo}>
            <Text style={styles.groupLabel}>Group</Text>
            <Text style={styles.groupName}>{groupName}</Text>
          </View>

          {/* Error Message */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Form Card */}
          <View style={styles.card}>
            {/* Title Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Expense Title</Text>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  setError('');
                }}
                placeholder="Enter expense title"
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
                <Text style={styles.currencySymbol}>₹</Text>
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

            {/* Split Preview */}
            {splitPreview !== null && (
              <View style={styles.splitPreview}>
                <Text style={styles.splitTitle}>Equal Split</Text>
                <View style={styles.splitRow}>
                  <Text style={styles.splitLabel}>Per person:</Text>
                  <Text style={styles.splitAmount}>₹{splitPreview.toFixed(2)}</Text>
                </View>
                <View style={styles.splitRow}>
                  <Text style={styles.splitLabel}>Members:</Text>
                  <Text style={styles.splitCount}>{members.length}</Text>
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
            style={[styles.saveBtn, (!title || !amount || loading) && styles.saveBtnDisabled]}
            onPress={handleAddExpense}
            disabled={!title || !amount || loading}
          >
            <Text style={styles.saveBtnText}>{loading ? 'Adding...' : 'Add Expense'}</Text>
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
  groupInfo: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  groupLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  groupName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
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
  splitPreview: {
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.success,
    borderRadius: 8,
    padding: 14,
    marginTop: 12,
  },
  splitTitle: {
    color: COLORS.success,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  splitLabel: {
    color: COLORS.muted,
    fontSize: 13,
  },
  splitAmount: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  splitCount: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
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
