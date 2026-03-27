import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}
interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`bg-white border border-smat-border rounded-smat shadow-smat ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: CardHeaderProps) {
  return (
    <div className="px-5 py-3.5 border-b border-smat-border flex justify-between items-center">
      <div>
        <p className="text-[13px] font-bold text-smat-text">{title}</p>
        {subtitle && <p className="text-[11px] text-smat-text3">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ children, className = '' }: CardProps) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
