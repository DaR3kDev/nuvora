import { StyleSheet, View } from 'react-native';
import { Landscape, Text } from '~/shared/ui';

/** What the app is for, while there is nothing to show yet. */
export function Presentation() {
  return (
    <>
      <Landscape place="trail" />
      <View style={styles.text}>
        <Text variant="title">Mira cuánto puedes gastar de verdad</Text>
        <Text color="textSecondary">
          Anotas lo que entra y lo que sale, apartas para tus metas y Nuvora te dice cuánto queda
          libre.
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({ text: { gap: 8 } });
