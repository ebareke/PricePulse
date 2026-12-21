import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Button } from '../components/ui';
import { LockIcon } from '../components/icons';
import { colors, spacing, type } from '../theme';
import { t } from '../i18n';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [failed, setFailed] = useState(false);

  const authenticate = useCallback(async () => {
    setFailed(false);
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: t('lock.prompt'),
    });
    if (result.success) {
      onUnlock();
    } else {
      setFailed(true);
    }
  }, [onUnlock]);

  // Prompt immediately on mount.
  useEffect(() => {
    authenticate();
  }, [authenticate]);

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>PricePulse</Text>
      <Text style={[type.body, { marginBottom: spacing.l }]}>{t('lock.title')}</Text>
      {failed && (
        <Text style={[type.caption, { color: colors.danger, marginBottom: spacing.s }]}>
          {t('lock.failed')}
        </Text>
      )}
      <View style={{ width: '70%' }}>
        <Button label={t('lock.unlock')} onPress={authenticate} icon={<LockIcon />} size="lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.l,
  },
  logo: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.accent,
    marginBottom: spacing.s,
  },
});
