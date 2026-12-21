import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, SectionTitle } from '../components/ui';
import { TrashIcon } from '../components/icons';
import { PriceChart } from '../components/PriceChart';
import { colors, spacing, type } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state/AppContext';
import { formatCents } from '../domain/currency';
import {
  deleteProduct,
  getProduct,
  latestPriceByStore,
  listPurchasesForProduct,
  priceHistory,
} from '../db/repositories';
import { predictPrice, type Prediction } from '../domain/prediction';
import { recommendStore, type StoreRecommendation } from '../domain/recommendation';
import type { PricePoint, Product, PurchaseRow, StorePrice } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;

/** Below this R², the forecast is shown as "uncertain". */
const R2_CONFIDENT = 0.3;

export function ProductDetailScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const { locale, notifyDataChanged } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<PricePoint[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [storePrices, setStorePrices] = useState<StorePrice[]>([]);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [recommendation, setRecommendation] = useState<StoreRecommendation | null>(null);

  const load = useCallback(async () => {
    const p = await getProduct(productId);
    if (!p) {
      navigation.goBack();
      return;
    }
    setProduct(p);
    const h = await priceHistory(productId);
    setHistory(h);
    setPurchases(await listPurchasesForProduct(productId));
    const byStore = await latestPriceByStore(productId);
    setStorePrices(byStore);
    setPrediction(predictPrice(h));
    setRecommendation(recommendStore(byStore));
  }, [productId, navigation]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!product) return <View style={styles.container} />;

  function confirmDelete() {
    Alert.alert(t('productDetail.deleteConfirmTitle'), t('productDetail.deleteConfirmBody'), [
      { text: t('productDetail.cancel'), style: 'cancel' },
      {
        text: t('productDetail.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteProduct(productId);
          notifyDataChanged();
          navigation.goBack();
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{product.name}</Text>
      <Text style={[type.caption, { marginBottom: spacing.m }]}>
        {t(`categories.${product.category}`)}
      </Text>

      <SectionTitle>{t('productDetail.history')}</SectionTitle>
      <Card>
        <PriceChart
          points={history.map((h) => ({ date: h.date, value: h.priceCents }))}
          mode="cents"
          locale={locale}
        />
      </Card>

      {recommendation && (
        <>
          <SectionTitle>{t('productDetail.bestStore')}</SectionTitle>
          <Card style={{ backgroundColor: colors.accentSoft, borderColor: colors.accent }}>
            <Text style={[type.h2, { color: colors.accent }]}>{recommendation.storeName}</Text>
            <Text style={type.body}>
              {formatCents(recommendation.priceCents, locale)} ·{' '}
              {recommendation.date.slice(0, 10)}
            </Text>
            {recommendation.savingCents > 0 && (
              <Text style={[type.caption, { color: colors.accent, marginTop: 4 }]}>
                {t('productDetail.saving', {
                  amount: formatCents(recommendation.savingCents, locale),
                })}
              </Text>
            )}
            <Text style={[type.caption, { marginTop: 4 }]}>
              {t('productDetail.bestStoreHint')}
            </Text>
          </Card>
        </>
      )}

      <SectionTitle>{t('productDetail.prediction')}</SectionTitle>
      <Card>
        {prediction ? (
          <>
            <Text style={type.big}>{formatCents(prediction.predictedCents, locale)}</Text>
            <Text style={type.caption}>
              {prediction.r2 < R2_CONFIDENT
                ? t('productDetail.predictionUncertain')
                : t('productDetail.trend', {
                    amount: formatCents(prediction.trendCentsPer30d, locale),
                  })}
            </Text>
          </>
        ) : (
          <Text style={type.caption}>{t('productDetail.notEnoughPoints')}</Text>
        )}
      </Card>

      {storePrices.length > 0 && (
        <>
          <SectionTitle>{t('productDetail.byStore')}</SectionTitle>
          <Card>
            {storePrices
              .slice()
              .sort((a, b) => a.priceCents - b.priceCents)
              .map((sp) => (
                <View key={sp.storeId} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.body}>{sp.storeName}</Text>
                    <Text style={type.caption}>{sp.date.slice(0, 10)}</Text>
                  </View>
                  <Text style={[type.body, { fontWeight: '600' }]}>
                    {formatCents(sp.priceCents, locale)}
                  </Text>
                </View>
              ))}
          </Card>
        </>
      )}

      <SectionTitle>{t('productDetail.purchases')}</SectionTitle>
      <Card>
        {purchases
          .slice()
          .reverse()
          .map((p) => (
            <View key={p.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={type.body}>{p.storeName}</Text>
                <Text style={type.caption}>
                  {p.purchasedAt.slice(0, 10)}
                  {p.quantity !== 1 ? ` · ×${p.quantity}` : ''}
                </Text>
              </View>
              <Text style={[type.body, { fontWeight: '600' }]}>
                {formatCents(p.priceCents, locale)}
              </Text>
            </View>
          ))}
      </Card>

      <Button
        label={t('productDetail.deleteProduct')}
        onPress={confirmDelete}
        variant="danger"
        icon={<TrashIcon />}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.m, paddingBottom: spacing.xl },
  title: { ...type.title },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
});
