import { shortcuts, toggleShortcut, usePreferences } from '~/shared/preferences';
import { Icon, MultiChoices } from '~/shared/ui';

import { shortcutLooks } from '../../model/shortcuts';

const options = shortcuts.map((value) => {
  const { label, icon } = shortcutLooks[value];
  return { value, label, icon: <Icon icon={icon} size={20} color="textSecondary" /> };
});

/** Any of them. They appear in the order they are turned on. */
export function ShortcutsSetting() {
  const chosen = usePreferences((preferences) => preferences.shortcuts);
  return (
    <MultiChoices
      label="Accesos directos"
      options={options}
      values={chosen}
      onToggle={toggleShortcut}
    />
  );
}
