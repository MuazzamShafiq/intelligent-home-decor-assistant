import { registerRootComponent } from 'expo';

import App from './App';

// [App navigation] Expo starts the React Native screen flow in App.tsx.
// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
