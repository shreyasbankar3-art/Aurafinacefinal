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
import { createGroup } from '../../services/groupService';
import { getCurrentUser } from '../../services/authService';

const COLORS = {
  background: '#0F172A',
  card: '#1E293B',
  primary: '#3B82F6',
  text: '#FFFFFF',
  muted: '#94A3B8',
  error: '#F87171',
  lightBorder: 'rgba(148, 163, 184, 0.12)',
  lightBg: 'rgba(148, 163, 184, 0.08)',
};

type RootStackParamList = {
  GroupList: undefined;
  CreateGroup: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'CreateGroup'>;

export default function CreateGroupScreen({ navigation }: Props) {
  const [groupName, setGroupName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateGroup = async () => {
    if (loading) {
      return;
    }

    if (!groupName.trim()) {
      setError('Please enter a group name.');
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
      await createGroup(groupName.trim(), currentUser.uid, [currentUser.uid]);

      Alert.alert('Success', 'Group created successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not create group.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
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
            <Text style={styles.headerTitle}>Create Group</Text>
            <View style={styles.headerPlaceholder} />
          </View>

          {/* Error Message */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Form Card */}
          <View style={styles.card}>
            {/* Group Name Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Group Name</Text>
              <TextInput
                value={groupName}
                onChangeText={(text) => {
                  setGroupName(text);
                  setError('');
                }}
                placeholder="Enter group name"
                placeholderTextColor={COLORS.muted}
                style={styles.input}
                maxLength={50}
              />
              <Text style={styles.charCount}>{groupName.length}/50</Text>
            </View>

            {/* Info */}
            <View style={styles.infoBox}>
              <Text style={styles.infoIcon}>ℹ️</Text>
              <Text style={styles.infoText}>
                You will be automatically added as a member of this group. You can add more members
                later.
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveBtn, (!groupName || loading) && styles.saveBtnDisabled]}
            onPress={handleCreateGroup}
            disabled={!groupName || loading}
          >
            <Text style={styles.saveBtnText}>{loading ? 'Creating...' : 'Create Group'}</Text>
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
  infoBox: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    borderRadius: 8,
    padding: 14,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  infoText: {
    color: COLORS.muted,
    fontSize: 13,
    flex: 1,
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
