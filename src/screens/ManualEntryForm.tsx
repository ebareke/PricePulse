import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PrimaryButton } from '../components/ui';
import { colors, radii, spacing, type } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state/AppContext';
import { CATEGORY_KEYS, suggestCategory, type CategoryKey } from '../domain/categories';
import { parsePriceInput } from '../domain/currency';
import { findBestMatch, type MatchResult } from '../domain/matching';
import {
  addPurchase,
  getOrCreateProduct,
  getOrCreateStore,
  listProducts,
  listStores,
} from '../db/repositories';
import type { Product, Store } from '../domain/types';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function ManualEntryForm() {
  const { locale, notifyDataChanged } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryKey>('other');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [suggestion, setSuggestion] = useState<MatchResult | null>(null);

  useEffect(() => {
    listProducts().then(setProducts);
    listStores().then(setStores);
  }, []);

  // Live fuzzy suggestion + category auto-fill while typing the product name.
  useEffect(() => {
    if (name.trim().length < 3) {
      setSuggestion(null);
      return;
    }
    setSuggestion(findBestMatch(name, products));
    if (!categoryTouched) setCategory(suggestCategory(name));
  }, [name, products, categoryTouched]);

  async function save() {
    const priceCents = parsePriceInput(price);
    const qty = Number(quantity.replace(',', '.')) || 1;
    if (!name.trim() || !storeName.trim() || !price.trim()) {
      Alert.alert(t('common.error'), t('manual.missingFields'));
      return;
    }
    if (priceCents === null || priceCents === 0) {
      Alert.alert(t('common.error'), t('manual.invalidPrice'));
      return;
    }
    if (!ISO_DATE.test(date.trim())) {
      Alert.alert(t('common.error'), t('manual.invalidDate'));
      return;
    }

    const productId = await getOrCreateProduct(name, category);
    const storeId = await getOrCreateStore(storeName);
    await addPurchase({
      productId,
      storeId,
      priceCents,
      quantity: qty > 0 ? qty : 1,
      purchasedAt: date.trim(),
      source: 'manual',
    });
    notifyDataChanged();
    setName('');
    setPrice('');
    setQuantity('1');
    setSuggestion(null);
    setCategoryTouched(false);
    setCategory('other');
    listProducts().then(setProducts);
    listStores().then(setStores);
    Alert.alert(t('manual.saved'));
  }

  return (
    <View>
      <Text style={styles.label}>{t('manual.product')}</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={t('manual.productPlaceholder')}
        placeholderTextColor={colors.textMuted}
      />
      {suggestion && suggestion.name.trim() !== name.trim() && (
        <Pressable
          style={styles.suggestion}
          onPress={() => {
            setName(suggestion.name);
            const match = products.find((p) => p.id === suggestion.id);
            if (match) {
              setCategory(match.category as CategoryKey);
              setCategoryTouched(true);
            }
          }}
        >
          <Text style={styles.suggestionText}>
            {t('manual.suggestion', { name: suggestion.name })}{' '}
            <Text style={{ fontWeight: '700' }}>{t('manual.useSuggestion')}</Text>
          </Text>
        </Pressable>
      )}

      <Text style={styles.label}>{t('manual.category')}</Text>
      <View style={styles.chips}>
        {CATEGORY_KEYS.map((key) => (
          <Pressable
            key={key}
            style={[styles.chip, category === key && styles.chipActive]}
            onPress={() => {
              setCategory(key);
              setCategoryTouched(true);
            }}
          >
            <Text style={[styles.chipLabel, category === key && styles.chipLabelActive]}>
              {t(`categories.${key}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>{t('manual.store')}</Text>
      <TextInput
        style={styles.input}
        value={storeName}
        onChangeText={setStoreName}
        placeholder={t('manual.storePlaceholder')}
        placeholderTextColor={colors.textMuted}
      />
      {stores.length > 0 && !storeName && (
        <View style={styles.chips}>
          {stores.slice(0, 6).map((s) => (
            <Pressable key={s.id} style={styles.chip} onPress={() => setStoreName(s.name)}>
              <Text style={styles.chipLabel}>{s.name}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.row}>
        <View style={{ flex: 1, marginRight: spacing.s }}>
          <Text style={styles.label}>{t('manual.price')}</Text>
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            placeholder={locale === 'en' ? '0.00' : '0,00'}
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={{ width: 110 }}>
          <Text style={styles.label}>{t('manual.quantity')}</Text>
          <TextInput
            style={styles.input}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />
        </View>
      </View>

      <Text style={styles.label}>{t('manual.date')}</Text>
      <TextInput
        style={styles.input}
        value={date}
        onChangeText={setDate}
        placeholder="2026-06-11"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
      />

      <PrimaryButton label={t('manual.save')} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...type.caption, marginTop: spacing.s, marginBottom: 4 },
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
  row: { flexDirection: 'row' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipLabel: { fontSize: 13, color: colors.text },
  chipLabelActive: { color: '#FFF', fontWeight: '600' },
  suggestion: {
    backgroundColor: colors.accentSoft,
    borderRadius: radii.s,
    padding: spacing.s,
    marginTop: 6,
  },
  suggestionText: { color: colors.accent, fontSize: 14 },
});
