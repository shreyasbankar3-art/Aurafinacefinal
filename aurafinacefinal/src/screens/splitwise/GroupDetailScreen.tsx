import { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { subscribeToExpenses, Expense, getGroup, addMemberToGroup } from '../../services/groupService';
import { calculateBalances, formatBalance, getBalanceColor } from '../../utils/splitCalculator';

const COLORS = {
  background: '#0F172A',
  card: '#1E293B',
  primary: '#3B82F6',
  text: '#FFFFFF',
  muted: '#94A3B8',
  success: '#22C55E',
};

type RootStackParamList = {
  GroupDetail: { groupId: string; groupName: string };
  AddExpense: { groupId: string; groupName: string; members: string[] };
};

type Props = NativeStackScreenProps<RootStackParamList, 'GroupDetail'>;

export default function GroupDetailScreen({ route, navigation }: Props) {
  const { groupId, groupName } = route.params;
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMemberUid, setNewMemberUid] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  const balances = calculateBalances(expenses);

  useEffect(() => {
    const unsubscribe = subscribeToExpenses(groupId, (data) => {
      setExpenses(data);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [groupId]);

  useEffect(() => {
    const fetchGroupDetails = async () => {
      try {
        const group = await getGroup(groupId);
        setMembers(group.members);
      } catch (error) {
        console.error('Failed to fetch group details:', error);
      }
    };

    fetchGroupDetails();
  }, [groupId]);

  const handleAddMember = async () => {
    if (!newMemberUid.trim()) {
      Alert.alert('Error', 'Please enter a user ID.');
      return;
    }

    if (members.includes(newMemberUid.trim())) {
      Alert.alert('Error', 'This user is already a member of the group.');
      return;
    }

    setAddingMember(true);
    try {
      await addMemberToGroup(groupId, newMemberUid.trim());
      Alert.alert('Success', 'Member added successfully.');
      setNewMemberUid('');
      // Refresh group details
      const group = await getGroup(groupId);
      setMembers(group.members);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add member.';
      Alert.alert('Error', message);
    } finally {
      setAddingMember(false);
    }
  };

  const formatAmount = (amount: number) => {
    return `₹${amount.toFixed(2)}`;
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const renderExpense = ({ item }: { item: Expense }) => (
    <View style={styles.expenseCard}>
      <View style={styles.expenseHeader}>
        <Text style={styles.expenseTitle}>{item.title}</Text>
        <Text style={styles.expenseAmount}>{formatAmount(item.amount)}</Text>
      </View>
      <View style={styles.expenseDetails}>
        <Text style={styles.expenseInfo}>Paid by: {item.paidBy.substring(0, 8)}...</Text>
        <Text style={styles.expenseInfo}>Split: Equal ({item.splits.length} members)</Text>
      </View>
      <Text style={styles.expenseDate}>{formatDate(item.createdAt)}</Text>
    </View>
  );

  const renderBalance = ({ uid, balance }: { uid: string; balance: number }) => (
    <View style={styles.balanceCard}>
      <Text style={styles.balanceUser}>{uid.substring(0, 8)}...</Text>
      <Text style={[styles.balanceAmount, { color: getBalanceColor(balance) }]}>
        {formatBalance(balance)}
      </Text>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>💸</Text>
      <Text style={styles.emptyTitle}>No Expenses Yet</Text>
      <Text style={styles.emptySubtitle}>Add your first expense to start tracking group spending</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {groupName}
          </Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddExpense', { groupId, groupName, members })}
          >
            <Text style={styles.addButtonText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading expenses...</Text>
          </View>
        ) : (
          <View style={styles.contentContainer}>
            <FlatList
              data={expenses}
              renderItem={renderExpense}
              keyExtractor={(item) => item.id}
              contentContainerStyle={expenses.length === 0 ? styles.emptyList : styles.list}
              ListEmptyComponent={renderEmptyState}
              ListHeaderComponent={
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Balances</Text>
                  {Object.keys(balances).length === 0 ? (
                    <Text style={styles.noBalances}>No balances yet</Text>
                  ) : (
                    Object.entries(balances).map(([uid, balance]) => (
                      <View key={uid}>{renderBalance({ uid, balance })}</View>
                    ))
                  )}
                </View>
              }
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {/* Add Member Section */}
        <View style={styles.addMemberSection}>
          <Text style={styles.addMemberTitle}>Add Member</Text>
          <View style={styles.addMemberInputContainer}>
            <TextInput
              style={styles.addMemberInput}
              placeholder="Enter user UID"
              placeholderTextColor={COLORS.muted}
              value={newMemberUid}
              onChangeText={setNewMemberUid}
            />
            <TouchableOpacity
              style={[styles.addMemberButton, addingMember && styles.addMemberButtonDisabled]}
              onPress={handleAddMember}
              disabled={addingMember}
            >
              <Text style={styles.addMemberButtonText}>
                {addingMember ? 'Adding...' : 'Add'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
  contentContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  backButton: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    marginHorizontal: 12,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
    fontSize: 14,
  },
  list: {
    padding: 20,
    paddingBottom: 16,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: '80%',
  },
  expenseCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  expenseTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  expenseAmount: {
    color: COLORS.success,
    fontSize: 18,
    fontWeight: '700',
  },
  expenseDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  expenseInfo: {
    color: COLORS.muted,
    fontSize: 13,
  },
  expenseDate: {
    color: COLORS.muted,
    fontSize: 12,
  },
  balanceCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceUser: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  balanceAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  noBalances: {
    color: COLORS.muted,
    fontSize: 14,
    fontStyle: 'italic',
  },
  addMemberSection: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.1)',
  },
  addMemberTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  addMemberInputContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  addMemberInput: {
    flex: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    color: COLORS.text,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  addMemberButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addMemberButtonDisabled: {
    opacity: 0.5,
  },
  addMemberButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
});
