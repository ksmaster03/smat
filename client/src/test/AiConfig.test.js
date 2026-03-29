import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AiConfig } from '../pages/admin/AiConfig.js';
const mockConfig = {
    model: 'claude-sonnet-4-6',
    temperature: 0.2,
    confidence_threshold: 80,
    max_tokens: 2048,
    system_prompt: 'You are an AI assistant for SMAT.',
    extraction_prompt: 'Extract line items from the quotation.',
};
const mockMutate = vi.fn();
vi.mock('../hooks/useAiConfig.js', () => ({
    useAiConfig: () => ({ data: mockConfig, isLoading: false }),
    useSaveAiConfig: () => ({ mutate: mockMutate, isPending: false, isSuccess: false }),
}));
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(AiConfig, {}) }) }));
}
describe('AiConfig page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('AI Chatbot Config')).toBeInTheDocument();
    });
    it('renders Model Settings section', () => {
        renderPage();
        expect(screen.getByText('Model Settings')).toBeInTheDocument();
    });
    it('renders Prompt Templates section', () => {
        renderPage();
        expect(screen.getByText('Prompt Templates')).toBeInTheDocument();
    });
    it('renders model dropdown with options', () => {
        renderPage();
        const select = screen.getByRole('combobox');
        expect(select).toBeInTheDocument();
        expect(screen.getByText('Claude Sonnet 4.6 (Latest)')).toBeInTheDocument();
        expect(screen.getByText('Claude Haiku 4.5')).toBeInTheDocument();
        expect(screen.getByText('GPT-4o')).toBeInTheDocument();
    });
    it('renders temperature slider', () => {
        renderPage();
        const sliders = screen.getAllByRole('slider');
        expect(sliders.length).toBeGreaterThanOrEqual(2); // temperature + confidence
    });
    it('renders temperature label with value', () => {
        renderPage();
        expect(screen.getByText('Temperature')).toBeInTheDocument();
        expect(screen.getByText('0.2')).toBeInTheDocument();
    });
    it('renders confidence threshold label', () => {
        renderPage();
        expect(screen.getByText('Confidence Threshold')).toBeInTheDocument();
        expect(screen.getByText('80%')).toBeInTheDocument();
    });
    it('renders system prompt textarea with value', () => {
        renderPage();
        const textarea = screen.getByDisplayValue('You are an AI assistant for SMAT.');
        expect(textarea).toBeInTheDocument();
    });
    it('renders extraction prompt textarea', () => {
        renderPage();
        const textarea = screen.getByDisplayValue('Extract line items from the quotation.');
        expect(textarea).toBeInTheDocument();
    });
    it('save button is disabled when form is not dirty', () => {
        renderPage();
        const saveBtn = screen.getByText('💾 บันทึกการตั้งค่า');
        expect(saveBtn).toBeDisabled();
    });
    it('save button enables when a field is changed', () => {
        renderPage();
        const slider = screen.getAllByRole('slider')[0];
        fireEvent.change(slider, { target: { value: '0.5' } });
        const saveBtn = screen.getByText('💾 บันทึกการตั้งค่า');
        expect(saveBtn).not.toBeDisabled();
    });
    it('renders max tokens input', () => {
        renderPage();
        expect(screen.getByDisplayValue('2048')).toBeInTheDocument();
    });
});
