import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import dayjs from 'dayjs';
import api from '../../lib/api';
import { colors, radius } from '../../lib/theme';
import { StatusBadge } from '../../components/StatusBadge';
import type { ScStackParamList } from '../../navigation/ServiceCenterTabs';

type Nav = NativeStackNavigationProp<ScStackParamList, 'WorkOrderList'>;

const STATUS_FILTERS = [
  { key: '', label: 'ทั้งหมด' },
  { key: 'pending_inspection', label: 'รอตรวจ' },
  { key: 'in_service', label: 'ซ่อม' },
  { key: 'waiting_parts', label: 'รอชิ้นส่วน' },
  { key: 'completed', label: 'เสร็จ' },
];

export function WorkOrderListScreen() {
  const nav = useNavigation<Nav>();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['sc-wo-list', statusFilter],
    queryFn: () => {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      return api.get(`/work-orders${params}`).then(r => r.data.data);
    },
  });

  const items = (data ?? []).filter((wo: any) =>
    !search || wo.wo_number?.toLowerCase().includes(search.toLowerCase()) ||
    wo.plate_number?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Work Orders</Text>
        <TextInput
          style={styles.search}
          placeholder="ค้นหา WO / ทะเบียน..."
          placeholderTextColor={colors.text3}
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.filters}>
          {STATUS_FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[styles.pill, statusFilter === f.key && styles.pillActive]}
              onPress={() => setStatusFilter(f.key)}
            >
              <Text style={[styles.pillText, statusFilter === f.key && styles.pillTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.green} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i: any) => i.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.green} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyText}>ไม่มี Work Orders</Text>
            </View>
          }
          renderItem={({ item }: { item: any }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => nav.navigate('WorkOrderDetail', { id: item.id })}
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
                <Text style={styles.meta}>{item.customer_name ?? '—'}</Text>
                <Text style={styles.date}>{dayjs(item.created_at).format('D MMM YY')}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.white, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 10 },
  search: {
    borderWidth: 1, borderColor: colors.border2, borderRadius: radius.md,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: colors.text,
    backgroundColor: colors.bg, marginBottom: 10,
  },
  filters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.green, borderColor: colors.green },
  pillText: { fontSize: 11, fontWeight: '700', color: colors.text2 },
  pillTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
  card: {
    backgroundColor: colors.white, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10, overflow: 'hidden',
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', padding: 14 },
  woNum: { fontSize: 14, fontWeight: '800', color: colors.text, fontFamily: 'Courier' },
  plate: { fontSize: 12, color: colors.text2, marginTop: 2 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 12 },
  meta: { fontSize: 12, color: colors.text2 },
  date: { fontSize: 11, color: colors.text3 },
});
