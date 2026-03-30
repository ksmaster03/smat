type Color = 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'teal';

const topBar: Record<Color, string> = {
  blue:   'bg-smat-blue',
  green:  'bg-smat-green',
  orange: 'bg-smat-orange',
  red:    'bg-smat-red',
  purple: 'bg-smat-purple',
  teal:   'bg-smat-teal',
};
const numColor: Record<Color, string> = {
  blue:   'text-smat-blue',
  green:  'text-smat-green',
  orange: 'text-smat-orange',
  red:    'text-smat-red',
  purple: 'text-smat-purple',
  teal:   'text-smat-teal',
};

interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  deltaUp?: boolean;
  color: Color;
}

export function StatCard({ label, value, delta, deltaUp, color }: StatCardProps) {
  return (
    <div className="relative bg-white border border-smat-border rounded-smat shadow-smat p-4 overflow-hidden transition-all duration-150 hover:shadow-smat-md hover:-translate-y-0.5 cursor-default">
      <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-smat ${topBar[color]}`} />
      <p className={`font-mono text-3xl font-semibold leading-none mb-1 ${numColor[color]}`}>{value}</p>
      <p className="text-[11px] text-smat-text2 font-semibold">{label}</p>
      {delta && (
        <p className={`text-[10px] font-mono mt-1.5 ${deltaUp ? 'text-smat-green' : 'text-smat-red'}`}>
          {deltaUp ? '▲' : '▼'} {delta}
        </p>
      )}
    </div>
  );
}
