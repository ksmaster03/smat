import { useNavigate } from 'react-router-dom';
import { useChatRooms } from '../../hooks/useChat.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

export function ServiceMessages() {
  const navigate = useNavigate();
  const { data: rooms = [], isLoading } = useChatRooms();

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ข้อความ / Chat</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ห้องแชทสำหรับแต่ละใบงาน</p>

      <Card>
        <CardHeader title="รายการห้องแชท" subtitle={`${rooms.length} ห้อง`} />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
          ) : rooms.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">
              ยังไม่มีห้องแชท — ห้องแชทจะสร้างอัตโนมัติเมื่อมีการสนทนา
            </div>
          ) : (
            <div className="divide-y divide-smat-border">
              {rooms.map(room => (
                <button
                  key={room.room_id}
                  onClick={() => navigate(`/service/chat/${room.work_order_id}`)}
                  className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-smat-bg text-left transition-colors"
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-smat-green-lt text-smat-green flex items-center justify-center font-bold text-[12px] flex-shrink-0">
                    WO
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-mono text-[12px] font-bold text-smat-blue">
                        {room.wo_number}
                      </span>
                      {room.last_message_at && (
                        <span className="text-[10px] text-smat-text3 flex-shrink-0">
                          {new Date(room.last_message_at).toLocaleTimeString('th-TH', {
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] font-semibold text-smat-text truncate">
                      {room.plate} · {room.vehicle_brand}
                    </p>
                    <p className="text-[11px] text-smat-text3 truncate mt-0.5">
                      {room.last_message ?? 'ยังไม่มีข้อความ'}
                    </p>
                  </div>

                  {/* Unread badge */}
                  {room.unread_count > 0 && (
                    <div className="flex-shrink-0 min-w-[20px] h-5 rounded-full bg-smat-green text-white text-[10px] font-bold flex items-center justify-center px-1.5">
                      {room.unread_count > 99 ? '99+' : room.unread_count}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
