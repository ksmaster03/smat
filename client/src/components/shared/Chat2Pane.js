import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useRef } from 'react';
import { useChatRooms, useChat } from '../../hooks/useChat.js';
const ROLE_COLORS = {
    cs_officer: 'bg-smat-blue-lt text-smat-blue',
    inspector: 'bg-smat-orange-lt text-smat-orange',
    service_center: 'bg-smat-green-lt text-smat-green',
    payment: 'bg-smat-purple-lt text-smat-purple',
    admin: 'bg-smat-teal-lt text-smat-teal',
};
const ROLE_LABELS = {
    cs_officer: 'CS',
    inspector: 'IN',
    service_center: 'SC',
    payment: 'PM',
    admin: 'AD',
};
function ChatWindow({ woId, room, onBack, }) {
    const { messages, sendMessage, connected, isLoading, bottomRef, currentUserId } = useChat(woId);
    const [input, setInput] = useState('');
    const inputRef = useRef(null);
    const handleSend = () => {
        if (!input.trim())
            return;
        sendMessage(input);
        setInput('');
        inputRef.current?.focus();
    };
    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };
    return (_jsxs("div", { className: "flex flex-col h-full", children: [_jsxs("div", { className: "flex items-center gap-3 px-4 py-3 border-b border-smat-border flex-shrink-0", children: [_jsx("button", { onClick: onBack, className: "md:hidden text-smat-text3 hover:text-smat-text mr-1 text-[18px] leading-none", children: "\u2190" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "font-mono text-[13px] font-bold text-smat-blue leading-none", children: room.wo_number }), _jsxs("p", { className: "text-[11px] text-smat-text2 mt-0.5", children: [room.plate, " \u00B7 ", room.vehicle_brand] })] }), _jsx("span", { className: `text-[10px] font-bold ${connected ? 'text-smat-green' : 'text-smat-orange'}`, children: connected ? '● Live' : '○ ...' })] }), _jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-3", children: [isLoading ? (_jsx("div", { className: "text-center text-smat-text3 text-[12px] pt-8", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : messages.length === 0 ? (_jsx("div", { className: "text-center text-smat-text3 text-[12px] pt-8", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 \u0E40\u0E23\u0E34\u0E48\u0E21\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E44\u0E14\u0E49\u0E40\u0E25\u0E22" })) : (messages.map(msg => {
                        const isMe = msg.senderId === currentUserId;
                        const roleColor = ROLE_COLORS[msg.senderRole] ?? 'bg-gray-100 text-gray-600';
                        const roleLabel = ROLE_LABELS[msg.senderRole] ?? msg.senderRole.slice(0, 2).toUpperCase();
                        return (_jsxs("div", { className: `flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`, children: [_jsx("div", { className: `w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-bold ${roleColor}`, children: roleLabel }), _jsxs("div", { className: `max-w-[65%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`, children: [!isMe && (_jsx("p", { className: "text-[10px] font-semibold text-smat-text3 mb-0.5", children: msg.senderName })), _jsx("div", { className: `px-3 py-2 rounded-[10px] text-[13px] ${isMe
                                                ? 'bg-smat-blue text-white rounded-tr-[3px]'
                                                : 'bg-smat-bg border border-smat-border text-smat-text rounded-tl-[3px]'}`, children: msg.body }), _jsx("p", { className: "text-[9px] text-smat-text3 mt-0.5", children: new Date(msg.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) })] })] }, msg.id));
                    })), _jsx("div", { ref: bottomRef })] }), _jsxs("div", { className: "border-t border-smat-border p-3 flex gap-2 flex-shrink-0", children: [_jsx("input", { ref: inputRef, value: input, onChange: e => setInput(e.target.value), onKeyDown: handleKey, placeholder: "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21... (Enter \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2A\u0E48\u0E07)", className: "flex-1 border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" }), _jsx("button", { onClick: handleSend, disabled: !input.trim() || !connected, className: "px-4 py-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-40 transition-all", children: "\u0E2A\u0E48\u0E07" })] })] }));
}
export function Chat2Pane({ avatarClass, title = 'ข้อความ / Chat' }) {
    const { data: rooms = [], isLoading } = useChatRooms();
    const [selectedWoId, setSelectedWoId] = useState(null);
    const selectedRoom = rooms.find(r => r.work_order_id === selectedWoId) ?? null;
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: title }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E2B\u0E49\u0E2D\u0E07\u0E41\u0E0A\u0E17\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E41\u0E15\u0E48\u0E25\u0E30\u0E43\u0E1A\u0E07\u0E32\u0E19" }), _jsxs("div", { className: "flex gap-0 rounded-smat shadow-smat border border-smat-border overflow-hidden bg-white", style: { height: 'calc(100vh - 210px)', minHeight: '400px' }, children: [_jsxs("div", { className: `w-full md:w-72 md:flex-shrink-0 border-r border-smat-border flex flex-col ${selectedWoId ? 'hidden md:flex' : 'flex'}`, children: [_jsxs("div", { className: "px-4 py-3 border-b border-smat-border flex-shrink-0", children: [_jsx("p", { className: "text-[12px] font-bold text-smat-text", children: "\u0E2B\u0E49\u0E2D\u0E07\u0E41\u0E0A\u0E17\u0E02\u0E2D\u0E07\u0E09\u0E31\u0E19" }), _jsxs("p", { className: "text-[10px] text-smat-text3", children: [rooms.length, " \u0E2B\u0E49\u0E2D\u0E07"] })] }), _jsx("div", { className: "flex-1 overflow-y-auto divide-y divide-smat-border", children: isLoading ? (_jsx("div", { className: "p-6 text-center text-[12px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : rooms.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[12px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2B\u0E49\u0E2D\u0E07\u0E41\u0E0A\u0E17" })) : (rooms.map(room => (_jsxs("button", { onClick: () => setSelectedWoId(room.work_order_id), className: `w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-smat-bg ${selectedWoId === room.work_order_id ? 'bg-smat-bg border-l-2 border-smat-blue' : ''}`, children: [_jsx("div", { className: `w-9 h-9 rounded-full flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${avatarClass}`, children: "WO" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("div", { className: "flex items-center justify-between mb-0.5", children: [_jsx("span", { className: "font-mono text-[11px] font-bold text-smat-blue truncate", children: room.wo_number }), room.last_message_at && (_jsx("span", { className: "text-[9px] text-smat-text3 flex-shrink-0 ml-1", children: new Date(room.last_message_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) }))] }), _jsx("p", { className: "text-[11px] font-semibold text-smat-text truncate", children: room.plate }), _jsx("p", { className: "text-[10px] text-smat-text3 truncate", children: room.last_message ?? 'ยังไม่มีข้อความ' })] }), room.unread_count > 0 && (_jsx("div", { className: "flex-shrink-0 min-w-[18px] h-[18px] rounded-full bg-smat-blue text-white text-[9px] font-bold flex items-center justify-center px-1", children: room.unread_count > 99 ? '99+' : room.unread_count }))] }, room.room_id)))) })] }), _jsx("div", { className: `flex-1 flex flex-col min-w-0 ${selectedWoId ? 'flex' : 'hidden md:flex'}`, children: selectedRoom && selectedWoId ? (_jsx(ChatWindow, { woId: selectedWoId, room: selectedRoom, onBack: () => setSelectedWoId(null) })) : (_jsx("div", { className: "flex-1 flex items-center justify-center text-smat-text3 text-[13px] text-center p-8", children: _jsxs("div", { children: [_jsx("p", { className: "text-3xl mb-3", children: "\uD83D\uDCAC" }), _jsx("p", { children: "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2B\u0E49\u0E2D\u0E07\u0E41\u0E0A\u0E17\u0E08\u0E32\u0E01\u0E14\u0E49\u0E32\u0E19\u0E0B\u0E49\u0E32\u0E22\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E23\u0E34\u0E48\u0E21\u0E2A\u0E19\u0E17\u0E19\u0E32" })] }) })) })] })] }));
}
