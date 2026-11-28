import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  appendBrowserCompatibilityScan,
  BrowserCompatibilityScan,
  BrowserFeatureCheck,
  createBrowserCompatibilityScan,
  getUnsupportedFeatureKey,
  parseBrowserCompatibilityHistory,
  runBrowserCompatibilityChecks,
  shouldShowBrowserWarning,
} from "@/lib/browserCompatibility";

const dismissalStorageKey = "browser-warning-dismissed";
const scanHistoryStorageKey = "browser-compatibility-scan-history";
const readDismissal = () => {
  try { return sessionStorage.getItem(dismissalStorageKey); } catch { return null; }
};
const readScanHistory = () => {
  try { return parseBrowserCompatibilityHistory(localStorage.getItem(scanHistoryStorageKey)); } catch { return []; }
};

const BrowserCompatibilityContext = createContext<{
  checks: BrowserFeatureCheck[];
  scanHistory: BrowserCompatibilityScan[];
  warningVisible: boolean;
  refresh: () => void;
  dismiss: () => void;
} | null>(null);

export const BrowserCompatibilityProvider = ({ children }: { children: React.ReactNode }) => {
  const [checks, setChecks] = useState(runBrowserCompatibilityChecks);
  const [scanHistory, setScanHistory] = useState(readScanHistory);
  const [dismissedKey, setDismissedKey] = useState(readDismissal);
  const initialScanRecorded = useRef(false);
  const recordScan = useCallback((nextChecks: BrowserFeatureCheck[]) => {
    const scan = createBrowserCompatibilityScan(nextChecks);
    setScanHistory(current => appendBrowserCompatibilityScan(current, scan));
  }, []);

  useEffect(() => {
    try { localStorage.setItem(scanHistoryStorageKey, JSON.stringify(scanHistory)); } catch { /* In-memory history still works. */ }
  }, [scanHistory]);

  useEffect(() => {
    if (initialScanRecorded.current) return;
    initialScanRecorded.current = true;
    recordScan(checks);
  }, [checks, recordScan]);

  const dismiss = () => {
    const key = getUnsupportedFeatureKey(checks);
    setDismissedKey(key);
    try { sessionStorage.setItem(dismissalStorageKey, key); } catch { /* In-memory dismissal still works. */ }
  };
  return <BrowserCompatibilityContext.Provider value={{
    checks, scanHistory, warningVisible: shouldShowBrowserWarning(checks, dismissedKey), dismiss,
    refresh: () => {
      const nextChecks = runBrowserCompatibilityChecks();
      setChecks(nextChecks);
      recordScan(nextChecks);
    },
  }}>{children}</BrowserCompatibilityContext.Provider>;
};

export const useBrowserCompatibility = () => {
  const context = useContext(BrowserCompatibilityContext);
  if (!context) throw new Error("BrowserCompatibilityProvider is required");
  return context;
};