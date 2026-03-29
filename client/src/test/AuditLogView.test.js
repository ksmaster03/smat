import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuditLogView } from '../components/shared/AuditLogView.js';
const mockLogs = [
    {
        id: 'log-1',
        action: 'login',
        entity_type: 'user',
        entity_id: 'user-1',
        description: 'Admin logged in',
        ip_address: '192.168.1.1',
        created_at: '2025-03-01T08:00:00Z',
        user_name: 'Admin User',
        user_email: 'admin@smat.co.th',
        user_role: 'admin',
    },
    {
        id: 'log-2',
        action: 'approve',
        entity_type: 'quotation',
        entity_id: 'qt-1',
        description: 'Approved quotation',
        ip_address: '10.0.0.1',
        created_at: '2025-03-01T09:00:00Z',
        user_name: 'Inspector',
        user_email: 'inspector@smat.co.th',
        user_role: 'inspector',
    },
];
vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQuery: vi.fn(() => ({
            data: { items: mockLogs, total: 2, page: 1 },
            isLoading: false,
        })),
    };
});
function renderComponent(props = {}) {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(AuditLogView, { ...props }) }));
}
describe('AuditLogView component', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders default title', () => {
        renderComponent();
        expect(screen.getByText('Audit Log')).toBeInTheDocument();
    });
    it('renders custom title', () => {
        renderComponent({ title: 'Monitor Audit Log' });
        expect(screen.getByText('Monitor Audit Log')).toBeInTheDocument();
    });
    it('renders custom subtitle', () => {
        renderComponent({ subtitle: 'Custom subtitle text' });
        expect(screen.getByText('Custom subtitle text')).toBeInTheDocument();
    });
    it('renders table headers', () => {
        renderComponent();
        expect(screen.getByText('เวลา')).toBeInTheDocument();
        expect(screen.getByText('ผู้ใช้')).toBeInTheDocument();
        expect(screen.getByText('Action')).toBeInTheDocument();
        expect(screen.getByText('Entity')).toBeInTheDocument();
        expect(screen.getByText('รายละเอียด')).toBeInTheDocument();
        expect(screen.getByText('IP')).toBeInTheDocument();
    });
    it('renders audit log entries', () => {
        renderComponent();
        expect(screen.getByText('Admin User')).toBeInTheDocument();
        expect(screen.getByText('Inspector')).toBeInTheDocument();
    });
    it('renders action badges', () => {
        renderComponent();
        expect(screen.getAllByText('login').length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText('approve').length).toBeGreaterThanOrEqual(1);
    });
    it('renders IP addresses', () => {
        renderComponent();
        expect(screen.getByText('192.168.1.1')).toBeInTheDocument();
        expect(screen.getByText('10.0.0.1')).toBeInTheDocument();
    });
    it('renders action filter dropdown', () => {
        renderComponent();
        const select = screen.getByRole('combobox');
        expect(select).toBeInTheDocument();
        expect(screen.getByText('ทุก Action')).toBeInTheDocument();
    });
    it('shows total count in card header', () => {
        renderComponent();
        expect(screen.getByText('Audit Log (2 รายการ)')).toBeInTheDocument();
    });
    it('does NOT show pagination when total <= 50', () => {
        renderComponent();
        expect(screen.queryByText('←')).not.toBeInTheDocument();
    });
});
