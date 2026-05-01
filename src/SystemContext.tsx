import React, { createContext, useContext, useState, useEffect } from "react";

interface SystemContextType {
  isPaused: boolean;
  checkStatus: () => Promise<void>;
}

const SystemContext = createContext<SystemContextType | undefined>(undefined);

export const SystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPaused, setIsPaused] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const checkStatus = async () => {
    try {
      const res = await fetch("/api/system/status");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setIsPaused(data.isSystemPaused);
      setRetryCount(0); // Reset on success
    } catch (error) {
      // Only log as error if we've retried a few times, otherwise it's just startup noise
      if (retryCount > 2) {
        console.warn("System status check failed (retrying...):", error);
      }
      setRetryCount(prev => prev + 1);
    }
  };

  useEffect(() => {
    // Initial check with a small delay to allow server to warm up
    const initialDelay = setTimeout(checkStatus, 1500);
    
    // Poll every 30 seconds
    const interval = setInterval(checkStatus, 30000);
    
    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
    };
  }, []);

  // If we fail initially, retry more aggressively
  useEffect(() => {
    if (retryCount > 0 && retryCount < 6) {
      const timer = setTimeout(checkStatus, 2000 * retryCount);
      return () => clearTimeout(timer);
    }
  }, [retryCount]);

  return (
    <SystemContext.Provider value={{ isPaused, checkStatus }}>
      {children}
    </SystemContext.Provider>
  );
};

export const useSystem = () => {
  const context = useContext(SystemContext);
  if (!context) throw new Error("useSystem must be used within SystemProvider");
  return context;
};
