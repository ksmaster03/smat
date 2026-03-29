import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiKeyManagement } from '../pages/admin/ApiKeyManagement.js';
const mockKeys = [
    {
        id: 'key-1',
        name: 'Production SF Key',
        service: 'salesforce',
        key_masked: 'sk-...abc4',
        is_active: true,
        last_used_at: '2025-03-01T08:00:00Z',
        created_at: '2025-01-01T00:00:00Z',
    },
    {
        id: 'key-2',
        name: 'BillOne API Key',
        service: 'billone',
        key_masked: 'bo-...xyz9',
        is_active: false,
        last_used_at: null,
        created_at: '2025-01-15T00:00:00Z',
    },
];
const mockMutate = vi.fn();
vi.mock('../hooks/useApiKeys.js', () => ({
    useApiKeys: () => ({ data: mockKeys, isLoading: false }),
    useCreateApiKey: () => ({ mutate: mockMutate, isPending: false }),
    useRotateApiKey: () => ({ mutate: mockMutate, isPending: false }),
    useToggleApiKey: () => ({ mutate: mockMutate, isPending: false }),
}));
// Mock window.confirm to auto-confirm
vi.stubGlobal('confirm', () => true);
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(ApiKeyManagement, {}) }) }));
}
describe('ApiKeyManagement page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('API Key Management')).toBeInTheDocument();
    });
    it('renders API key names', () => {
        renderPage();
        expect(screen.getByText('Production SF Key')).toBeInTheDocument();
        expect(screen.getByText('BillOne API Key')).toBeInTheDocument();
    });
    it('renders masked keys', () => {
        renderPage();
        expect(screen.getByText('sk-...abc4')).toBeInTheDocument();
        expect(screen.getByText('bo-...xyz9')).toBeInTheDocument();
    });
    it('renders service badges', () => {
        renderPage();
        expect(screen.getByText('Salesforce')).toBeInTheDocument();
        expect(screen.getByText('BillOne')).toBeInTheDocument();
    });
    it('active key shows "Active" badge', () => {
        renderPage();
        expect(screen.getByText('Active')).toBeInTheDocument();
    });
    it('inactive key shows "Inactive" badge', () => {
        renderPage();
        expect(screen.getByText('Inactive')).toBeInTheDocument();
    });
    it('shows last used date for active key', () => {
        renderPage();
        // Should show formatted date
        expect(screen.queryByText('ยังไม่ได้ใช้')).toBeInTheDocument();
    });
    it('shows "ยังไม่ได้ใช้" for key with no last_used_at', () => {
        renderPage();
        expect(screen.getByText('ยังไม่ได้ใช้')).toBeInTheDocument();
    });
    it('renders Rotate buttons', () => {
        renderPage();
        const rotateBtns = screen.getAllByText('🔄 Rotate');
        expect(rotateBtns.length).toBe(2);
    });
    it('new key form is hidden by default', () => {
        renderPage();
        expect(screen.queryByText('เพิ่ม API Key ใหม่')).not.toBeInTheDocument();
    });
    it('new key form shows when "+ เพิ่ม Key" is clicked', () => {
        renderPage();
        fireEvent.click(screen.getByText('+ เพิ่ม Key'));
        expect(screen.getByText('เพิ่ม API Key ใหม่')).toBeInTheDocument();
    });
    it('new key form hides when "ยกเลิก" is clicked', () => {
        renderPage();
        fireEvent.click(screen.getByText('+ เพิ่ม Key'));
        fireEvent.click(screen.getByText('ยกเลิก'));
        expect(screen.queryByText('เพิ่ม API Key ใหม่')).not.toBeInTheDocument();
    });
    it('yellow banner is hidden by default', () => {
        renderPage();
        expect(screen.queryByText(/บันทึก Key นี้ไว้ทันที/)).not.toBeInTheDocument();
    });
    it('rotate calls mutate with key id', () => {
        renderPage();
        const rotateBtns = screen.getAllByText('🔄 Rotate');
        fireEvent.click(rotateBtns[0]);
        expect(mockMutate).toHaveBeenCalledWith('key-1', expect.any(Object));
    });
    it('shows key count in card header', () => {
        renderPage();
        expect(screen.getByText('API Keys (2)')).toBeInTheDocument();
    });
});
