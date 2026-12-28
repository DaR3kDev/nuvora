import { MAX_HOME_TITLE, setPreferences, usePreferences } from '~/shared/preferences';
import { TextField } from '~/shared/ui';

export function HomeTitleSetting() {
  const homeTitle = usePreferences((preferences) => preferences.homeTitle);
  return (
    <TextField
      label="Título de Inicio"
      placeholder="Nuvora"
      hint="Ponle el nombre que quieras, como «Mi casa» o «Viaje 2027»"
      value={homeTitle}
      onChangeText={(next) => setPreferences({ homeTitle: next })}
      maxLength={MAX_HOME_TITLE}
      returnKeyType="done"
    />
  );
}
