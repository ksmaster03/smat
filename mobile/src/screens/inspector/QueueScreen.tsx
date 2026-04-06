import React from 'react';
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

type Nav = NativeStackNavigationProp<InspectorStackParamList, 'Queue'>;

interface Quotation {
  id: string;
  wo_number: string;
  service_center_name: string;
  plate_number: string;
  brand: string;
  total_amount: number;
  status: string;
  created_at: string;
  item_count: number;
}

export function QueueScreen() {
  const nav = useNavigation<Nav>();
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['inspector-queue'],
    queryFn: () => api.get('/quotations/queue').then(r => r.data.data as Quotation[]),
  });

  const queue = data ?? [];

  function renderItem({ item }: { item: Quotation }) {
    const amount = Number(item.total_amount).toLocaleString('th-TH', { minimumFractionDigits: 0 });
    return (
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

        <View style={styles.divider} />

        <View style={styles.cardBottom}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>ศูนย์บริการ</Text>
            <Text style={styles.metaValue}>{item.service_center_name}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>รายการ</Text>
            <Text style={styles.metaValue}>{item.item_count} รายการ</Text>
          </View>
          <View style={[styles.metaItem, { alignItems: 'flex-end' }]}>
            <Text style={styles.metaLabel}>มูลค่า</Text>
            <Text style={[styles.metaValue, { color: colors.blue, fontFamily: 'Courier' }]}>฿{amount}</Text>
          </View>
        </View>

        <Text style={styles.time}>{dayjs(item.created_at).format('D MMM YYYY HH:mm')}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>คิวรออนุมัติ</Text>
          <Text style={styles.subtitle}>{queue.length} ใบเสนอราคา</Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.blue} />
        </View>
      ) : queue.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>✅</Text>
          <Text style={styles.emptyText}>ไม่มีคิวรอพิจารณา</Text>
          <Text style={styles.emptySub}>ระบบจะแจ้งเตือนเมื่อมีใบเสนอราคาใหม่</Text>
        </View>
      ) : (
        <FlatList
          data={queue}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.blue} />}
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
  subtitle: { fontSize: 11, color: colors.text3, marginTop: 1 },
  card: {
    backgroundColor: colors.white, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: 12, overflow: 'hidden',
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', padding: 14 },
  woNum: { fontSize: 15, fontWeight: '800', color: colors.text, fontFamily: 'Courier' },
  plate: { fontSize: 12, color: colors.text2, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border },
  cardBottom: { flexDirection: 'row', padding: 12, gap: 8 },
  metaItem: { flex: 1 },
  metaLabel: { fontSize: 10, color: colors.text3, fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 },
  metaValue: { fontSize: 12, fontWeight: '700', color: colors.text },
  time: { fontSize: 10, color: colors.text3, paddingHorizontal: 12, paddingBottom: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 12, color: colors.text3 },
});
