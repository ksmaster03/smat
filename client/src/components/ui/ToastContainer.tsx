import { useToastStore, type Toast, type ToastType } from '../../stores/toast.js';

const CONFIG: Record<ToastType, { icon: string; bg: string; border: string; text: string }> = {
  success: { icon: '✓', bg: 'bg-green-50',  border: 'border-green-300', text: 'text-green-800' },
  error:   { icon: '✕', bg: 'bg-red-50',    border: 'border-red-300',   text: 'text-red-800'   },
  warning: { icon: '⚠', bg: 'bg-yellow-50', border: 'border-yellow-300',text: 'text-yellow-800'},
  info:    { icon: 'ℹ', bg: 'bg-blue-50',   border: 'border-blue-300',  text: 'text-blue-800'  },
};

function ToastItem({ toast }: { toast: Toast }) {
  const remove = useToastStore(s => s.remove);
  const c = CONFIG[toast.type];
  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-[10px] border shadow-md min-w-[260px] max-w-[380px] ${c.bg} ${c.border} ${c.text} animate-fade-in`}
    >
      <span className="font-bold text-[14px] flex-shrink-0 mt-0.5">{c.icon}</span>
      <p className="flex-1 text-[13px] font-medium leading-snug">{toast.message}</p>
      <button
        onClick={() => remove(toast.id)}
        className="flex-shrink-0 opacity-50 hover:opacity-100 text-[14px] font-bold ml-1"
      >
        ×
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useToastStore(s => s.toasts);
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
}
