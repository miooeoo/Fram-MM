import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { DeviceProvider } from './src/context/DeviceContext';
import { BusinessProvider } from './src/context/BusinessContext';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DeviceProvider>
          <BusinessProvider>
            <StatusBar style="light" />
            <AppNavigator />
          </BusinessProvider>
        </DeviceProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
