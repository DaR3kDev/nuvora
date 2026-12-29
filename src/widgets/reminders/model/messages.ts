import type { Notice } from '~/shared/notifications';

type Message = Pick<Notice, 'title' | 'body'>;

/** One after another, so that the notice is never the same as the one before. */
const everyDay: Message[] = [
  { title: '¿Qué gastaste hoy?', body: 'Anótalo ahora, mientras lo recuerdas.' },
  { title: 'Un momento para tus cuentas', body: '¿Café, bus, mercado? Lo pequeño también cuenta.' },
  { title: 'El conejo pregunta', body: '¿Compraste algo hoy? Anótalo antes de que se te olvide.' },
  { title: 'Que no se te escape un gasto', body: 'Piensa en lo que pagaste hoy y anótalo.' },
  { title: 'Paso a paso se llega a la cima', body: 'Anota lo de hoy y sigue tu camino.' },
  { title: '¿Te entró dinero hoy?', body: 'Anótalo también, para que tus cuentas cuadren.' },
  { title: 'Tu yo de fin de mes te lo agradece', body: 'Anota lo de hoy y sabrás en qué se fue.' },
];

const waiting: ((days: number) => Message)[] = [
  (days) => ({
    title: `Hace ${days} días no pasas por aquí`,
    body: 'Anota solo lo grande. Con eso basta para retomar.',
  }),
  () => ({
    title: 'El conejo te espera en el camino',
    body: 'En unos minutos quedas al día.',
  }),
  () => ({ title: '¿Nos ponemos al día?', body: 'Empieza por lo último que recuerdes.' }),
];

const asleep: Message[] = [
  {
    title: 'El conejo se quedó dormido',
    body: 'Tus cuentas siguen donde las dejaste. Vuelve cuando quieras.',
  },
  { title: 'Tus cuentas te extrañan', body: 'Anota el último gasto que recuerdes y retoma.' },
];

const WAITING_FROM = 2;
const ASLEEP_FROM = 5;

/** What to say after some days without opening the app. `turn` changes with each notice. */
export function dailyMessage(days: number, turn: number): Omit<Notice, 'path'> {
  if (days >= ASLEEP_FROM) return { ...asleep[turn % asleep.length], face: 'asleep' };
  if (days >= WAITING_FROM) return { ...waiting[turn % waiting.length](days), face: 'waiting' };
  return { ...everyDay[turn % everyDay.length], face: 'hello' };
}

export const streakMessage = (days: number): Omit<Notice, 'path'> => ({
  title: `No pierdas tu racha de ${days} días`,
  body: 'Anota algo de hoy. Si no gastaste, dilo en Inicio y también cuenta.',
  face: 'waiting',
});
