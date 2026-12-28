import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import IconPencil from '@tabler/icons-react-native/IconPencil';
import { useLayoutEffect, useRef } from 'react';

import { IconButton } from '../actions/icon-button';

type Navigation = { setOptions: (options: NativeStackNavigationOptions) => void };
type Header = {
  /** Missing until the record arrives. */
  title: string | undefined;
  editLabel: string;
  /** Omit it for what can no longer change. */
  onEdit?: () => void;
};

/** Puts the name of what a screen shows in its header, with a pencil to change it. */
export function useRecordHeader(navigation: Navigation, { title, editLabel, onEdit }: Header) {
  // The function is another one each time the screen is drawn. The header only needs the last.
  const edit = useRef(onEdit);
  useLayoutEffect(() => {
    edit.current = onEdit;
  });
  const editable = onEdit !== undefined;
  useLayoutEffect(() => {
    if (!title) return;
    navigation.setOptions({
      title,
      headerRight: editable
        ? () => <IconButton label={editLabel} icon={IconPencil} onPress={() => edit.current?.()} />
        : undefined,
    });
  }, [navigation, title, editLabel, editable]);
}
