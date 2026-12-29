// First of all: it lets phones call the API with addresses such as "/api/accounts".
import '@expo/metro-runtime';
import { registerRootComponent } from 'expo';

import { defineUpdateTask } from '~/entities/app-update';
import { App } from '~/navigation/app';

// Browsers receive an empty page from the server: there is nothing drawn to reuse.
Object.assign(globalThis, { __EXPO_ROUTER_HYDRATE__: false });

// Android can start the code only for this, without any screen.
defineUpdateTask();

registerRootComponent(App);
