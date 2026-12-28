import { View } from 'react-native';

import { parts } from './parts';

/** Where the user is among the sections. */
export function Steps({ current }: { current: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`Sección ${current + 1} de ${parts.length}`}
      className="flex-row justify-center gap-1.5 py-1"
    >
      {parts.map(({ title }, index) => (
        <View
          key={title}
          className={`h-2 rounded-full ${index === current ? 'w-6 bg-foreground' : 'w-2 bg-border'}`}
        />
      ))}
    </View>
  );
}
