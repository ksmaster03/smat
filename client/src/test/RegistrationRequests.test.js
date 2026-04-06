import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RegistrationRequests } from '../pages/admin/RegistrationRequests.js';
// Mock api
const mockGet = vi.fn();
const mockPatch = vi.fn();
vi.mock('../lib/api.js', () => ({
    api: {
        get: (...args) => mockGet(...args),
        patch: (...args) => mockPatch(...args),
    },
}));
const MOCK_REQUESTS = [
    {
        id: 'aaa-111',
        center_name: 'ศูนย์ Toyota สีลม',
        brand: 'Toyota',
        province: 'กรุงเทพมหานคร',
        contact_person: 'สมชาย ดี',
        phone: '02-111-1111',
        email: 'toyota@test.com',
        address: '123 สีลม',
        notes: null,
        status: 'pending',
        reviewed_by_name: null,
        reviewed_at: null,
        review_notes: null,
        created_at: '2026-03-01T00:00:00.000Z',
    },
    {
        id: 'bbb-222',
        center_name: 'ศูนย์ Honda อนุสาวรีย์',
        brand: 'Honda',
        province: 'กรุงเทพมหานคร',
        contact_person: 'มานี รัก',
        phone: '02-222-2222',
        email: 'honda@test.com',
        address: null,
        notes: null,
        status: 'approved',
        reviewed_by_name: 'Admin SMAT',
        reviewed_at: '2026-03-02T00:00:00.000Z',
        review_notes: 'เอกสารครบถ้วน',
        created_at: '2026-02-28T00:00:00.000Z',
    },
    {
        id: 'ccc-333',
        center_name: 'ศูนย์ Isuzu เชียงใหม่',
        brand: 'Isuzu',
        province: 'เชียงใหม่',
        contact_person: 'สุดา ใจ',
        phone: '053-333-3333',
        email: 'isuzu@test.com',
        address: null,
        notes: 'ทดสอบ',
        status: 'rejected',
        reviewed_by_name: 'Admin SMAT',
        reviewed_at: '2026-03-03T00:00:00.000Z',
        review_notes: 'ข้อมูลไม่ครบ',
        created_at: '2026-02-27T00:00:00.000Z',
    },
];
function renderPage() {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    return render(_jsx(QueryClientProvider, { client: queryClient, children: _jsx(RegistrationRequests, {}) }));
}
describe('RegistrationRequests — rendering', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGet.mockResolvedValue({ data: { data: MOCK_REQUESTS } });
        mockPatch.mockResolvedValue({ data: { success: true, data: { updated: true } } });
    });
    it('renders page title ใบสมัครศูนย์บริการ', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('ใบสมัครศูนย์บริการ')).toBeInTheDocument();
        });
    });
    it('shows total count', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByText(/3 ใบสมัครทั้งหมด/)).toBeInTheDocument();
        });
    });
    it('shows pending count badge (1 pending)', async () => {
        renderPage();
        await waitFor(() => {
            // The badge span contains the count "1"
            const badge = screen.getByText('1');
            expect(badge).toBeInTheDocument();
        });
    });
    it('renders all 4 filter buttons', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByRole('button', { name: /ทั้งหมด/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /รอพิจารณา/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /อนุมัติ/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /ปฏิเสธ/ })).toBeInTheDocument();
        });
    });
    it('renders all request rows by default (all filter)', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('ศูนย์ Toyota สีลม')).toBeInTheDocument();
            expect(screen.getByText('ศูนย์ Honda อนุสาวรีย์')).toBeInTheDocument();
            expect(screen.getByText('ศูนย์ Isuzu เชียงใหม่')).toBeInTheDocument();
        });
    });
    it('shows รอพิจารณา badge for pending items', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('รอพิจารณา')).toBeInTheDocument();
        });
    });
    it('shows อนุมัติ badge for approved items', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('อนุมัติ')).toBeInTheDocument();
        });
    });
    it('shows ปฏิเสธ badge for rejected items', async () => {
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('ปฏิเสธ')).toBeInTheDocument();
        });
    });
    it('shows reviewed_by_name for approved item', async () => {
        renderPage();
        await waitFor(() => {
            // Both approved and rejected rows show reviewed_by_name
            expect(screen.getAllByText('Admin SMAT').length).toBeGreaterThanOrEqual(1);
        });
    });
});
describe('RegistrationRequests — filter buttons', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGet.mockResolvedValue({ data: { data: MOCK_REQUESTS } });
    });
    it('filtering by รอพิจารณา shows only pending row', async () => {
        renderPage();
        await waitFor(() => screen.getByText('ศูนย์ Toyota สีลม'));
        fireEvent.click(screen.getByRole('button', { name: /รอพิจารณา/ }));
        await waitFor(() => {
            expect(screen.getByText('ศูนย์ Toyota สีลม')).toBeInTheDocument();
            expect(screen.queryByText('ศูนย์ Honda อนุสาวรีย์')).not.toBeInTheDocument();
            expect(screen.queryByText('ศูนย์ Isuzu เชียงใหม่')).not.toBeInTheDocument();
        });
    });
    it('filtering by อนุมัติ shows only approved row', async () => {
        renderPage();
        await waitFor(() => screen.getByText('ศูนย์ Toyota สีลม'));
        fireEvent.click(screen.getByRole('button', { name: /^อนุมัติ$/ }));
        await waitFor(() => {
            expect(screen.queryByText('ศูนย์ Toyota สีลม')).not.toBeInTheDocument();
            expect(screen.getByText('ศูนย์ Honda อนุสาวรีย์')).toBeInTheDocument();
            expect(screen.queryByText('ศูนย์ Isuzu เชียงใหม่')).not.toBeInTheDocument();
        });
    });
    it('filtering by ปฏิเสธ shows only rejected row', async () => {
        renderPage();
        await waitFor(() => screen.getByText('ศูนย์ Toyota สีลม'));
        fireEvent.click(screen.getByRole('button', { name: /^ปฏิเสธ$/ }));
        await waitFor(() => {
            expect(screen.queryByText('ศูนย์ Toyota สีลม')).not.toBeInTheDocument();
            expect(screen.queryByText('ศูนย์ Honda อนุสาวรีย์')).not.toBeInTheDocument();
            expect(screen.getByText('ศูนย์ Isuzu เชียงใหม่')).toBeInTheDocument();
        });
    });
    it('switching back to ทั้งหมด shows all rows', async () => {
        renderPage();
        await waitFor(() => screen.getByText('ศูนย์ Toyota สีลม'));
        fireEvent.click(screen.getByRole('button', { name: /รอพิจารณา/ }));
        await waitFor(() => expect(screen.queryByText('ศูนย์ Honda อนุสาวรีย์')).not.toBeInTheDocument());
        fireEvent.click(screen.getByRole('button', { name: /ทั้งหมด/ }));
        await waitFor(() => {
            expect(screen.getByText('ศูนย์ Honda อนุสาวรีย์')).toBeInTheDocument();
        });
    });
    it('shows ไม่มีข้อมูล when filter has no matches', async () => {
        mockGet.mockResolvedValue({ data: { data: [MOCK_REQUESTS[1]] } }); // only approved
        renderPage();
        await waitFor(() => screen.getByText('ศูนย์ Honda อนุสาวรีย์'));
        fireEvent.click(screen.getByRole('button', { name: /รอพิจารณา/ }));
        await waitFor(() => {
            expect(screen.getByText('ไม่มีข้อมูล')).toBeInTheDocument();
        });
    });
});
describe('RegistrationRequests — review modal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGet.mockResolvedValue({ data: { data: MOCK_REQUESTS } });
        mockPatch.mockResolvedValue({ data: { success: true, data: { updated: true } } });
    });
    it('pending row has พิจารณา → button', async () => {
        renderPage();
        await waitFor(() => {
            const reviewBtn = screen.getByText('พิจารณา →');
            expect(reviewBtn).toBeInTheDocument();
        });
    });
    it('approved/rejected rows do not show พิจารณา → button (show review_notes instead)', async () => {
        renderPage();
        await waitFor(() => {
            const reviewBtns = screen.queryAllByText('พิจารณา →');
            expect(reviewBtns.length).toBe(1); // only the pending one
        });
    });
    it('clicking พิจารณา → opens modal with center name', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => {
            expect(screen.getByText('พิจารณาใบสมัคร')).toBeInTheDocument();
            // Modal shows "centerName — province" as combined text, unique to modal
            expect(screen.getByText('ศูนย์ Toyota สีลม — กรุงเทพมหานคร')).toBeInTheDocument();
        });
    });
    it('modal shows contact details', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => {
            // Modal labels are unique (not in table) — verify via label text
            expect(screen.getByText(/ผู้ติดต่อ:/)).toBeInTheDocument();
            expect(screen.getByText(/โทร:/)).toBeInTheDocument();
            expect(screen.getByText(/อีเมล:/)).toBeInTheDocument();
            // Values appear both in table and modal — use getAllByText
            expect(screen.getAllByText(/สมชาย ดี/).length).toBeGreaterThanOrEqual(1);
            expect(screen.getAllByText(/02-111-1111/).length).toBeGreaterThanOrEqual(1);
        });
    });
    it('modal has อนุมัติ and ปฏิเสธ and ยกเลิก buttons', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => {
            expect(screen.getByRole('button', { name: /✓ อนุมัติ/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /✕ ปฏิเสธ/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /ยกเลิก/ })).toBeInTheDocument();
        });
    });
    it('clicking ยกเลิก closes modal', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => screen.getByText('พิจารณาใบสมัคร'));
        fireEvent.click(screen.getByRole('button', { name: /ยกเลิก/ }));
        await waitFor(() => {
            expect(screen.queryByText('พิจารณาใบสมัคร')).not.toBeInTheDocument();
        });
    });
    it('clicking อนุมัติ calls api.patch with status=approved', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => screen.getByRole('button', { name: /✓ อนุมัติ/ }));
        fireEvent.click(screen.getByRole('button', { name: /✓ อนุมัติ/ }));
        await waitFor(() => {
            expect(mockPatch).toHaveBeenCalledWith('/public/requests/aaa-111', expect.objectContaining({ status: 'approved' }));
        });
    });
    it('clicking ปฏิเสธ calls api.patch with status=rejected', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => screen.getByRole('button', { name: /✕ ปฏิเสธ/ }));
        fireEvent.click(screen.getByRole('button', { name: /✕ ปฏิเสธ/ }));
        await waitFor(() => {
            expect(mockPatch).toHaveBeenCalledWith('/public/requests/aaa-111', expect.objectContaining({ status: 'rejected' }));
        });
    });
    it('includes reviewNotes in patch payload when textarea is filled', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => screen.getByPlaceholderText(/รอเอกสาร/i));
        fireEvent.change(screen.getByPlaceholderText(/รอเอกสาร/i), {
            target: { value: 'หมายเหตุพิเศษ' },
        });
        fireEvent.click(screen.getByRole('button', { name: /✓ อนุมัติ/ }));
        await waitFor(() => {
            expect(mockPatch).toHaveBeenCalledWith('/public/requests/aaa-111', expect.objectContaining({ status: 'approved', reviewNotes: 'หมายเหตุพิเศษ' }));
        });
    });
    it('modal closes after successful review', async () => {
        renderPage();
        await waitFor(() => screen.getByText('พิจารณา →'));
        fireEvent.click(screen.getByText('พิจารณา →'));
        await waitFor(() => screen.getByRole('button', { name: /✓ อนุมัติ/ }));
        fireEvent.click(screen.getByRole('button', { name: /✓ อนุมัติ/ }));
        await waitFor(() => {
            expect(screen.queryByText('พิจารณาใบสมัคร')).not.toBeInTheDocument();
        });
    });
});
describe('RegistrationRequests — loading and empty states', () => {
    it('shows กำลังโหลด... while fetching', () => {
        vi.clearAllMocks();
        // Never resolves during this test
        mockGet.mockReturnValue(new Promise(() => { }));
        renderPage();
        expect(screen.getByText('กำลังโหลด...')).toBeInTheDocument();
    });
    it('shows ไม่มีข้อมูล when list is empty', async () => {
        vi.clearAllMocks();
        mockGet.mockResolvedValue({ data: { data: [] } });
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('ไม่มีข้อมูล')).toBeInTheDocument();
        });
    });
    it('shows 0 ใบสมัครทั้งหมด on empty list', async () => {
        vi.clearAllMocks();
        mockGet.mockResolvedValue({ data: { data: [] } });
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('0 ใบสมัครทั้งหมด')).toBeInTheDocument();
        });
    });
});
