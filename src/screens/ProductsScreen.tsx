import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyState } from '../components/ui';
import { colors, radii, spacing, type } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state/AppContext';
import { formatCents } from '../domain/currency';
import { getDb } from '../db/database';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface ProductListRow {
  id: number;
  name: string;
  category: string;
  purchase_count: number;
  last_price: number | null;
  last_date: string | null;
}

export function ProductsScreen() {
  const navigation = useNavigation<Nav>();
  const { locale, dataVersion } = useApp();
  const [rows, setRows] = useState<ProductListRow[]>([]);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const db = await getDb();
    const result = await db.getAllAsync<ProductListRow>(`
      SELECT pr.id, pr.name, pr.category,
             COUNT(pu.id) AS purchase_count,
             (SELECT price_cents FROM purchases p2
              WHERE p2.product_id = pr.id
              ORDER BY p2.purchased_at DESC, p2.id DESC LIMIT 1) AS last_price,
             MAX(pu.purchased_at) AS last_date
      FROM products pr
      LEFT JOIN purchases pu ON pu.product_id = pr.id
      GROUP BY pr.id
      ORDER BY last_date DESC NULLS LAST, pr.name COLLATE NOCASE
    `);
    setRows(result);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion]),
  );

  const filtered = query.trim()
    ? rows.filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()))
    : rows;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('products.title')}</Text>
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder={t('products.searchPlaceholder')}
        placeholderTextColor={colors.textMuted}
      />
      {filtered.length === 0 ? (
        <EmptyState message={t('products.empty')} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
            >
              <View style={{ flex: 1, paddingRight: spacing.s }}>
                <Text style={type.body} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={type.caption}>
                  {t(`categories.${item.category}`)} ·{' '}
                  {t('products.purchases', { count: item.purchase_count })}
                </Text>
              </View>
              {item.last_price !== null && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[type.body, { fontWeight: '600' }]}>
                    {formatCents(item.last_price, locale)}
                  </Text>
                  {item.last_date && (
                    <Text style={type.caption}>{item.last_date.slice(0, 10)}</Text>
                  )}
                </View>
              )}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.m },
  title: { ...type.title, marginBottom: spacing.m },
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.m,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.m,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.m,
    padding: spacing.m,
    marginBottom: spacing.s,
  },
});
