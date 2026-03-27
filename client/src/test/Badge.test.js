import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../components/ui/Badge.js';
describe('Badge component', () => {
    it('renders children content', () => {
        render(_jsx(Badge, { children: "Test Label" }));
        expect(screen.getByText('Test Label')).toBeInTheDocument();
    });
    it('renders with default gray variant when no variant specified', () => {
        const { container } = render(_jsx(Badge, { children: "Default" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-bg');
        expect(span).toHaveClass('text-smat-text2');
    });
    it('renders blue variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "blue", children: "Blue Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-blue-lt');
        expect(span).toHaveClass('text-smat-blue');
        expect(span).toHaveClass('border-blue-200');
    });
    it('renders green variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "green", children: "Green Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-green-lt');
        expect(span).toHaveClass('text-smat-green');
        expect(span).toHaveClass('border-green-200');
    });
    it('renders orange variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "orange", children: "Orange Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-orange-lt');
        expect(span).toHaveClass('text-smat-orange');
    });
    it('renders red variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "red", children: "Red Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-red-lt');
        expect(span).toHaveClass('text-smat-red');
        expect(span).toHaveClass('border-red-200');
    });
    it('renders purple variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "purple", children: "Purple Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-purple-lt');
        expect(span).toHaveClass('text-smat-purple');
        expect(span).toHaveClass('border-purple-200');
    });
    it('renders teal variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "teal", children: "Teal Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-teal-lt');
        expect(span).toHaveClass('text-smat-teal');
        expect(span).toHaveClass('border-cyan-200');
    });
    it('renders gray variant with correct classes', () => {
        const { container } = render(_jsx(Badge, { variant: "gray", children: "Gray Badge" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('bg-smat-bg');
        expect(span).toHaveClass('text-smat-text2');
        expect(span).toHaveClass('border-smat-border');
    });
    it('always includes base badge classes', () => {
        const { container } = render(_jsx(Badge, { variant: "blue", children: "Base Classes" }));
        const span = container.querySelector('span');
        expect(span).toHaveClass('inline-flex');
        expect(span).toHaveClass('items-center');
        expect(span).toHaveClass('rounded-full');
        expect(span).toHaveClass('font-bold');
    });
    it('renders with complex children (React nodes)', () => {
        render(_jsxs(Badge, { variant: "green", children: [_jsx("span", { "data-testid": "icon", children: "\u2713" }), _jsx("span", { "data-testid": "text", children: "Active" })] }));
        expect(screen.getByTestId('icon')).toBeInTheDocument();
        expect(screen.getByTestId('text')).toBeInTheDocument();
    });
});
