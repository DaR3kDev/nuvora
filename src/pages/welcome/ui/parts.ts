import type { ComponentType } from 'react';
import { ViewpointScene } from '~/shared/ui';
import { FreeSum, story } from '~/widgets/example-story';
import {
  type ExampleProps,
  LimitExample,
  MovementExample,
  PocketExample,
  StartExample,
} from './examples';
import { CampScene, NightScene, type SceneryProps, SummitScene, TrailScene } from './scenes';

export type Part = {
  title: string;
  detail: string;
  Picture: ComponentType<SceneryProps>;
  Example: ComponentType<ExampleProps>;
};

/** The month of someone, one thing at a time. */
export const parts: Part[] = [
  {
    title: 'Un cuaderno para tus cuentas',
    detail: `Anotas tu dinero y Nuvora hace las sumas. No se conecta con tu banco ni mueve tu dinero. Mira cómo la usa ${story.name}.`,
    Picture: ViewpointScene,
    Example: StartExample,
  },
  {
    title: 'Anotas lo que gastas',
    detail: `${story.name} hizo mercado. Tocó el botón +, escribió cuánto pagó y Nuvora hizo la resta. Lo que te entra se anota igual.`,
    Picture: TrailScene,
    Example: MovementExample,
  },
  {
    title: 'Guardas para lo importante',
    detail: `${story.name} quiere visitar a su hermana. Guarda en una cajita, como en un sobre con nombre. El dinero sigue en su banco.`,
    Picture: CampScene,
    Example: PocketExample,
  },
  {
    title: 'Te avisa antes de pasarte',
    detail: `${story.name} decidió cuánto gastar en mercado al mes. También puedes anotar tus deudas y lo que pagas cada mes.`,
    Picture: NightScene,
    Example: LimitExample,
  },
  {
    title: 'Y sabes cuánto puedes gastar',
    detail: `${story.name} puede gastar esto sin tocar lo del viaje. Es el número grande que verás al abrir Nuvora.`,
    Picture: SummitScene,
    Example: FreeSum,
  },
];
