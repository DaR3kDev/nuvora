import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { RootParams } from '~/shared/navigation';

export const Stack = createNativeStackNavigator<RootParams>();

export type WithId = { params: { id: string } };

// A link to another record opens its own screen. Otherwise it would replace the one being edited.
export const byId = ({ params }: WithId) => params.id;
