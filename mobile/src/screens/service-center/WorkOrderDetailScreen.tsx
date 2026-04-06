import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute, useNavigation, type RouteProp } from '@react-navigation/native';
import dayjs from 'dayjs';
import api from '../../lib/api';
import { colors, radius } from '../../lib/theme';
import { StatusBadge } from '../../components/StatusBadge';
import { Card, CardHeader } from '../../components/Card';
import type { ScStackParamList } from '../../navigation/ServiceCenterTabs';

type RouteT = RouteProp<ScStackParamList, 'WorkOrderDetail'>;

const STATUS_TRANSITIONS: Record<string, { next: string; label: string; color: string }[]> = {
  pending_inspection: [{ next: 'in_service', label: 'เริ่มซ่อม', color: colors.blue }],
  in_service: [
    { next: 'waiting_parts', label: 'รอชิ้นส่วน', color: colors.orange },
    { next: 'completed', label: 'งานเสร็จแล้ว', color: colors.green },
  ],
  waiting_parts: [{ next: 'in_service', label: 'ชิ้นส่วนมาแล้ว', color: colors.blue }],
};

export function WorkOrderDetailScreen() {
  const { params } = useRoute<RouteT>();
  const nav = useNavigation();
  const qc = useQueryClient();
  const [confirmStatus, setConfirmStatus] = useState<string | null>(null);

  const { data: wo, isLoading } = useQuery({
    queryKey: ['wo-detail', params.id],
    queryFn: () => api.get(`/work-orders/${params.id}`).then(r => r.data.data),
  });

  const { data: timeline } = useQuery({
    queryKey: ['wo-timeline', params.id],
    queryFn: () => api.get(`/work-orders/${params.id}/timeline`).then(r => r.data.data),
  });

  const statusMutation = useMutation({
    mutationFn: (newStatus: string) =>
      api.patch(`/work-orders/${params.id}/status`, { status: newStatus }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wo-detail', params.id] });
      qc.invalidateQueries({ queryKey: ['sc-actions'] });
      qc.invalidateQueries({ queryKey: ['sc-wo-list'] });
      setConfirmStatus(null);
      Alert.alert('สำเร็จ', 'อัปเดตสถานะเรียบร้อย');
    },
    onError: (err: any) => {
      Alert.alert('เกิดข้อผิดพลาด', err?.response?.data?.error ?? 'ไม่สามารถอัปเดตได้');
    },
  });

  if (isLoading || !wo) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.green} /></View>;
  }

  const transitions = STATUS_TRANSITIONS[wo.status] ?? [];
  const timelineItems = timeline ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: transitions.length > 0 ? 100 : 24 }}>

        {/* WO Info */}
        <Card style={{ marginTop: 16 }}>
          <CardHeader title={wo.wo_number} subtitle={`สร้างเมื่อ ${dayjs(wo.created_at).format('D MMM YYYY')}`} />
          <View style={{ padding: 14 }}>
            <Row label="ทะเบียน" value={wo.plate_number} />
            <Row label="รถ" value={`${wo.brand} ${wo.model ?? ''}`} />
            <Row label="ลูกค้า" value={wo.customer_name ?? '—'} />
            <Row label="สถานะ" value={<StatusBadge status={wo.status} />} />
            {wo.notes && <Row label="หมายเหตุ" value={wo.notes} />}
          </View>
        </Card>

        {/* Timeline */}
        {timelineItems.length > 0 && (
          <Card>
            <CardHeader title="ประวัติ Timeline" />
            <View style={{ padding: 14 }}>
              {timelineItems.map((t: any, idx: number) => (
                <View key={idx} style={styles.timelineItem}>
                  <View style={styles.timelineDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineAction}>{t.action}</Text>
                    <Text style={styles.timelineMeta}>
                      {t.user_name ?? 'ระบบ'} · {dayjs(t.created_at).format('D MMM HH:mm')}
                    </Text>
                    {t.details && <Text style={styles.timelineDetails}>{t.details}</Text>}
                  </View>
                </View>
              ))}
            </View>
          </Card>
        )}
      </ScrollView>

      {/* Status Action Buttons */}
      {transitions.length > 0 && (
        <View style={styles.footer}>
          {transitions.map(t => (
            <TouchableOpacity
              key={t.next}
              style={[styles.actionBtn, { backgroundColor: t.color }]}
              onPress={() => setConfirmStatus(t.next)}
            >
              <Text style={styles.actionText}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Confirm Modal */}
      <Modal visible={confirmStatus !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>ยืนยันการเปลี่ยนสถานะ</Text>
            <Text style={styles.modalSub}>{wo.wo_number} · {wo.plate_number}</Text>
            <Text style={styles.modalStatus}>
              {transitions.find(t => t.next === confirmStatus)?.label}
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setConfirmStatus(null)}>
                <Text style={{ color: colors.text2, fontWeight: '700' }}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, { backgroundColor: colors.green }]}
                onPress={() => confirmStatus && statusMutation.mutate(confirmStatus)}
                disabled={statusMutation.isPending}
              >
                {statusMutation.isPending
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={{ color: '#fff', fontWeight: '800' }}>ยืนยัน</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {typeof value === 'string' ? <Text style={styles.rowValue}>{value}</Text> : value}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  rowLabel: { fontSize: 12, color: colors.text3, fontWeight: '600' },
  rowValue: { fontSize: 13, color: colors.text, fontWeight: '600', textAlign: 'right', flex: 1, marginLeft: 12 },
  timelineItem: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blue, marginTop: 4 },
  timelineAction: { fontSize: 13, fontWeight: '700', color: colors.text },
  timelineMeta: { fontSize: 11, color: colors.text3, marginTop: 2 },
  timelineDetails: { fontSize: 11, color: colors.text2, marginTop: 2, fontStyle: 'italic' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10, padding: 16,
    backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border,
  },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: 4 },
  modalSub: { fontSize: 12, color: colors.text3, marginBottom: 8 },
  modalStatus: { fontSize: 16, fontWeight: '700', color: colors.green, marginBottom: 20 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancel: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  modalConfirm: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
});
