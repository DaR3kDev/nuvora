import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Spacing, useTheme } from '../theme';
import { Button } from './button';
import { Text } from './text';

/** What to show while there is no data: a spinner, or the error and a way to retry. */
export function LoadStatus({ error, onRetry }: { error?: string; onRetry: () => void }) {
  const theme = useTheme();
  if (!error) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando" />
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <FormError message={error} />
      <Button label="Reintentar" variant="secondary" onPress={onRetry} />
    </View>
  );
}

type Query = {
  data: unknown;
  error: unknown;
  isFetching: boolean;
  refetch: () => unknown;
};

/** Warns that what is on screen may be old, because the last refresh of some query failed. */
export function StaleNotice({ queries }: { queries: Query[] }) {
  const failed = queries.filter(({ data, error }) => data !== undefined && error);
  if (failed.length === 0) return null;
  const fetching = failed.some(({ isFetching }) => isFetching);
  return (
    <View style={styles.stale}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.staleText}>
        No se pudo actualizar. Estos datos pueden estar desactualizados.
      </Text>
      <Button
        label={fetching ? 'Actualizando…' : 'Reintentar'}
        variant="secondary"
        disabled={fetching}
        onPress={() => {
          for (const { refetch } of failed) refetch();
        }}
      />
    </View>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={styles.box}>
      <Text variant="heading" style={styles.center}>
        {title}
      </Text>
      <Text color="textSecondary" style={styles.center}>
        {detail}
      </Text>
    </View>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <Text color="expense" accessibilityRole="alert" accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  box: { paddingVertical: Spacing.five, gap: Spacing.two, alignItems: 'center' },
  stale: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  staleText: { flexGrow: 1, flexShrink: 1, flexBasis: 180 },
  center: { textAlign: 'center' },
});
