import { View } from 'react-native';

/** The outline of what is on its way: a figure and some rows, some rows alone, or the fields of a form. */
export function Skeleton({ shape }: { shape: 'list' | 'form' | 'rows' }) {
  if (shape === 'form') {
    return (
      <View className="gap-7">
        {['a', 'b', 'c'].map((field) => (
          <View key={field} className="gap-2">
            <View className="h-4 w-24 rounded-md bg-popover" />
            <View className="h-12 rounded-xl bg-popover" />
          </View>
        ))}
      </View>
    );
  }
  if (shape === 'rows') {
    return (
      <View className="gap-4">
        {['w-24', 'w-32'].map((width) => (
          <View key={width} className="h-11 flex-row items-center justify-between">
            <View className={`h-4 rounded-md bg-popover ${width}`} />
            <View className="h-4 w-20 rounded-md bg-popover" />
          </View>
        ))}
      </View>
    );
  }
  return (
    <View className="gap-8">
      <View className="gap-2">
        <View className="h-4 w-32 rounded-md bg-popover" />
        <View className="h-11 w-52 rounded-xl bg-popover" />
      </View>
      <View className="rounded-2xl bg-popover py-1">
        {['w-32', 'w-24', 'w-36', 'w-28'].map((width) => (
          <View key={width} className="h-14 flex-row items-center gap-3 px-4">
            <View className="size-6 rounded-md bg-secondary" />
            <View className={`h-4 rounded-md bg-secondary ${width}`} />
            <View className="ml-auto h-4 w-16 rounded-md bg-secondary" />
          </View>
        ))}
      </View>
    </View>
  );
}
