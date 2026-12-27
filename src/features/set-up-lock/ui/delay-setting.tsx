import { type LockDelay, lockDelays, updateLock } from '~/entities/app-lock';
import { Choices, Field } from '~/shared/ui';

const options = lockDelays.map((minutes) => ({
  value: String(minutes),
  label: minutes === 0 ? 'Al salir' : `${minutes} min`,
}));

export function DelaySetting({ delay }: { delay: LockDelay }) {
  return (
    <Field
      label="Bloquear después de salir"
      hint="Al cerrar la app por completo siempre se bloquea."
    >
      <Choices
        label="Bloquear después de salir"
        options={options}
        value={String(delay)}
        onChange={(value) => updateLock({ delay: Number(value) as LockDelay })}
      />
    </Field>
  );
}
