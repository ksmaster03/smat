import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Chat2Pane } from '../components/shared/Chat2Pane.js';
const mockRooms = [
    {
        room_id: 'room-1',
        work_order_id: 'wo-1',
        wo_number: 'WO-2025-0001',
        plate: 'กก 1234',
        vehicle_brand: 'Toyota',
        total_messages: 5,
        unread_count: 2,
        last_message: 'รถพร้อมรับแล้ว',
        last_message_at: '2025-03-01T10:00:00Z',
    },
    {
        room_id: 'room-2',
        work_order_id: 'wo-2',
        wo_number: 'WO-2025-0002',
        plate: 'ขข 5678',
        vehicle_brand: 'Honda',
        total_messages: 0,
        unread_count: 0,
        last_message: null,
        last_message_at: null,
    },
];
vi.mock('../hooks/useChat.js', () => ({
    useChatRooms: () => ({ data: mockRooms, isLoading: false }),
    useChat: () => ({
        messages: [],
        sendMessage: vi.fn(),
        connected: true,
        isLoading: false,
        bottomRef: { current: null },
        currentUserId: 'user-1',
    }),
}));
function renderComponent(avatarClass = 'bg-smat-blue-lt text-smat-blue') {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(Chat2Pane, { avatarClass: avatarClass }) }) }));
}
describe('Chat2Pane component', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderComponent();
        expect(screen.getByText('ข้อความ / Chat')).toBeInTheDocument();
    });
    it('renders custom title when provided', () => {
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(Chat2Pane, { avatarClass: "bg-smat-blue-lt text-smat-blue", title: "CS Chat" }) }) }));
        expect(screen.getByText('CS Chat')).toBeInTheDocument();
    });
    it('renders room count', () => {
        renderComponent();
        expect(screen.getByText('2 ห้อง')).toBeInTheDocument();
    });
    it('renders WO numbers in room list', () => {
        renderComponent();
        expect(screen.getByText('WO-2025-0001')).toBeInTheDocument();
        expect(screen.getByText('WO-2025-0002')).toBeInTheDocument();
    });
    it('renders last message preview', () => {
        renderComponent();
        expect(screen.getByText('รถพร้อมรับแล้ว')).toBeInTheDocument();
    });
    it('renders "ยังไม่มีข้อความ" for room with no messages', () => {
        renderComponent();
        expect(screen.getByText('ยังไม่มีข้อความ')).toBeInTheDocument();
    });
    it('renders unread count badge', () => {
        renderComponent();
        expect(screen.getByText('2')).toBeInTheDocument();
    });
    it('shows chat placeholder when no room is selected', () => {
        renderComponent();
        expect(screen.getByText(/เลือกห้องแชทจากด้านซ้าย/)).toBeInTheDocument();
    });
    it('shows chat window when a room is clicked', () => {
        renderComponent();
        const roomBtn = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(roomBtn);
        // Chat header with WO number and plate should appear
        expect(screen.getAllByText('WO-2025-0001').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText(/● Live/)).toBeInTheDocument();
    });
    it('shows empty chat state when room has no messages', () => {
        renderComponent();
        const roomBtn = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(roomBtn);
        expect(screen.getByText('ยังไม่มีข้อความ เริ่มสนทนาได้เลย')).toBeInTheDocument();
    });
    it('send button is disabled when input is empty', () => {
        renderComponent();
        const roomBtn = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(roomBtn);
        const sendBtn = screen.getByRole('button', { name: 'ส่ง' });
        expect(sendBtn).toBeDisabled();
    });
});
