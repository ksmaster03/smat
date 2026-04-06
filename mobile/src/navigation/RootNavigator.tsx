import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { InspectorTabs } from './InspectorTabs';
import { ServiceCenterTabs } from './ServiceCenterTabs';
import { colors } from '../lib/theme';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.blue} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : user.role === 'inspector' ? (
          <Stack.Screen name="InspectorApp" component={InspectorTabs} />
        ) : (
          // service_center, cs_officer, payment, admin → Service Center view
          <Stack.Screen name="ServiceCenterApp" component={ServiceCenterTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
