import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useChat } from '../../hooks/useChat.js';
import { Card } from '../../components/ui/Card.js';
const ROLE_COLORS = {
    cs_officer: 'bg-smat-blue-lt text-smat-blue',
    inspector: 'bg-smat-orange-lt text-smat-orange',
    service_center: 'bg-smat-green-lt text-smat-green',
    payment: 'bg-smat-purple-lt text-smat-purple',
    admin: 'bg-smat-teal-lt text-smat-teal',
};
const ROLE_LABELS = {
    cs_officer: 'CS',
    inspector: 'Inspector',
    service_center: 'Service',
    payment: 'Payment',
    admin: 'Admin',
};
export function ChatPage() {
    const { woId } = useParams();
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
    return (_jsxs("div", { className: "flex flex-col h-[calc(100vh-54px-56px)]", children: [_jsx("div", { className: "flex items-center justify-between mb-4", children: _jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-0.5", children: "\u0E2B\u0E49\u0E2D\u0E07\u0E41\u0E0A\u0E17 WO" }), _jsx("p", { className: "text-[12px] text-smat-text3", children: connected
                                ? _jsx("span", { className: "text-smat-green font-semibold", children: "\u25CF \u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27 (Real-time)" })
                                : _jsx("span", { className: "text-smat-orange font-semibold", children: "\u25CB \u0E01\u0E33\u0E25\u0E31\u0E07\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D..." }) })] }) }), _jsxs(Card, { className: "flex-1 flex flex-col overflow-hidden", children: [_jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-3", children: [isLoading ? (_jsx("div", { className: "text-center text-smat-text3 text-[12px] pt-8", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21..." })) : messages.length === 0 ? (_jsx("div", { className: "text-center text-smat-text3 text-[12px] pt-8", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 \u0E40\u0E23\u0E34\u0E48\u0E21\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E44\u0E14\u0E49\u0E40\u0E25\u0E22" })) : (messages.map((msg) => {
                                const isMe = msg.senderId === currentUserId;
                                const roleColor = ROLE_COLORS[msg.senderRole] ?? 'bg-gray-100 text-gray-600';
                                const roleLabel = ROLE_LABELS[msg.senderRole] ?? msg.senderRole;
                                return (_jsxs("div", { className: `flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`, children: [_jsx("div", { className: `w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-bold ${roleColor}`, children: roleLabel.slice(0, 2).toUpperCase() }), _jsxs("div", { className: `max-w-[65%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`, children: [!isMe && (_jsx("p", { className: "text-[10px] font-semibold text-smat-text3 mb-0.5", children: msg.senderName })), _jsx("div", { className: `px-3 py-2 rounded-[10px] text-[13px] ${isMe
                                                        ? 'bg-smat-blue text-white rounded-tr-[3px]'
                                                        : 'bg-smat-bg border border-smat-border text-smat-text rounded-tl-[3px]'}`, children: msg.body }), _jsx("p", { className: "text-[9px] text-smat-text3 mt-0.5", children: new Date(msg.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) })] })] }, msg.id));
                            })), _jsx("div", { ref: bottomRef })] }), _jsxs("div", { className: "border-t border-smat-border p-3 flex gap-2", children: [_jsx("input", { ref: inputRef, value: input, onChange: (e) => setInput(e.target.value), onKeyDown: handleKey, placeholder: "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21... (Enter \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2A\u0E48\u0E07)", className: "flex-1 border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" }), _jsx("button", { onClick: handleSend, disabled: !input.trim() || !connected, className: "px-4 py-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-40 transition-all", children: "\u0E2A\u0E48\u0E07" })] })] })] }));
}
