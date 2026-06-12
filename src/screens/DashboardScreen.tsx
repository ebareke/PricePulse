import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card, EmptyState, SectionTitle } from '../components/ui';
import { PriceChart } from '../components/PriceChart';
import { colors, spacing, type } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state/AppContext';
import { formatCents, formatPct } from '../domain/currency';
import {
  listRecentPurchases,
  monthlyProductAverages,
  monthlySpend,
  spendByCategory,
} from '../db/repositories';
import {
  computeInflationSeries,
  latestMomPct,
  totalInflationPct,
} from '../domain/inflation';
import type { InflationPoint, PurchaseRow } from '../domain/types';

interface DashboardData {
  thisMonthCents: number;
  lastMonthCents: number | null;
  inflation: InflationPoint[];
  categories: { category: string; totalCents: number }[];
  recent: PurchaseRow[];
}

export function DashboardScreen() {
  const { locale, dataVersion } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);

  const load = useCallback(async () => {
    const now = new Date().toISOString().slice(0, 7);
    const spend = await monthlySpend();
    const thisMonth = spend.find((s) => s.month === now)?.totalCents ?? 0;
    const prevKey = previousMonth(now);
    const lastMonth = spend.find((s) => s.month === prevKey)?.totalCents ?? null;
    const averages = await monthlyProductAverages();
    const inflation = computeInflationSeries(averages);
    const categories = (await spendByCategory(now)).slice(0, 5);
    const recent = await listRecentPurchases(8);
    setData({ thisMonthCents: thisMonth, lastMonthCents: lastMonth, inflation, categories, recent });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion]),
  );

  if (!data) return <View style={styles.container} />;

  const hasAny = data.recent.length > 0;
  const spendDeltaPct =
    data.lastMonthCents && data.lastMonthCents > 0
      ? ((data.thisMonthCents - data.lastMonthCents) / data.lastMonthCents) * 100
      : null;
  const total = totalInflationPct(data.inflation);
  const mom = latestMomPct(data.inflation);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{t('home.title')}</Text>

      {!hasAny ? (
        <EmptyState message={t('home.empty')} />
      ) : (
        <>
          <Card>
            <Text style={type.caption}>{t('home.monthSpend')}</Text>
            <Text style={type.big}>{formatCents(data.thisMonthCents, locale)}</Text>
            {spendDeltaPct !== null && (
              <Text style={[type.caption, { color: spendDeltaPct > 0 ? colors.up : colors.down }]}>
                {formatPct(spendDeltaPct, locale)} {t('home.vsLastMonth')}
              </Text>
            )}
          </Card>

          <SectionTitle>{t('home.inflation')}</SectionTitle>
          <Card>
            {data.inflation.length >= 2 ? (
              <>
                <View style={styles.inflationRow}>
                  {total !== null && (
                    <View style={styles.inflationCell}>
                      <Text style={[styles.inflationValue, { color: total > 0 ? colors.up : colors.down }]}>
                        {formatPct(total, locale)}
                      </Text>
                      <Text style={type.caption}>{t('home.sinceStart')}</Text>
                    </View>
                  )}
                  {mom !== null && (
                    <View style={styles.inflationCell}>
                      <Text style={[styles.inflationValue, { color: mom > 0 ? colors.up : colors.down }]}>
                        {formatPct(mom, locale)}
                      </Text>
                      <Text style={type.caption}>{t('home.lastMonth')}</Text>
                    </View>
                  )}
                </View>
                <PriceChart
                  points={data.inflation.map((p) => ({ date: p.month, value: p.index }))}
                  mode="index"
                  locale={locale}
                />
                <Text style={type.caption}>{t('home.inflationHint')}</Text>
              </>
            ) : (
              <Text style={type.caption}>{t('home.notEnoughData')}</Text>
            )}
          </Card>

          {data.categories.length > 0 && (
            <>
              <SectionTitle>{t('home.topCategories')}</SectionTitle>
              <Card>
                {data.categories.map((c) => (
                  <View key={c.category} style={styles.row}>
                    <Text style={type.body}>{t(`categories.${c.category}`)}</Text>
                    <Text style={[type.body, { fontWeight: '600' }]}>
                      {formatCents(c.totalCents, locale)}
                    </Text>
                  </View>
                ))}
              </Card>
            </>
          )}

          <SectionTitle>{t('home.recentPurchases')}</SectionTitle>
          <Card>
            {data.recent.map((p) => (
              <View key={p.id} style={styles.row}>
                <View style={{ flex: 1, paddingRight: spacing.s }}>
                  <Text style={type.body} numberOfLines={1}>
                    {p.productName}
                  </Text>
                  <Text style={type.caption}>
                    {p.storeName} · {p.purchasedAt.slice(0, 10)}
                  </Text>
                </View>
                <Text style={[type.body, { fontWeight: '600' }]}>
                  {formatCents(p.priceCents, locale)}
                </Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

function previousMonth(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return d.toISOString().slice(0, 7);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.m, paddingBottom: spacing.xl },
  title: { ...type.title, marginBottom: spacing.m },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  inflationRow: { flexDirection: 'row', marginBottom: spacing.s },
  inflationCell: { flex: 1 },
  inflationValue: { fontSize: 24, fontWeight: '700' },
});
