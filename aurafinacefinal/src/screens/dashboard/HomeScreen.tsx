import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { logout } from '../../services/authService';

const COLORS = {
  background: '#0F172A',
  card: '#1E293B',
  primary: '#3B82F6',
  text: '#FFFFFF',
  muted: '#94A3B8',
  success: '#22C55E',
  danger: '#F97316',
};

type RootStackParamList = {
  Home: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  AddTransaction: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.welcome}>Welcome back</Text>
            <Text style={styles.subtitle}>Here’s your financial snapshot today.</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={async () => {
              await logout();
              navigation.replace('Login');
            }}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.cardLarge}>
          <Text style={styles.cardLabel}>Total Balance</Text>
          <Text style={styles.balance}>$24,580.00</Text>
          <View style={styles.balanceFooter}>
            <Text style={styles.balanceSub}>Monthly Income</Text>
            <Text style={[styles.balanceSub, styles.income]}>$8,240</Text>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={styles.statusCard}>
            <Text style={styles.cardLabel}>Monthly Income</Text>
            <Text style={styles.cardValue}>$8,240</Text>
          </View>
          <View style={styles.statusCard}>
            <Text style={styles.cardLabel}>Monthly Expense</Text>
            <Text style={styles.cardValue}>$3,790</Text>
          </View>
          <View style={styles.statusCard}>
            <Text style={styles.cardLabel}>Savings</Text>
            <Text style={styles.cardValue}>$12,550</Text>
          </View>
        </View>

        <View style={styles.actionsHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>

        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('AddTransaction')}
          >
            <Text style={styles.actionText}>➕ Add Transaction</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionText}>Create Goal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionText}>View History</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionText}>Split Expense</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  welcome: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.muted,
    marginTop: 6,
    fontSize: 14,
    maxWidth: '80%',
  },
  logoutButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  logoutText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  cardLarge: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 22,
    marginBottom: 20,
  },
  cardLabel: {
    color: COLORS.muted,
    fontSize: 13,
    marginBottom: 10,
  },
  balance: {
    color: COLORS.text,
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 18,
  },
  balanceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  balanceSub: {
    color: COLORS.muted,
    fontSize: 14,
  },
  income: {
    color: COLORS.success,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statusCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
  },
  cardValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 10,
  },
  actionsHeader: {
    marginTop: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
});
