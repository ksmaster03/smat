import { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useChat } from '../../hooks/useChat.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

const ROLE_COLORS: Record<string, string> = {
  cs_officer:     'bg-smat-blue-lt text-smat-blue',
  inspector:      'bg-smat-orange-lt text-smat-orange',
  service_center: 'bg-smat-green-lt text-smat-green',
  payment:        'bg-smat-purple-lt text-smat-purple',
  admin:          'bg-smat-teal-lt text-smat-teal',
};

const ROLE_LABELS: Record<string, string> = {
  cs_officer:     'CS',
  inspector:      'Inspector',
  service_center: 'Service',
  payment:        'Payment',
  admin:          'Admin',
};

export function ChatPage() {
  const { woId } = useParams<{ woId: string }>();
  const { messages, sendMessage, connected, isLoading, bottomRef, currentUserId } = useChat(woId);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput('');
    inputRef.current?.focus();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-54px-56px)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-0.5">ห้องแชท WO</h1>
          <p className="text-[12px] text-smat-text3">
            {connected
              ? <span className="text-smat-green font-semibold">● เชื่อมต่อแล้ว (Real-time)</span>
              : <span className="text-smat-orange font-semibold">○ กำลังเชื่อมต่อ...</span>}
          </p>
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="text-center text-smat-text3 text-[12px] pt-8">กำลังโหลดข้อความ...</div>
          ) : messages.length === 0 ? (
            <div className="text-center text-smat-text3 text-[12px] pt-8">ยังไม่มีข้อความ เริ่มสนทนาได้เลย</div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === currentUserId;
              const roleColor = ROLE_COLORS[msg.senderRole] ?? 'bg-gray-100 text-gray-600';
              const roleLabel = ROLE_LABELS[msg.senderRole] ?? msg.senderRole;

              return (
                <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                  {/* Avatar */}
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-bold ${roleColor}`}>
                    {roleLabel.slice(0,2).toUpperCase()}
                  </div>
                  {/* Bubble */}
                  <div className={`max-w-[65%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!isMe && (
                      <p className="text-[10px] font-semibold text-smat-text3 mb-0.5">{msg.senderName}</p>
                    )}
                    <div className={`px-3 py-2 rounded-[10px] text-[13px] ${
                      isMe
                        ? 'bg-smat-blue text-white rounded-tr-[3px]'
                        : 'bg-smat-bg border border-smat-border text-smat-text rounded-tl-[3px]'
                    }`}>
                      {msg.body}
                    </div>
                    <p className="text-[9px] text-smat-text3 mt-0.5">
                      {new Date(msg.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-smat-border p-3 flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="พิมพ์ข้อความ... (Enter เพื่อส่ง)"
            className="flex-1 border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || !connected}
            className="px-4 py-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-40 transition-all"
          >
            ส่ง
          </button>
        </div>
      </Card>
    </div>
  );
}
