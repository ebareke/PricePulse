import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, EmptyState, PrimaryButton } from '../components/ui';
import { colors, radii, spacing, type } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state/AppContext';
import { formatCents, parsePriceInput } from '../domain/currency';
import { suggestCategory } from '../domain/categories';
import { addPurchase, getOrCreateStore, getOrCreateProduct, getProduct } from '../db/repositories';
import type { DraftItem } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ReviewReceipt'>;

interface EditableItem extends DraftItem {
  priceText: string;
  useSuggestion: boolean;
}

export function ReviewReceiptScreen({ route, navigation }: Props) {
  const { parsed } = route.params;
  const { locale, notifyDataChanged } = useApp();
  const [storeName, setStoreName] = useState(parsed.storeName ?? '');
  const [date, setDate] = useState(parsed.date ?? new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<EditableItem[]>(
    parsed.items.map((it) => ({
      ...it,
      priceText: (it.priceCents / 100).toFixed(2),
      useSuggestion: !!it.suggestedProductId,
    })),
  );

  function updateItem(index: number, patch: Partial<EditableItem>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function saveAll() {
    if (!storeName.trim() || items.length === 0) return;
    const storeId = await getOrCreateStore(storeName);
    let saved = 0;
    for (const item of items) {
      const priceCents = parsePriceInput(item.priceText);
      if (priceCents === null || priceCents === 0 || !item.name.trim()) continue;

      let productId: number;
      if (item.useSuggestion && item.suggestedProductId) {
        const existing = await getProduct(item.suggestedProductId);
        productId = existing
          ? existing.id
          : await getOrCreateProduct(item.name, suggestCategory(item.name));
      } else {
        productId = await getOrCreateProduct(item.name, suggestCategory(item.name));
      }

      await addPurchase({
        productId,
        storeId,
        priceCents,
        quantity: item.quantity > 0 ? item.quantity : 1,
        purchasedAt: date,
        source: 'ocr',
      });
      saved++;
    }
    notifyDataChanged();
    Alert.alert(t('review.saved', { count: saved }));
    navigation.goBack();
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Card>
        <Text style={styles.label}>{t('review.store')}</Text>
        <TextInput
          style={styles.input}
          value={storeName}
          onChangeText={setStoreName}
          placeholder={t('review.storePlaceholder')}
          placeholderTextColor={colors.textMuted}
        />
        <Text style={styles.label}>{t('review.date')}</Text>
        <TextInput
          style={styles.input}
          value={date}
          onChangeText={setDate}
          autoCapitalize="none"
        />
        {parsed.totalCents !== null && (
          <Text style={[type.caption, { marginTop: spacing.s }]}>
            Total: {formatCents(parsed.totalCents, locale)}
          </Text>
        )}
      </Card>

      <Text style={[type.h2, { marginBottom: spacing.s }]}>{t('review.detectedItems')}</Text>

      {items.length === 0 ? (
        <EmptyState message={t('review.noItems')} />
      ) : (
        items.map((item, i) => (
          <Card key={`${item.rawText}-${i}`}>
            <View style={styles.itemRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={item.name}
                onChangeText={(v) => updateItem(i, { name: v })}
              />
              <TextInput
                style={[styles.input, styles.priceInput]}
                value={item.priceText}
                onChangeText={(v) => updateItem(i, { priceText: v })}
                keyboardType="decimal-pad"
              />
            </View>
            {item.quantity !== 1 && (
              <Text style={type.caption}>× {item.quantity}</Text>
            )}
            {item.suggestedProductId && (
              <Pressable
                style={[styles.matchBadge, !item.useSuggestion && styles.matchBadgeOff]}
                onPress={() => updateItem(i, { useSuggestion: !item.useSuggestion })}
              >
                <Text
                  style={[
                    styles.matchText,
                    !item.useSuggestion && { color: colors.textMuted },
                  ]}
                >
                  {item.useSuggestion
                    ? t('review.matchedTo', { name: item.suggestedProductName })
                    : t('review.newProduct')}
                </Text>
              </Pressable>
            )}
            <Pressable onPress={() => removeItem(i)}>
              <Text style={styles.remove}>{t('review.removeItem')}</Text>
            </Pressable>
          </Card>
        ))
      )}

      {items.length > 0 && (
        <PrimaryButton
          label={t('review.saveAll', { count: items.length })}
          onPress={saveAll}
          disabled={!storeName.trim()}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.m, paddingBottom: spacing.xl },
  label: { ...type.caption, marginTop: spacing.s, marginBottom: 4 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.s,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: colors.text,
  },
  itemRow: { flexDirection: 'row', gap: spacing.s },
  priceInput: { width: 90, textAlign: 'right' },
  matchBadge: {
    backgroundColor: colors.accentSoft,
    borderRadius: radii.s,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  matchBadgeOff: { backgroundColor: colors.background },
  matchText: { fontSize: 13, color: colors.accent },
  remove: { color: colors.danger, fontSize: 13, marginTop: 8 },
});
