import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { QueueScreen } from '../screens/inspector/QueueScreen';
import { HistoryScreen } from '../screens/inspector/HistoryScreen';
import { QuotationDetailScreen } from '../screens/inspector/QuotationDetailScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { colors } from '../lib/theme';
import api from '../lib/api';

export type InspectorStackParamList = {
  Queue: undefined;
  QuotationDetail: { id: string };
  History: undefined;
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<InspectorStackParamList>();
const Tab = createBottomTabNavigator();

function QueueStack() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.white }, headerTintColor: colors.blue, headerTitleStyle: { fontWeight: '800' } }}>
      <Stack.Screen name="Queue" component={QueueScreen} options={{ headerShown: false }} />
      <Stack.Screen name="QuotationDetail" component={QuotationDetailScreen} options={{ title: 'ใบเสนอราคา' }} />
    </Stack.Navigator>
  );
}

function HistoryStack() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.white }, headerTintColor: colors.blue, headerTitleStyle: { fontWeight: '800' } }}>
      <Stack.Screen name="History" component={HistoryScreen} options={{ headerShown: false }} />
      <Stack.Screen name="QuotationDetail" component={QuotationDetailScreen} options={{ title: 'ใบเสนอราคา' }} />
    </Stack.Navigator>
  );
}

function TabIcon({ emoji, label, focused, badge }: { emoji: string; label: string; focused: boolean; badge?: number }) {
  return (
    <>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      {badge ? (
        <Text style={{ position: 'absolute', top: -4, right: -8, backgroundColor: colors.red, color: '#fff', fontSize: 9, fontWeight: '800', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 8, overflow: 'hidden' }}>
          {badge > 99 ? '99+' : badge}
        </Text>
      ) : null}
    </>
  );
}

export function InspectorTabs() {
  const { data: badges } = useQuery({
    queryKey: ['badges'],
    queryFn: () => api.get('/badges').then(r => r.data.data),
    refetchInterval: 30_000,
  });

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border, paddingBottom: 4 },
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.text3,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="QueueTab"
        component={QueueStack}
        options={{
          tabBarLabel: 'คิวรออนุมัติ',
          tabBarIcon: ({ focused }) => <TabIcon emoji="📋" label="คิว" focused={focused} badge={badges?.pending_qt} />,
        }}
      />
      <Tab.Screen
        name="HistoryTab"
        component={HistoryStack}
        options={{
          tabBarLabel: 'ประวัติ',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🕐" label="ประวัติ" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="NotificationsTab"
        component={NotificationsScreen}
        options={{
          tabBarLabel: 'แจ้งเตือน',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🔔" label="แจ้งเตือน" focused={focused} badge={badges?.unread_messages} />,
        }}
      />
    </Tab.Navigator>
  );
}
