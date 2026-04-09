/**
 * Application configuration context — app-level settings for the DEF platform.
 * @module AppConfigContext
 */
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { DEF_PILLARS, type Pillar } from '../data/mockData';

export interface AppConfig {
  appName: string;
  frameworkName: string;
  orgName: string;
  pillars: Pillar[];
  ragThresholds: {
    green: number;  // score >= this → Green
    amber: number;  // score >= this → Amber, else Red
  };
  auditCompletionTarget: number; // % target per month (e.g. 85)
}

const DEFAULT_CONFIG: AppConfig = {
  appName:       'Delivery Excellence Framework',
  frameworkName: 'Kainos DEF',
  orgName:       'Kainos',
  pillars:       DEF_PILLARS,
  ragThresholds: {
    green: 4,
    amber: 3,
  },
  auditCompletionTarget: 85,
};

interface AppConfigContextValue {
  config: AppConfig;
  updateConfig: (updates: Partial<AppConfig>) => void;
  resetConfig: () => void;
}

const AppConfigContext = createContext<AppConfigContextValue | null>(null);

export function AppConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);

  const updateConfig = useCallback((updates: Partial<AppConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
  }, []);

  return (
    <AppConfigContext.Provider value={{ config, updateConfig, resetConfig }}>
      {children}
    </AppConfigContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppConfig(): AppConfigContextValue {
  const ctx = useContext(AppConfigContext);
  if (!ctx) throw new Error('useAppConfig must be used within an AppConfigProvider');
  return ctx;
}
