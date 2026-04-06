import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { DashboardScreen } from '../screens/service-center/DashboardScreen';
import { WorkOrderListScreen } from '../screens/service-center/WorkOrderListScreen';
import { WorkOrderDetailScreen } from '../screens/service-center/WorkOrderDetailScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { colors } from '../lib/theme';
import api from '../lib/api';

export type ScStackParamList = {
  Dashboard: undefined;
  WorkOrderList: undefined;
  WorkOrderDetail: { id: string };
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<ScStackParamList>();
const Tab = createBottomTabNavigator();

function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.white }, headerTintColor: colors.green, headerTitleStyle: { fontWeight: '800' } }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="WorkOrderDetail" component={WorkOrderDetailScreen} options={{ title: 'Work Order' }} />
    </Stack.Navigator>
  );
}

function WorkOrderStack() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.white }, headerTintColor: colors.green, headerTitleStyle: { fontWeight: '800' } }}>
      <Stack.Screen name="WorkOrderList" component={WorkOrderListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="WorkOrderDetail" component={WorkOrderDetailScreen} options={{ title: 'Work Order' }} />
    </Stack.Navigator>
  );
}

function TabIcon({ emoji, badge }: { emoji: string; badge?: number }) {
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

export function ServiceCenterTabs() {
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
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.text3,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardStack}
        options={{
          tabBarLabel: 'หน้าหลัก',
          tabBarIcon: ({ }) => <TabIcon emoji="🏠" />,
        }}
      />
      <Tab.Screen
        name="WorkOrderTab"
        component={WorkOrderStack}
        options={{
          tabBarLabel: 'Work Orders',
          tabBarIcon: ({ }) => <TabIcon emoji="🔧" badge={badges?.wo_inbox} />,
        }}
      />
      <Tab.Screen
        name="NotificationsTab"
        component={NotificationsScreen}
        options={{
          tabBarLabel: 'แจ้งเตือน',
          tabBarIcon: ({ }) => <TabIcon emoji="🔔" badge={badges?.unread_messages} />,
        }}
      />
    </Tab.Navigator>
  );
}
