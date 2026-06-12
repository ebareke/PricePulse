import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import Constants from 'expo-constants';
import { useFocusEffect } from '@react-navigation/native';
import { Card, PrimaryButton, SectionTitle } from '../components/ui';
import { colors, radii, spacing, type } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state/AppContext';
import { exportEncryptedBackup, importEncryptedBackup, BackupError } from '../services/backup';
import { countProducts, listStores, listRecentPurchases } from '../db/repositories';
import { getDb } from '../db/database';

type PassphraseMode = 'export' | 'import' | null;

export function SettingsScreen() {
  const { settings, locale, updateSettings, notifyDataChanged } = useApp();
  const [passphraseMode, setPassphraseMode] = useState<PassphraseMode>(null);
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<{ products: number; purchases: number; stores: number } | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const db = await getDb();
        const purchases = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM purchases');
        const products = await countProducts();
        const stores = await listStores();
        setStats({ products, purchases: purchases?.n ?? 0, stores: stores.length });
      })();
    }, []),
  );

  async function toggleBiometric(value: boolean) {
    if (value) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      const securityLevel = await LocalAuthentication.getEnrolledLevelAsync();
      if (
        (!hasHardware && securityLevel === LocalAuthentication.SecurityLevel.NONE) ||
        (!enrolled && securityLevel === LocalAuthentication.SecurityLevel.NONE)
      ) {
        Alert.alert(t('common.error'), t('settings.biometricUnavailable'));
        return;
      }
      // Confirm the user can actually authenticate before locking them in.
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t('lock.prompt'),
      });
      if (!result.success) return;
    }
    await updateSettings({ biometricLock: value });
  }

  async function confirmPassphrase() {
    if (passphrase.length < 8) {
      Alert.alert(t('common.error'), t('settings.passphraseTooShort'));
      return;
    }
    const mode = passphraseMode;
    setPassphraseMode(null);
    setBusy(true);
    try {
      if (mode === 'export') {
        await exportEncryptedBackup(passphrase);
        Alert.alert(t('settings.exportDone'));
      } else if (mode === 'import') {
        const done = await importEncryptedBackup(passphrase);
        if (done) {
          notifyDataChanged();
          Alert.alert(t('settings.importDone'));
        }
      }
    } catch (e) {
      if (e instanceof BackupError && e.code === 'BAD_PASSPHRASE') {
        Alert.alert(t('common.error'), t('settings.importBadPass'));
      } else {
        Alert.alert(t('common.error'), t('settings.importBadFile'));
      }
    } finally {
      setPassphrase('');
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{t('settings.title')}</Text>

      <SectionTitle>{t('settings.language')}</SectionTitle>
      <Card>
        <View style={[styles.langRow, { flexWrap: 'wrap' }]}>
          {(
            [
              ['system', t('settings.languageSystem')],
              ['fr', t('settings.languageFr')],
              ['en', t('settings.languageEn')],
              ['de', t('settings.languageDe')],
              ['es', t('settings.languageEs')],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              style={[
                styles.langChip,
                { flexBasis: '30%' },
                settings.language === value && styles.langChipActive,
              ]}
              onPress={() => updateSettings({ language: value })}
            >
              <Text
                style={[
                  styles.langLabel,
                  settings.language === value && styles.langLabelActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <SectionTitle>{t('settings.currency')}</SectionTitle>
      <Card>
        <View style={[styles.langRow, { flexWrap: 'wrap' }]}>
          {(
            [
              ['system', t('settings.currencySystem')],
              ['CAD', 'CAD $'],
              ['USD', 'USD $'],
              ['EUR', 'EUR €'],
              ['GBP', 'GBP £'],
              ['CHF', 'CHF'],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              style={[
                styles.langChip,
                { flexBasis: '30%' },
                settings.currency === value && styles.langChipActive,
              ]}
              onPress={() => updateSettings({ currency: value })}
            >
              <Text
                style={[
                  styles.langLabel,
                  settings.currency === value && styles.langLabelActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <SectionTitle>{t('settings.security')}</SectionTitle>
      <Card>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: spacing.m }}>
            <Text style={type.body}>{t('settings.biometricLock')}</Text>
            <Text style={type.caption}>{t('settings.biometricHint')}</Text>
          </View>
          <Switch
            value={settings.biometricLock}
            onValueChange={toggleBiometric}
            trackColor={{ true: colors.accent }}
          />
        </View>
      </Card>

      <SectionTitle>{t('settings.data')}</SectionTitle>
      <Card>
        {stats && (
          <Text style={[type.caption, { marginBottom: spacing.s }]}>
            {t('settings.statsBody', stats)}
          </Text>
        )}
        <PrimaryButton
          label={t('settings.exportBackup')}
          onPress={() => setPassphraseMode('export')}
          disabled={busy}
        />
        <PrimaryButton
          label={t('settings.importBackup')}
          onPress={() => setPassphraseMode('import')}
          disabled={busy}
          variant="ghost"
        />
        <Text style={[type.caption, { color: colors.warning }]}>
          {t('settings.importWarning')}
        </Text>
      </Card>

      <SectionTitle>{t('settings.about')}</SectionTitle>
      <Card>
        <Text style={[type.body, { fontWeight: '600', marginBottom: 4 }]}>
          {t('settings.aboutPrivacy')}
        </Text>
        <Text style={[type.caption, { lineHeight: 20 }]}>{t('settings.aboutPrivacyBody')}</Text>
        <Text style={[type.caption, { marginTop: spacing.m }]}>
          {t('settings.version')} {Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
      </Card>

      <Modal visible={passphraseMode !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={type.h2}>{t('settings.passphraseTitle')}</Text>
            <Text style={[type.caption, { marginVertical: spacing.s }]}>
              {passphraseMode === 'export'
                ? t('settings.passphraseExport')
                : t('settings.passphraseImport')}
            </Text>
            <TextInput
              style={styles.input}
              value={passphrase}
              onChangeText={setPassphrase}
              secureTextEntry
              autoFocus
              autoCapitalize="none"
            />
            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalButton}
                onPress={() => {
                  setPassphraseMode(null);
                  setPassphrase('');
                }}
              >
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>
                  {t('settings.cancel')}
                </Text>
              </Pressable>
              <Pressable style={styles.modalButton} onPress={confirmPassphrase}>
                <Text style={{ color: colors.accent, fontWeight: '700' }}>
                  {t('settings.continue')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.m, paddingBottom: spacing.xl },
  title: { ...type.title, marginBottom: spacing.m },
  langRow: { flexDirection: 'row', gap: spacing.s },
  langChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.s,
    paddingVertical: 8,
    alignItems: 'center',
  },
  langChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  langLabel: { fontSize: 14, color: colors.text },
  langLabelActive: { color: '#FFF', fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.l,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.l,
    padding: spacing.l,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.s,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.l,
    marginTop: spacing.m,
  },
  modalButton: { paddingVertical: 8, paddingHorizontal: 4 },
});
