import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginPage } from '../pages/LoginPage.js';
// Mock useLogin hook
const mockMutate = vi.fn();
const mockUseLogin = vi.fn(() => ({
    mutate: mockMutate,
    isPending: false,
    isError: false,
}));
vi.mock('../hooks/useAuth.js', () => ({
    useLogin: () => mockUseLogin(),
    useGoogleLogin: () => vi.fn(),
    useLogout: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@react-oauth/google', () => ({
    GoogleOAuthProvider: ({ children }) => children,
    useGoogleLogin: () => vi.fn(),
}));
function renderLoginPage() {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    return render(_jsx(QueryClientProvider, { client: queryClient, children: _jsx(MemoryRouter, { children: _jsx(LoginPage, {}) }) }));
}
describe('LoginPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUseLogin.mockReturnValue({
            mutate: mockMutate,
            isPending: false,
            isError: false,
        });
    });
    it('renders the login form correctly', () => {
        renderLoginPage();
        expect(screen.getByText('SMAT Portal')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('email@smat.co.th')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^เข้าสู่ระบบ$/i })).toBeInTheDocument();
    });
    it('does not render role selector buttons', () => {
        renderLoginPage();
        expect(screen.queryByText('CS Officer')).not.toBeInTheDocument();
        expect(screen.queryByText('Inspector')).not.toBeInTheDocument();
        expect(screen.queryByText('Service Center')).not.toBeInTheDocument();
    });
    it('does not pre-fill email or password fields', () => {
        renderLoginPage();
        const emailInput = screen.getByPlaceholderText('email@smat.co.th');
        const passwordInput = screen.getByPlaceholderText('••••••••');
        expect(emailInput.value).toBe('');
        expect(passwordInput.value).toBe('');
    });
    it('shows validation error on empty email submit', async () => {
        renderLoginPage();
        const emailInput = screen.getByPlaceholderText('email@smat.co.th');
        const submitButton = screen.getByRole('button', { name: /^เข้าสู่ระบบ$/i });
        // Use the native input value setter to bypass react's synthetic event system
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (nativeInputValueSetter) {
            nativeInputValueSetter.call(emailInput, 'not-an-email');
            emailInput.dispatchEvent(new Event('input', { bubbles: true }));
            emailInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
        fireEvent.submit(submitButton.closest('form'));
        await waitFor(() => {
            expect(screen.getByText('อีเมลไม่ถูกต้อง')).toBeInTheDocument();
        });
    });
    it('shows validation error on empty password submit', async () => {
        renderLoginPage();
        const emailInput = screen.getByPlaceholderText('email@smat.co.th');
        const passwordInput = screen.getByPlaceholderText('••••••••');
        const submitButton = screen.getByRole('button', { name: /^เข้าสู่ระบบ$/i });
        // Set valid email but clear password
        fireEvent.change(emailInput, { target: { value: 'admin@smat.co.th' } });
        fireEvent.change(passwordInput, { target: { value: '' } });
        fireEvent.click(submitButton);
        await waitFor(() => {
            expect(screen.getByText('กรุณาใส่รหัสผ่าน')).toBeInTheDocument();
        });
    });
    it('shows error message on failed login', () => {
        mockUseLogin.mockReturnValue({
            mutate: mockMutate,
            isPending: false,
            isError: true,
        });
        renderLoginPage();
        expect(screen.getByText('อีเมลหรือรหัสผ่านไม่ถูกต้อง')).toBeInTheDocument();
    });
    it('shows loading state when login is pending', () => {
        mockUseLogin.mockReturnValue({
            mutate: mockMutate,
            isPending: true,
            isError: false,
        });
        renderLoginPage();
        expect(screen.getByText('กำลังเข้าสู่ระบบ...')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /กำลังเข้าสู่ระบบ.../i })).toBeDisabled();
    });
    it('calls login.mutate when form is submitted with valid data', async () => {
        renderLoginPage();
        fireEvent.change(screen.getByPlaceholderText('email@smat.co.th'), { target: { value: 'admin@smat.co.th' } });
        fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'Admin@1234' } });
        fireEvent.click(screen.getByRole('button', { name: /^เข้าสู่ระบบ$/i }));
        await waitFor(() => {
            expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({ email: 'admin@smat.co.th', password: 'Admin@1234' }));
        });
    });
});
