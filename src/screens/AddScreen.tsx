import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Button, Card } from '../components/ui';
import { CameraIcon, ImageIcon } from '../components/icons';
import { colors, spacing, type } from '../theme';
import { t, systemDateOrder } from '../i18n';
import { isOcrAvailable, recognizeText } from '../services/ocr';
import { parseReceipt } from '../domain/receiptParser';
import { findBestMatch } from '../domain/matching';
import { listProducts } from '../db/repositories';
import { ManualEntryForm } from './ManualEntryForm';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Which scan action is in flight, so the spinner appears on that button. */
type ScanSource = 'camera' | 'library';

export function AddScreen() {
  const navigation = useNavigation<Nav>();
  const [busy, setBusy] = useState<ScanSource | null>(null);
  const ocrReady = isOcrAvailable();

  async function processImage(uri: string, source: ScanSource) {
    setBusy(source);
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
      setBusy(null);
    }
  }

  async function scanWithCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (!result.canceled && result.assets?.[0]?.uri) {
      await processImage(result.assets[0].uri, 'camera');
    }
  }

  async function scanFromLibrary() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      await processImage(result.assets[0].uri, 'library');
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
        {ocrReady && (
          <View>
            {/* Both buttons stay mounted while OCR runs: the spinner marks
                which one is working, and the other is disabled rather than
                removed, so the card does not change height mid-action. */}
            <Button
              label={t('add.takePhoto')}
              onPress={scanWithCamera}
              icon={<CameraIcon />}
              loading={busy === 'camera'}
              disabled={busy !== null}
            />
            <Button
              label={t('add.fromLibrary')}
              onPress={scanFromLibrary}
              icon={<ImageIcon />}
              variant="ghost"
              loading={busy === 'library'}
              disabled={busy !== null}
            />
            {busy !== null && (
              <Text style={[type.caption, styles.busyNote]}>{t('add.processing')}</Text>
            )}
          </View>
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
  busyNote: { textAlign: 'center', marginTop: spacing.xs },
});
