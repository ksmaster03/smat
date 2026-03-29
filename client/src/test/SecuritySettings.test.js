import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SecuritySettings } from '../pages/admin/SecuritySettings.js';
const mockIpList = [
    { id: 'ip-1', ip_cidr: '192.168.1.0/24', label: 'Office Network', is_active: true, created_at: '2025-01-01T00:00:00Z' },
    { id: 'ip-2', ip_cidr: '10.0.0.0/8', label: 'VPN Range', is_active: false, created_at: '2025-02-01T00:00:00Z' },
];
const mockRateConfig = { max_requests: 100, window_seconds: 60, block_duration_seconds: 300 };
const mockMutate = vi.fn();
vi.mock('../hooks/useSecuritySettings.js', () => ({
    useIpWhitelist: () => ({ data: mockIpList, isLoading: false }),
    useRateLimitConfig: () => ({ data: mockRateConfig }),
    useAddIpWhitelist: () => ({ mutate: mockMutate, isPending: false }),
    useRemoveIpWhitelist: () => ({ mutate: mockMutate, isPending: false }),
    useSaveRateLimit: () => ({ mutate: mockMutate, isPending: false, isSuccess: false }),
}));
vi.stubGlobal('confirm', () => true);
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(SecuritySettings, {}) }) }));
}
describe('SecuritySettings page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('Security & Firewall')).toBeInTheDocument();
    });
    it('renders IP Whitelist section', () => {
        renderPage();
        expect(screen.getAllByText(/IP Whitelist/).length).toBeGreaterThanOrEqual(1);
    });
    it('renders Rate Limit Settings section', () => {
        renderPage();
        expect(screen.getByText('Rate Limit Settings')).toBeInTheDocument();
    });
    it('renders IP entries', () => {
        renderPage();
        expect(screen.getByText('192.168.1.0/24')).toBeInTheDocument();
        expect(screen.getByText('10.0.0.0/8')).toBeInTheDocument();
    });
    it('renders IP labels', () => {
        renderPage();
        expect(screen.getByText('Office Network')).toBeInTheDocument();
        expect(screen.getByText('VPN Range')).toBeInTheDocument();
    });
    it('active IP shows "Active" badge', () => {
        renderPage();
        expect(screen.getByText('Active')).toBeInTheDocument();
    });
    it('inactive IP shows "Inactive" badge', () => {
        renderPage();
        expect(screen.getByText('Inactive')).toBeInTheDocument();
    });
    it('renders delete buttons for each IP entry', () => {
        renderPage();
        const deleteBtns = screen.getAllByText('ลบ');
        expect(deleteBtns.length).toBe(2);
    });
    it('renders add IP form toggle button', () => {
        renderPage();
        expect(screen.getByText('+ เพิ่ม IP')).toBeInTheDocument();
    });
    it('add IP form is hidden by default', () => {
        renderPage();
        expect(screen.queryByPlaceholderText('192.168.1.0/24')).not.toBeInTheDocument();
    });
    it('add IP form shows when button is clicked', () => {
        renderPage();
        fireEvent.click(screen.getByText('+ เพิ่ม IP'));
        expect(screen.getByPlaceholderText('192.168.1.0/24')).toBeInTheDocument();
    });
    it('renders rate limit fields with values from config', () => {
        renderPage();
        expect(screen.getByDisplayValue('100')).toBeInTheDocument(); // max_requests
        expect(screen.getByDisplayValue('60')).toBeInTheDocument(); // window_seconds
        expect(screen.getByDisplayValue('300')).toBeInTheDocument(); // block_duration
    });
    it('save rate limit button is disabled when form is not dirty', () => {
        renderPage();
        const saveBtn = screen.getByText('💾 บันทึก');
        expect(saveBtn).toBeDisabled();
    });
    it('clicking delete calls mutate with entry id', () => {
        renderPage();
        const deleteBtns = screen.getAllByText('ลบ');
        fireEvent.click(deleteBtns[0]);
        expect(mockMutate).toHaveBeenCalledWith('ip-1');
    });
    it('shows IP count in section header', () => {
        renderPage();
        expect(screen.getByText('IP Whitelist (2)')).toBeInTheDocument();
    });
});
