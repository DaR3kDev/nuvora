import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig } from 'react-native-reanimated';
import { MaxContentWidth, Spacing } from '../../theme';
import { Button } from '../actions/button';
import { Appear } from '../motion';
import { Text } from '../text/text';
import { Skeleton } from './skeleton';

/** A quick answer never shows the outline. */
const afterAMoment = FadeIn.delay(250).duration(200);

type LoadProps = {
  error?: string;
  onRetry: () => void;
  /** What is on its way. */
  shape?: 'list' | 'form' | 'rows';
};

/** What to show while there is no data: its outline, or the error and a way to retry. */
export function LoadStatus({ error, onRetry, shape = 'list' }: LoadProps) {
  if (!error) {
    return (
      <LayoutAnimationConfig skipEntering={false}>
        <Animated.View entering={afterAMoment} accessible accessibilityLabel="Cargando" aria-busy>
          <Skeleton shape={shape} />
        </Animated.View>
      </LayoutAnimationConfig>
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

type LoadQueriesProps = Pick<LoadProps, 'shape'> & {
  /** `false` for one that this time is not needed. */
  queries: (Query | false)[];
};

/** `LoadStatus` for a screen that needs the answer of several queries. */
export function LoadQueries({ queries, shape }: LoadQueriesProps) {
  const needed = queries.filter((query) => query !== false);
  const failed = needed.find(({ data, error }) => data === undefined && error);
  return (
    <LoadStatus
      shape={shape}
      error={(failed?.error as Error | undefined)?.message}
      onRetry={() => {
        for (const { refetch } of needed) refetch();
      }}
    />
  );
}

/** Warns that what is on screen may be old, because the last refresh of some query failed. */
export function StaleNotice({ queries }: { queries: Query[] }) {
  const failed = queries.filter(({ data, error }) => data !== undefined && error);
  if (failed.length === 0) return null;
  const fetching = failed.some(({ isFetching }) => isFetching);
  return (
    <Appear>
      <View className="flex-row flex-wrap items-center gap-3 rounded-2xl bg-popover p-4">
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
    </Appear>
  );
}

type EmptyProps = {
  title: string;
  detail: string;
  /** What will be here. */
  picture?: ReactNode;
  /** The way to stop being empty. */
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ title, detail, picture, action }: EmptyProps) {
  return (
    <View className="gap-5 py-4" style={styles.empty}>
      {picture}
      <View className="gap-1">
        <Text variant="heading">{title}</Text>
        <Text color="textSecondary">{detail}</Text>
      </View>
      {action && <Button {...action} />}
    </View>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <Appear>
      <Text color="expense" accessibilityRole="alert" accessibilityLiveRegion="polite">
        {message}
      </Text>
    </Appear>
  );
}

const styles = StyleSheet.create({
  box: { paddingVertical: Spacing.five, gap: Spacing.two, alignItems: 'center' },
  // Its picture would be cut, and its button too long, across a wide window.
  empty: { width: '100%', maxWidth: MaxContentWidth - 40 },
  staleText: { flexGrow: 1, flexShrink: 1, flexBasis: 180 },
});
