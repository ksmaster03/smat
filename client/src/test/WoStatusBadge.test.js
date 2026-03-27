import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WoStatusBadge, QtStatusBadge } from '../components/ui/WoStatusBadge.js';
describe('WoStatusBadge component', () => {
    it('maps Scheduled to Thai label นัดหมาย', () => {
        render(_jsx(WoStatusBadge, { status: "Scheduled" }));
        expect(screen.getByText('นัดหมาย')).toBeInTheDocument();
    });
    it('maps In Service to Thai label กำลังซ่อม', () => {
        render(_jsx(WoStatusBadge, { status: "In Service" }));
        expect(screen.getByText('กำลังซ่อม')).toBeInTheDocument();
    });
    it('maps Waiting Parts to Thai label รออะไหล่', () => {
        render(_jsx(WoStatusBadge, { status: "Waiting Parts" }));
        expect(screen.getByText('รออะไหล่')).toBeInTheDocument();
    });
    it('maps Pending Payment to Thai label รอชำระ', () => {
        render(_jsx(WoStatusBadge, { status: "Pending Payment" }));
        expect(screen.getByText('รอชำระ')).toBeInTheDocument();
    });
    it('maps Service Finished to Thai label เสร็จแล้ว', () => {
        render(_jsx(WoStatusBadge, { status: "Service Finished" }));
        expect(screen.getByText('เสร็จแล้ว')).toBeInTheDocument();
    });
    it('maps Closed to Thai label ปิดงาน', () => {
        render(_jsx(WoStatusBadge, { status: "Closed" }));
        expect(screen.getByText('ปิดงาน')).toBeInTheDocument();
    });
    it('falls back to displaying the raw status for unknown status', () => {
        render(_jsx(WoStatusBadge, { status: "Unknown Status" }));
        expect(screen.getByText('Unknown Status')).toBeInTheDocument();
    });
    it('Scheduled uses gray variant (badge has bg-smat-bg class)', () => {
        const { container } = render(_jsx(WoStatusBadge, { status: "Scheduled" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-bg');
    });
    it('In Service uses blue variant', () => {
        const { container } = render(_jsx(WoStatusBadge, { status: "In Service" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-blue-lt');
    });
    it('Waiting Parts uses purple variant', () => {
        const { container } = render(_jsx(WoStatusBadge, { status: "Waiting Parts" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-purple-lt');
    });
    it('Pending Payment uses orange variant', () => {
        const { container } = render(_jsx(WoStatusBadge, { status: "Pending Payment" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-orange-lt');
    });
    it('Service Finished uses green variant', () => {
        const { container } = render(_jsx(WoStatusBadge, { status: "Service Finished" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-green-lt');
    });
    it('Closed uses green variant', () => {
        const { container } = render(_jsx(WoStatusBadge, { status: "Closed" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-green-lt');
    });
});
describe('QtStatusBadge component', () => {
    it('maps pending to รออนุมัติ', () => {
        render(_jsx(QtStatusBadge, { status: "pending" }));
        expect(screen.getByText('รออนุมัติ')).toBeInTheDocument();
    });
    it('maps approved to อนุมัติ QT', () => {
        render(_jsx(QtStatusBadge, { status: "approved" }));
        expect(screen.getByText('อนุมัติ QT')).toBeInTheDocument();
    });
    it('maps rejected to ปฏิเสธ', () => {
        render(_jsx(QtStatusBadge, { status: "rejected" }));
        expect(screen.getByText('ปฏิเสธ')).toBeInTheDocument();
    });
    it('maps partially_approved to อนุมัติบางส่วน', () => {
        render(_jsx(QtStatusBadge, { status: "partially_approved" }));
        expect(screen.getByText('อนุมัติบางส่วน')).toBeInTheDocument();
    });
    it('maps resubmit to ส่งใหม่', () => {
        render(_jsx(QtStatusBadge, { status: "resubmit" }));
        expect(screen.getByText('ส่งใหม่')).toBeInTheDocument();
    });
    it('falls back to raw status for unknown qt status', () => {
        render(_jsx(QtStatusBadge, { status: "unknown_status" }));
        expect(screen.getByText('unknown_status')).toBeInTheDocument();
    });
});
