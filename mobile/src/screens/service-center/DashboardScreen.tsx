import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import api from '../../lib/api';
import { colors, radius } from '../../lib/theme';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader } from '../../components/Card';
import type { ScStackParamList } from '../../navigation/ServiceCenterTabs';

type Nav = NativeStackNavigationProp<ScStackParamList, 'Dashboard'>;

interface Stats { total_wo: number; pending_qt: number; in_service: number; completed_this_month: number; }
interface ActionItem { wo_id: string; wo_number: string; plate_number: string; brand: string; status: string; }
interface ActionItems { urgent: ActionItem[]; needQt: ActionItem[]; awaitingInspector: ActionItem[]; inService: ActionItem[]; }

export function DashboardScreen() {
  const nav = useNavigation<Nav>();
  const { user, logout } = useAuth();

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['sc-stats'],
    queryFn: () => api.get('/service-centers/my/stats').then(r => r.data.data as Stats),
  });

  const { data: actions, isLoading: actionsLoading, refetch: refetchActions } = useQuery({
    queryKey: ['sc-actions'],
    queryFn: () => api.get('/service-centers/my/action-items').then(r => r.data.data as ActionItems),
  });

  const isLoading = statsLoading || actionsLoading;

  function refetch() { refetchStats(); refetchActions(); }

  const urgent = actions?.urgent ?? [];
  const needQt = actions?.needQt ?? [];
  const awaitingInspector = actions?.awaitingInspector ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>สวัสดี 👋</Text>
          <Text style={styles.subtitle}>{user?.serviceCenterName ?? user?.fullName}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>ออก</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.green} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} tintColor={colors.green} />}
        >
          {/* Stat Cards */}
          <View style={styles.statsGrid}>
            <StatCard label="WO ทั้งหมด" value={stats?.total_wo ?? 0} color={colors.blue} />
            <StatCard label="รอใบเสนอราคา" value={stats?.pending_qt ?? 0} color={colors.orange} />
            <StatCard label="กำลังซ่อม" value={stats?.in_service ?? 0} color={colors.teal} />
            <StatCard label="เสร็จเดือนนี้" value={stats?.completed_this_month ?? 0} color={colors.green} />
          </View>

          {/* Urgent */}
          {urgent.length > 0 && (
            <View style={styles.alertBox}>
              <Text style={styles.alertIcon}>🚨</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle}>{urgent.length} รายการเร่งด่วน</Text>
                <Text style={styles.alertSub}>ต้องดำเนินการทันที</Text>
              </View>
            </View>
          )}

          {/* Need Quotation */}
          {needQt.length > 0 && (
            <Card>
              <CardHeader title={`รอใบเสนอราคา (${needQt.length})`} />
              {needQt.map((item, idx) => (
                <ActionRow
                  key={item.wo_id} item={item}
                  isLast={idx === needQt.length - 1}
                  onPress={() => nav.navigate('WorkOrderDetail', { id: item.wo_id })}
                  accent={colors.orange}
                />
              ))}
            </Card>
          )}

          {/* Awaiting Inspector */}
          {awaitingInspector.length > 0 && (
            <Card>
              <CardHeader title={`รอ Inspector (${awaitingInspector.length})`} />
              {awaitingInspector.map((item, idx) => (
                <ActionRow
                  key={item.wo_id} item={item}
                  isLast={idx === awaitingInspector.length - 1}
                  onPress={() => nav.navigate('WorkOrderDetail', { id: item.wo_id })}
                  accent={colors.purple}
                />
              ))}
            </Card>
          )}

          {/* All WOs link */}
          <TouchableOpacity style={styles.viewAllBtn} onPress={() => nav.navigate('WorkOrderList')}>
            <Text style={styles.viewAllText}>ดู Work Orders ทั้งหมด →</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statNum, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ActionRow({ item, isLast, onPress, accent }: { item: ActionItem; isLast: boolean; onPress: () => void; accent: string }) {
  return (
    <TouchableOpacity
      style={[styles.actionRow, !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
      onPress={onPress} activeOpacity={0.75}
    >
      <View style={[styles.accentDot, { backgroundColor: accent }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.actionWo}>{item.wo_number}</Text>
        <Text style={styles.actionPlate}>{item.plate_number} · {item.brand}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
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
  subtitle: { fontSize: 12, color: colors.text3, marginTop: 1 },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.redLt, borderWidth: 1, borderColor: colors.red },
  logoutText: { fontSize: 12, fontWeight: '700', color: colors.red },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  statCard: {
    flex: 1, minWidth: '45%', backgroundColor: colors.white, borderRadius: radius.lg,
    padding: 16, borderWidth: 1, borderColor: colors.border,
  },
  statNum: { fontSize: 30, fontWeight: '800', fontFamily: 'Courier' },
  statLabel: { fontSize: 11, color: colors.text2, marginTop: 4, fontWeight: '600' },
  alertBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.redLt,
    margin: 16, marginTop: 4, borderRadius: radius.lg, padding: 14, gap: 12,
    borderWidth: 1, borderColor: colors.red,
  },
  alertIcon: { fontSize: 24 },
  alertTitle: { fontSize: 14, fontWeight: '800', color: colors.red },
  alertSub: { fontSize: 12, color: colors.red, opacity: 0.8 },
  actionRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  accentDot: { width: 8, height: 8, borderRadius: 4 },
  actionWo: { fontSize: 13, fontWeight: '800', color: colors.text, fontFamily: 'Courier' },
  actionPlate: { fontSize: 11, color: colors.text2, marginTop: 1 },
  chevron: { fontSize: 20, color: colors.text3 },
  viewAllBtn: {
    margin: 16, padding: 14, backgroundColor: colors.white, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  viewAllText: { fontSize: 14, fontWeight: '700', color: colors.blue },
});
