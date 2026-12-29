import IconDeviceDesktop from '@tabler/icons-react-native/IconDeviceDesktop';
import IconDeviceMobile from '@tabler/icons-react-native/IconDeviceMobile';

import { closeDevice, type Device } from '~/entities/session';
import { formatDayOfMonth, toDay } from '~/shared/lib';
import { Button, Icon, List, ListRow, RowIcon, Section, toast, usePending } from '~/shared/ui';

/**
 * The day it signed in and the last one it was used, if it is another. Without the year: a session
 * that is not used ends in a week.
 */
function detailOf({ since, lastUsed }: Device) {
  const [first, last] = [since, lastUsed].map((time) => {
    const day = toDay(new Date(time));
    return formatDayOfMonth(day, day);
  });
  return first === last ? `Desde el ${first}` : `Desde el ${first}\nUsado el ${last}`;
}

/** Where they are signed in, with a way to leave each one. */
export function DeviceList({ devices }: { devices: Device[] }) {
  const [pending, run] = usePending();
  const others = devices.filter(({ current }) => !current);

  const close = (id: string | null) =>
    run(async () => {
      await closeDevice(id);
      toast.success(id === null ? 'Las demás sesiones se cerraron' : 'Sesión cerrada');
    });

  const row = (device: Device) => (
    <ListRow
      key={device.id}
      title={device.name}
      detail={detailOf(device)}
      leading={
        <RowIcon>
          <Icon icon={device.isApp ? IconDeviceMobile : IconDeviceDesktop} color="textSecondary" />
        </RowIcon>
      }
      trailing={
        !device.current && (
          <Button
            label="Cerrar"
            variant="quiet"
            disabled={pending}
            onPress={() => close(device.id)}
          />
        )
      }
    />
  );

  return (
    <>
      <Section title="Este dispositivo">
        <List>{devices.filter(({ current }) => current).map(row)}</List>
      </Section>
      {others.length > 0 && (
        <Section title="Otros dispositivos">
          <List>{others.map(row)}</List>
          {others.length > 1 && (
            <Button
              label="Cerrar todas las demás"
              variant="secondary"
              disabled={pending}
              onPress={() => close(null)}
            />
          )}
        </Section>
      )}
    </>
  );
}
