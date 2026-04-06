import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, TextInput, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import api from '../../lib/api';
import { colors, radius } from '../../lib/theme';
import { StatusBadge } from '../../components/StatusBadge';
import { Card, CardHeader } from '../../components/Card';
import type { InspectorStackParamList } from '../../navigation/InspectorTabs';

type RouteT = RouteProp<InspectorStackParamList, 'QuotationDetail'>;

interface QtItem {
  id: string; description: string; part_number: string | null;
  quantity: number; unit_price: number; total_price: number; item_type: string;
}
interface Quotation {
  id: string; wo_number: string; plate_number: string; brand: string;
  service_center_name: string; status: string; total_amount: number;
  created_at: string; notes: string | null; items: QtItem[];
}

export function QuotationDetailScreen() {
  const { params } = useRoute<RouteT>();
  const nav = useNavigation();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState<'approve' | 'reject' | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  const { data: qt, isLoading } = useQuery({
    queryKey: ['quotation', params.id],
    queryFn: () => api.get(`/quotations/${params.id}`).then(r => r.data.data as Quotation),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ status, notes }: { status: string; notes: string }) =>
      api.patch(`/quotations/${params.id}/review`, { status, inspectorNotes: notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inspector-queue'] });
      qc.invalidateQueries({ queryKey: ['inspector-history'] });
      Alert.alert('สำเร็จ', showModal === 'approve' ? 'อนุมัติใบเสนอราคาแล้ว' : 'ปฏิเสธใบเสนอราคาแล้ว', [
        { text: 'ตกลง', onPress: () => nav.goBack() },
      ]);
      setShowModal(null);
    },
    onError: (err: any) => {
      Alert.alert('เกิดข้อผิดพลาด', err?.response?.data?.error ?? 'ไม่สามารถดำเนินการได้');
    },
  });

  function confirmReview() {
    if (showModal === 'reject' && !reviewNote.trim()) {
      Alert.alert('กรุณาระบุเหตุผล', 'ต้องระบุเหตุผลการปฏิเสธ');
      return;
    }
    reviewMutation.mutate({ status: showModal === 'approve' ? 'approved' : 'rejected', notes: reviewNote });
  }

  if (isLoading || !qt) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.blue} /></View>;
  }

  const total = Number(qt.total_amount).toLocaleString('th-TH', { minimumFractionDigits: 2 });
  const isPending = qt.status === 'pending';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Summary */}
        <Card style={{ marginTop: 16 }}>
          <CardHeader title={qt.wo_number} subtitle={`${qt.plate_number} · ${qt.brand}`} />
          <View style={styles.summaryBody}>
            <Row label="ศูนย์บริการ" value={qt.service_center_name} />
            <Row label="สถานะ" value={<StatusBadge status={qt.status} />} />
            <Row label="มูลค่ารวม" value={
              <Text style={styles.totalAmount}>฿{total}</Text>
            } />
            {qt.notes ? <Row label="หมายเหตุ" value={qt.notes} /> : null}
          </View>
        </Card>

        {/* Items */}
        <Card>
          <CardHeader title={`รายการ (${qt.items.length})`} />
          {qt.items.map((item, idx) => (
            <View key={item.id} style={[styles.item, idx < qt.items.length - 1 && styles.itemBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemDesc}>{item.description}</Text>
                {item.part_number && (
                  <Text style={styles.itemPart}>#{item.part_number}</Text>
                )}
                <Text style={styles.itemMeta}>
                  {item.quantity} × ฿{Number(item.unit_price).toLocaleString()}
                </Text>
              </View>
              <Text style={styles.itemTotal}>฿{Number(item.total_price).toLocaleString()}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>รวมทั้งสิ้น</Text>
            <Text style={styles.totalValue}>฿{total}</Text>
          </View>
        </Card>
      </ScrollView>

      {/* Action Buttons */}
      {isPending && (
        <View style={styles.footer}>
          <TouchableOpacity style={[styles.actionBtn, styles.rejectBtn]} onPress={() => { setReviewNote(''); setShowModal('reject'); }}>
            <Text style={[styles.actionText, { color: colors.red }]}>✕ ปฏิเสธ</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.approveBtn]} onPress={() => { setReviewNote(''); setShowModal('approve'); }}>
            <Text style={[styles.actionText, { color: '#fff' }]}>✓ อนุมัติ</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Confirm Modal */}
      <Modal visible={showModal !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {showModal === 'approve' ? '✓ ยืนยันการอนุมัติ' : '✕ ยืนยันการปฏิเสธ'}
            </Text>
            <Text style={styles.modalSub}>{qt.wo_number} · {qt.plate_number}</Text>

            <Text style={styles.noteLabel}>
              {showModal === 'reject' ? 'เหตุผลการปฏิเสธ (บังคับ)' : 'หมายเหตุ (ไม่บังคับ)'}
            </Text>
            <TextInput
              style={styles.noteInput}
              multiline numberOfLines={3}
              placeholder={showModal === 'reject' ? 'ระบุเหตุผล...' : 'หมายเหตุเพิ่มเติม...'}
              placeholderTextColor={colors.text3}
              value={reviewNote}
              onChangeText={setReviewNote}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowModal(null)}>
                <Text style={{ color: colors.text2, fontWeight: '700' }}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, showModal === 'approve' ? { backgroundColor: colors.green } : { backgroundColor: colors.red }]}
                onPress={confirmReview}
                disabled={reviewMutation.isPending}
              >
                {reviewMutation.isPending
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
  summaryBody: { padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  rowLabel: { fontSize: 12, color: colors.text3, fontWeight: '600' },
  rowValue: { fontSize: 13, color: colors.text, fontWeight: '600', textAlign: 'right', flex: 1, marginLeft: 12 },
  totalAmount: { fontSize: 18, fontWeight: '800', color: colors.blue, fontFamily: 'Courier' },
  item: { padding: 14, flexDirection: 'row', alignItems: 'flex-start' },
  itemBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  itemDesc: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 2 },
  itemPart: { fontSize: 10, color: colors.text3, fontFamily: 'Courier', marginBottom: 2 },
  itemMeta: { fontSize: 11, color: colors.text2 },
  itemTotal: { fontSize: 13, fontWeight: '800', color: colors.text, fontFamily: 'Courier' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderTopWidth: 1, borderTopColor: colors.border },
  totalLabel: { fontSize: 13, fontWeight: '700', color: colors.text },
  totalValue: { fontSize: 16, fontWeight: '800', color: colors.blue, fontFamily: 'Courier' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 12, padding: 16, backgroundColor: colors.white,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  rejectBtn: { backgroundColor: colors.redLt, borderWidth: 1, borderColor: colors.red },
  approveBtn: { backgroundColor: colors.green },
  actionText: { fontSize: 15, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: 4 },
  modalSub: { fontSize: 12, color: colors.text3, marginBottom: 16 },
  noteLabel: { fontSize: 11, fontWeight: '700', color: colors.text2, marginBottom: 6, textTransform: 'uppercase' },
  noteInput: {
    borderWidth: 1, borderColor: colors.border2, borderRadius: radius.md,
    padding: 12, fontSize: 14, color: colors.text, minHeight: 80, textAlignVertical: 'top',
  },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 16 },
  modalCancel: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  modalConfirm: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
});
