import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Card } from '../components/ui';
import { colors, radii, spacing, type } from '../theme';
import { t, systemDateOrder } from '../i18n';
import { isOcrAvailable, recognizeText } from '../services/ocr';
import { parseReceipt } from '../domain/receiptParser';
import { findBestMatch } from '../domain/matching';
import { listProducts } from '../db/repositories';
import { ManualEntryForm } from './ManualEntryForm';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function AddScreen() {
  const navigation = useNavigation<Nav>();
  const [busy, setBusy] = useState(false);
  const ocrReady = isOcrAvailable();

  async function processImage(uri: string) {
    setBusy(true);
    try {
      const text = await recognizeText(uri);
      const parsed = parseReceipt(text, { dateOrder: systemDateOrder() });
      if (parsed.items.length > 0) {
        // Pre-match items against the existing catalog for the review screen.
        const products = await listProducts();
        for (const item of parsed.items) {
          const match = findBestMatch(item.name, products);
          if (match) {
            item.suggestedProductId = match.id;
            item.suggestedProductName = match.name;
          }
        }
      }
      navigation.navigate('ReviewReceipt', { parsed });
    } catch {
      Alert.alert(t('common.error'), t('add.ocrFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function scanWithCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (!result.canceled && result.assets?.[0]?.uri) {
      await processImage(result.assets[0].uri);
    }
  }

  async function scanFromLibrary() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      await processImage(result.assets[0].uri);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>{t('add.title')}</Text>

      <Card>
        <Text style={type.h2}>{t('add.scanReceipt')}</Text>
        <Text style={[type.caption, { marginTop: 4, marginBottom: spacing.s }]}>
          {ocrReady ? t('add.scanSubtitle') : t('add.ocrUnavailable')}
        </Text>
        {busy ? (
          <View style={styles.busyRow}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[type.body, { marginLeft: spacing.s }]}>{t('add.processing')}</Text>
          </View>
        ) : (
          ocrReady && (
            <View style={styles.scanRow}>
              <Pressable style={styles.scanButton} onPress={scanWithCamera}>
                <Text style={styles.scanButtonLabel}>{t('add.takePhoto')}</Text>
              </Pressable>
              <Pressable style={[styles.scanButton, styles.scanButtonAlt]} onPress={scanFromLibrary}>
                <Text style={[styles.scanButtonLabel, { color: colors.accent }]}>
                  {t('add.fromLibrary')}
                </Text>
              </Pressable>
            </View>
          )
        )}
      </Card>

      <Card>
        <Text style={type.h2}>{t('add.manualEntry')}</Text>
        <Text style={[type.caption, { marginTop: 4, marginBottom: spacing.s }]}>
          {t('add.manualSubtitle')}
        </Text>
        <ManualEntryForm />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.m, paddingBottom: spacing.xl },
  title: { ...type.title, marginBottom: spacing.m },
  scanRow: { flexDirection: 'row', gap: spacing.s },
  scanButton: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radii.m,
    paddingVertical: 12,
    alignItems: 'center',
  },
  scanButtonAlt: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  scanButtonLabel: { color: '#FFF', fontWeight: '600', fontSize: 15 },
  busyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.s },
});
