import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import dayjs from 'dayjs';
import api from '../../lib/api';
import { colors, radius } from '../../lib/theme';
import { StatusBadge } from '../../components/StatusBadge';
import type { InspectorStackParamList } from '../../navigation/InspectorTabs';

type Nav = NativeStackNavigationProp<InspectorStackParamList, 'History'>;

type FilterType = 'all' | 'approved' | 'rejected';

export function HistoryScreen() {
  const nav = useNavigation<Nav>();
  const [filter, setFilter] = useState<FilterType>('all');

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['inspector-history', filter],
    queryFn: () => {
      const params = filter !== 'all' ? `?status=${filter}` : '';
      return api.get(`/quotations/history${params}`).then(r => r.data.data);
    },
  });

  const items = data ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>ประวัติการพิจารณา</Text>
        {/* Filter Pills */}
        <View style={styles.filters}>
          {(['all', 'approved', 'rejected'] as FilterType[]).map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.pill, filter === f && styles.pillActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.pillText, filter === f && styles.pillTextActive]}>
                {f === 'all' ? 'ทั้งหมด' : f === 'approved' ? 'อนุมัติ' : 'ปฏิเสธ'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.blue} /></View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyText}>ไม่มีประวัติ</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i: any) => i.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.blue} />}
          renderItem={({ item }: { item: any }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => nav.navigate('QuotationDetail', { id: item.id })}
              activeOpacity={0.75}
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.woNum}>{item.wo_number}</Text>
                  <Text style={styles.plate}>{item.plate_number} · {item.brand}</Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.cardBottom}>
                <Text style={styles.sc}>{item.service_center_name}</Text>
                <Text style={styles.date}>{dayjs(item.reviewed_at ?? item.created_at).format('D MMM YY HH:mm')}</Text>
              </View>
              {item.inspector_notes ? (
                <View style={styles.noteBubble}>
                  <Text style={styles.noteText}>"{item.inspector_notes}"</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.white, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 10 },
  filters: { flexDirection: 'row', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  pillText: { fontSize: 12, fontWeight: '700', color: colors.text2 },
  pillTextActive: { color: '#fff' },
  card: {
    backgroundColor: colors.white, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10, overflow: 'hidden',
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', padding: 14 },
  woNum: { fontSize: 14, fontWeight: '800', color: colors.text, fontFamily: 'Courier' },
  plate: { fontSize: 12, color: colors.text2, marginTop: 2 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 12 },
  sc: { fontSize: 12, color: colors.text2 },
  date: { fontSize: 11, color: colors.text3 },
  noteBubble: { backgroundColor: colors.bg, margin: 12, marginTop: 0, borderRadius: 8, padding: 10 },
  noteText: { fontSize: 12, color: colors.text2, fontStyle: 'italic' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
});
