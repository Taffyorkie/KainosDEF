/**
 * Authentication context — manages logged-in user identity and project access scope.
 * Uses DEMO_USERS as the user directory. All users share password: Password1.
 * Production: replace with Cognito OIDC / enterprise SSO.
 * @module AuthContext
 */
import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { DEMO_USERS, type DemoUser } from '../data/demoUsers';

interface AuthState {
  user: DemoUser | null;
}

interface AuthContextValue extends AuthState {
  login: (userId: string) => void;
  logout: () => void;
  isDeliveryManager: boolean;
  isSectorLeader: boolean;
  isAccountManager: boolean;
  isPMO: boolean;
  isAdmin: boolean;
  /** True if the user can access the given projectId */
  canAccessProject: (projectId: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null });

  const login = useCallback((userId: string) => {
    const user = DEMO_USERS.find((u) => u.id === userId);
    if (!user) return;
    setState({ user });
  }, []);

  // Auto-initialise with the default demo user (Sector Leader) on mount.
  // In production, this is replaced by Cognito OIDC token validation.
  useEffect(() => {
    login('sl001');
  }, [login]);

  const logout = useCallback(() => {
    setState({ user: null });
  }, []);

  const canAccessProject = useCallback(
    (projectId: string) => {
      if (!state.user) return false;
      const { allowedProjectIds } = state.user;
      if (allowedProjectIds === 'all') return true;
      return allowedProjectIds.includes(projectId);
    },
    [state.user],
  );

  const value: AuthContextValue = {
    user:              state.user,
    login,
    logout,
    isDeliveryManager: state.user?.role === 'delivery-manager',
    isSectorLeader:    state.user?.role === 'sector-leader',
    isAccountManager:  state.user?.role === 'account-manager',
    isPMO:             state.user?.role === 'pmo',
    isAdmin:           state.user?.role === 'admin',
    canAccessProject,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
