import { useState, useRef } from 'react';
import { useChatRooms, useChat, type ChatRoom } from '../../hooks/useChat.js';

const ROLE_COLORS: Record<string, string> = {
  cs_officer:     'bg-smat-blue-lt text-smat-blue',
  inspector:      'bg-smat-orange-lt text-smat-orange',
  service_center: 'bg-smat-green-lt text-smat-green',
  payment:        'bg-smat-purple-lt text-smat-purple',
  admin:          'bg-smat-teal-lt text-smat-teal',
};
const ROLE_LABELS: Record<string, string> = {
  cs_officer:     'CS',
  inspector:      'IN',
  service_center: 'SC',
  payment:        'PM',
  admin:          'AD',
};

interface Chat2PaneProps {
  /** Tailwind classes for avatar background+text (e.g. "bg-smat-blue-lt text-smat-blue") */
  avatarClass: string;
  title?: string;
}

function ChatWindow({
  woId,
  room,
  onBack,
}: {
  woId: string;
  room: ChatRoom;
  onBack: () => void;
}) {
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
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-smat-border flex-shrink-0">
        <button onClick={onBack} className="md:hidden text-smat-text3 hover:text-smat-text mr-1 text-[18px] leading-none">←</button>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-[13px] font-bold text-smat-blue leading-none">{room.wo_number}</p>
          <p className="text-[11px] text-smat-text2 mt-0.5">{room.plate} · {room.vehicle_brand}</p>
        </div>
        <span className={`text-[10px] font-bold ${connected ? 'text-smat-green' : 'text-smat-orange'}`}>
          {connected ? '● Live' : '○ ...'}
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <div className="text-center text-smat-text3 text-[12px] pt-8">กำลังโหลด...</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-smat-text3 text-[12px] pt-8">ยังไม่มีข้อความ เริ่มสนทนาได้เลย</div>
        ) : (
          messages.map(msg => {
            const isMe = msg.senderId === currentUserId;
            const roleColor = ROLE_COLORS[msg.senderRole] ?? 'bg-gray-100 text-gray-600';
            const roleLabel = ROLE_LABELS[msg.senderRole] ?? msg.senderRole.slice(0,2).toUpperCase();
            return (
              <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-bold ${roleColor}`}>
                  {roleLabel}
                </div>
                <div className={`max-w-[65%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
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
      <div className="border-t border-smat-border p-3 flex gap-2 flex-shrink-0">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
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
    </div>
  );
}

export function Chat2Pane({ avatarClass, title = 'ข้อความ / Chat' }: Chat2PaneProps) {
  const { data: rooms = [], isLoading } = useChatRooms();
  const [selectedWoId, setSelectedWoId] = useState<string | null>(null);
  const selectedRoom = rooms.find(r => r.work_order_id === selectedWoId) ?? null;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">{title}</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ห้องแชทสำหรับแต่ละใบงาน</p>

      {/* 2-pane layout: hidden on mobile when chat is open */}
      <div className="flex gap-0 rounded-smat shadow-smat border border-smat-border overflow-hidden bg-white" style={{ height: 'calc(100vh - 210px)', minHeight: '400px' }}>

        {/* Left pane — room list */}
        <div className={`w-full md:w-72 md:flex-shrink-0 border-r border-smat-border flex flex-col ${selectedWoId ? 'hidden md:flex' : 'flex'}`}>
          <div className="px-4 py-3 border-b border-smat-border flex-shrink-0">
            <p className="text-[12px] font-bold text-smat-text">ห้องแชทของฉัน</p>
            <p className="text-[10px] text-smat-text3">{rooms.length} ห้อง</p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-smat-border">
            {isLoading ? (
              <div className="p-6 text-center text-[12px] text-smat-text3">กำลังโหลด...</div>
            ) : rooms.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-smat-text3">ยังไม่มีห้องแชท</div>
            ) : (
              rooms.map(room => (
                <button
                  key={room.room_id}
                  onClick={() => setSelectedWoId(room.work_order_id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-smat-bg ${
                    selectedWoId === room.work_order_id ? 'bg-smat-bg border-l-2 border-smat-blue' : ''
                  }`}
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${avatarClass}`}>
                    WO
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-mono text-[11px] font-bold text-smat-blue truncate">{room.wo_number}</span>
                      {room.last_message_at && (
                        <span className="text-[9px] text-smat-text3 flex-shrink-0 ml-1">
                          {new Date(room.last_message_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-smat-text truncate">{room.plate}</p>
                    <p className="text-[10px] text-smat-text3 truncate">{room.last_message ?? 'ยังไม่มีข้อความ'}</p>
                  </div>
                  {room.unread_count > 0 && (
                    <div className="flex-shrink-0 min-w-[18px] h-[18px] rounded-full bg-smat-blue text-white text-[9px] font-bold flex items-center justify-center px-1">
                      {room.unread_count > 99 ? '99+' : room.unread_count}
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right pane — chat window */}
        <div className={`flex-1 flex flex-col min-w-0 ${selectedWoId ? 'flex' : 'hidden md:flex'}`}>
          {selectedRoom && selectedWoId ? (
            <ChatWindow
              woId={selectedWoId}
              room={selectedRoom}
              onBack={() => setSelectedWoId(null)}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-smat-text3 text-[13px] text-center p-8">
              <div>
                <p className="text-3xl mb-3">💬</p>
                <p>เลือกห้องแชทจากด้านซ้ายเพื่อเริ่มสนทนา</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
