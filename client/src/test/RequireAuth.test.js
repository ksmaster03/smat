import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/RequireAuth.js';
// Mock useAuthStore
const mockUseAuthStore = vi.fn();
vi.mock('../stores/auth.js', () => ({
    useAuthStore: (selector) => selector({ user: mockUseAuthStore() }),
}));
function renderWithRouter(user, allowedRoles, initialPath = '/protected') {
    mockUseAuthStore.mockReturnValue(user);
    return render(_jsx(MemoryRouter, { initialEntries: [initialPath], children: _jsxs(Routes, { children: [_jsx(Route, { path: "/protected", element: _jsx(RequireAuth, { allowedRoles: allowedRoles, children: _jsx("div", { "data-testid": "protected-content", children: "Protected Content" }) }) }), _jsx(Route, { path: "/login", element: _jsx("div", { "data-testid": "login-page", children: "Login Page" }) }), _jsx(Route, { path: "/unauthorized", element: _jsx("div", { "data-testid": "unauthorized-page", children: "Unauthorized" }) })] }) }));
}
describe('RequireAuth component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it('redirects to /login when user is not authenticated (null)', () => {
        renderWithRouter(null);
        expect(screen.getByTestId('login-page')).toBeInTheDocument();
        expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    });
    it('redirects to /login when user is undefined', () => {
        renderWithRouter(undefined);
        expect(screen.getByTestId('login-page')).toBeInTheDocument();
        expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    });
    it('renders children when user is authenticated and no role restriction', () => {
        renderWithRouter({ id: '1', email: 'admin@smat.co.th', role: 'admin', fullName: 'Admin' });
        expect(screen.getByTestId('protected-content')).toBeInTheDocument();
        expect(screen.queryByTestId('login-page')).not.toBeInTheDocument();
    });
    it('renders children when user role is in allowedRoles', () => {
        renderWithRouter({ id: '2', email: 'cs@smat.co.th', role: 'cs_officer', fullName: 'CS' }, ['cs_officer', 'admin']);
        expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    });
    it('redirects to /unauthorized when user role is not in allowedRoles', () => {
        renderWithRouter({ id: '3', email: 'insp@smat.co.th', role: 'inspector', fullName: 'Inspector' }, ['cs_officer', 'admin']);
        expect(screen.getByTestId('unauthorized-page')).toBeInTheDocument();
        expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    });
    it('redirects to /unauthorized when service_center tries admin route', () => {
        renderWithRouter({ id: '4', email: 'sc@smat.co.th', role: 'service_center', fullName: 'SC' }, ['admin']);
        expect(screen.getByTestId('unauthorized-page')).toBeInTheDocument();
    });
    it('redirects to /unauthorized when payment user tries inspector route', () => {
        renderWithRouter({ id: '5', email: 'pay@smat.co.th', role: 'payment', fullName: 'Pay' }, ['inspector']);
        expect(screen.getByTestId('unauthorized-page')).toBeInTheDocument();
    });
    it('allows admin access to admin-only routes', () => {
        renderWithRouter({ id: '6', email: 'admin@smat.co.th', role: 'admin', fullName: 'Admin' }, ['admin']);
        expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    });
    it('allows multiple roles to access a shared route', () => {
        const allowedRoles = ['cs_officer', 'inspector', 'admin'];
        // Test each allowed role
        for (const role of allowedRoles) {
            mockUseAuthStore.mockReturnValue({ id: '7', email: `${role}@smat.co.th`, role, fullName: role });
            const { unmount } = render(_jsx(MemoryRouter, { initialEntries: ['/protected'], children: _jsxs(Routes, { children: [_jsx(Route, { path: "/protected", element: _jsx(RequireAuth, { allowedRoles: allowedRoles, children: _jsxs("div", { "data-testid": `content-${role}`, children: ["Content for ", role] }) }) }), _jsx(Route, { path: "/unauthorized", element: _jsx("div", { children: "Unauthorized" }) })] }) }));
            expect(screen.getByTestId(`content-${role}`)).toBeInTheDocument();
            unmount();
        }
    });
});
