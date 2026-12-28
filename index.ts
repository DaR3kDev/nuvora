// First of all: it lets phones call the API with addresses such as "/api/accounts".
import '@expo/metro-runtime';
import { registerRootComponent } from 'expo';

import { App } from '~/navigation/app';
import { startReports } from '~/shared/error-reports';

// Browsers receive an empty page from the server: there is nothing drawn to reuse.
Object.assign(globalThis, { __EXPO_ROUTER_HYDRATE__: false });

startReports();
registerRootComponent(App);
