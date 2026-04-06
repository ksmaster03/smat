import React from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import api from '../lib/api';
import { colors, radius } from '../lib/theme';

interface Notification {
  id: string; title: string; body: string; is_read: boolean;
  entity_type: string | null; entity_id: string | null; created_at: string;
}

const ICON: Record<string, string> = {
  quotation: '📋', work_order: '🔧', billing: '💳', default: '🔔',
};

export function NotificationsScreen() {
  const qc = useQueryClient();

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications').then(r => r.data.data as Notification[]),
  });

  const readAllMutation = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const readOneMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const items = data ?? [];
  const unread = items.filter(n => !n.is_read).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>การแจ้งเตือน</Text>
          {unread > 0 && <Text style={styles.subtitle}>{unread} ยังไม่ได้อ่าน</Text>}
        </View>
        {unread > 0 && (
          <TouchableOpacity style={styles.readAllBtn} onPress={() => readAllMutation.mutate()}>
            <Text style={styles.readAllText}>อ่านทั้งหมด</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.blue} /></View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🔕</Text>
          <Text style={styles.emptyText}>ไม่มีการแจ้งเตือน</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={n => n.id}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.blue} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.item, !item.is_read && styles.itemUnread]}
              onPress={() => { if (!item.is_read) readOneMutation.mutate(item.id); }}
              activeOpacity={0.75}
            >
              <Text style={styles.icon}>{ICON[item.entity_type ?? 'default'] ?? ICON.default}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.nTitle, !item.is_read && { color: colors.text }]}>{item.title}</Text>
                <Text style={styles.nBody} numberOfLines={2}>{item.body}</Text>
                <Text style={styles.nTime}>{dayjs(item.created_at).format('D MMM HH:mm')}</Text>
              </View>
              {!item.is_read && <View style={styles.dot} />}
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.white, paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 11, color: colors.orange, marginTop: 1, fontWeight: '700' },
  readAllBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.blueLt, borderWidth: 1, borderColor: colors.blue },
  readAllText: { fontSize: 12, fontWeight: '700', color: colors.blue },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
  item: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, backgroundColor: colors.white, gap: 12 },
  itemUnread: { backgroundColor: colors.blueLt },
  icon: { fontSize: 22, marginTop: 2 },
  nTitle: { fontSize: 13, fontWeight: '700', color: colors.text2, marginBottom: 2 },
  nBody: { fontSize: 12, color: colors.text2, lineHeight: 18 },
  nTime: { fontSize: 10, color: colors.text3, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue, marginTop: 6 },
  sep: { height: 1, backgroundColor: colors.border },
});
