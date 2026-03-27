import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatCard } from '../components/ui/StatCard.js';
describe('StatCard component', () => {
    it('renders label and value', () => {
        render(_jsx(StatCard, { label: "Total WO", value: 42, color: "blue" }));
        expect(screen.getByText('Total WO')).toBeInTheDocument();
        expect(screen.getByText('42')).toBeInTheDocument();
    });
    it('renders string value', () => {
        render(_jsx(StatCard, { label: "Revenue", value: "\u0E3F100,000", color: "green" }));
        expect(screen.getByText('฿100,000')).toBeInTheDocument();
        expect(screen.getByText('Revenue')).toBeInTheDocument();
    });
    it('does not render delta when not provided', () => {
        const { container } = render(_jsx(StatCard, { label: "Score", value: 99, color: "blue" }));
        // Delta triangle chars should not be present
        expect(container.textContent).not.toContain('▲');
        expect(container.textContent).not.toContain('▼');
    });
    it('renders upward delta when deltaUp is true', () => {
        const { container } = render(_jsx(StatCard, { label: "Growth", value: 15, delta: "+5%", deltaUp: true, color: "green" }));
        expect(screen.getByText(/\+5%/)).toBeInTheDocument();
        expect(container.textContent).toContain('▲');
    });
    it('renders downward delta when deltaUp is false', () => {
        const { container } = render(_jsx(StatCard, { label: "Decline", value: 5, delta: "-3%", deltaUp: false, color: "red" }));
        expect(screen.getByText(/-3%/)).toBeInTheDocument();
        expect(container.textContent).toContain('▼');
    });
    it('applies correct top bar color class for blue', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 0, color: "blue" }));
        const topBar = container.querySelector('.bg-smat-blue');
        expect(topBar).toBeInTheDocument();
    });
    it('applies correct top bar color class for green', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 0, color: "green" }));
        const topBar = container.querySelector('.bg-smat-green');
        expect(topBar).toBeInTheDocument();
    });
    it('applies correct top bar color class for red', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 0, color: "red" }));
        const topBar = container.querySelector('.bg-smat-red');
        expect(topBar).toBeInTheDocument();
    });
    it('applies correct top bar color class for orange', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 0, color: "orange" }));
        const topBar = container.querySelector('.bg-smat-orange');
        expect(topBar).toBeInTheDocument();
    });
    it('applies correct top bar color class for purple', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 0, color: "purple" }));
        const topBar = container.querySelector('.bg-smat-purple');
        expect(topBar).toBeInTheDocument();
    });
    it('applies correct number color class for blue', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 10, color: "blue" }));
        const valueEl = container.querySelector('.text-smat-blue');
        expect(valueEl).toBeInTheDocument();
        expect(valueEl?.textContent).toBe('10');
    });
    it('applies green delta color when deltaUp is true', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 5, delta: "+2", deltaUp: true, color: "blue" }));
        const deltaEl = container.querySelector('.text-smat-green');
        expect(deltaEl).toBeInTheDocument();
    });
    it('applies red delta color when deltaUp is false', () => {
        const { container } = render(_jsx(StatCard, { label: "Label", value: 5, delta: "-2", deltaUp: false, color: "blue" }));
        const deltaEl = container.querySelector('.text-smat-red');
        expect(deltaEl).toBeInTheDocument();
    });
});
