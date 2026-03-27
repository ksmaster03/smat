import { jsx as _jsx } from "react/jsx-runtime";
const styles = {
    blue: 'bg-smat-blue-lt text-smat-blue border border-blue-200',
    green: 'bg-smat-green-lt text-smat-green border border-green-200',
    orange: 'bg-smat-orange-lt text-smat-orange border border-yellow-200',
    red: 'bg-smat-red-lt text-smat-red border border-red-200',
    purple: 'bg-smat-purple-lt text-smat-purple border border-purple-200',
    teal: 'bg-smat-teal-lt text-smat-teal border border-cyan-200',
    gray: 'bg-smat-bg text-smat-text2 border border-smat-border',
};
export function Badge({ children, variant = 'gray' }) {
    return (_jsx("span", { className: `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${styles[variant]}`, children: children }));
}
