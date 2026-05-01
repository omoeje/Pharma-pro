import React, { useState, useEffect } from "react";
import { 
  Database, 
  Pause, 
  Play, 
  RefreshCcw, 
  Search, 
  ShieldAlert,
  Clock,
  FileText
} from "lucide-react";
import { cn } from "../lib/utils";
import { useAuth } from "../AuthContext";

export const DatabaseView: React.FC = () => {
  const { user } = useAuth();
  const [dbData, setDbData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"inventory" | "sales" | "staff" | "audit" | "history">("inventory");
  const [historyMonth, setHistoryMonth] = useState(new Date().getMonth() + 1);
  const [historyYear, setHistoryYear] = useState(new Date().getFullYear());
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const fetchHistory = async () => {
    const res = await fetch(`/api/sales?month=${historyMonth}&year=${historyYear}`, {
      headers: { "Authorization": `Bearer ${user?.token}` }
    });
    const data = await res.json();
    setHistoryData(data);
  };

  useEffect(() => {
    if (activeTab === "history" && user?.token) {
      fetchHistory();
    }
  }, [activeTab, historyMonth, historyYear, user]);

  const fetchDb = async () => {
    if (!user?.token) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/database", {
        headers: { "Authorization": `Bearer ${user?.token}` }
      });
      const data = await res.json();
      setDbData(data);
    } catch (error) {
      console.error("Failed to fetch database", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDb();
  }, [user]);

  const handlePause = async () => {
    const res = await fetch("/api/system/pause", { 
      method: "POST",
      headers: { "Authorization": `Bearer ${user?.token}` }
    });
    const data = await res.json();
    setDbData((prev: any) => ({ ...prev, isSystemPaused: data.isSystemPaused }));
  };

  const handleReset = async () => {
    const res = await fetch("/api/system/reset", { 
      method: "POST",
      headers: { "Authorization": `Bearer ${user?.token}` }
    });
    if (res.ok) {
      setResetSuccess(true);
      setShowResetConfirm(false);
      fetchDb();
      setTimeout(() => setResetSuccess(false), 3000);
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading Database...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Database className="text-[#00FF00]" />
            System Database & Controls
          </h1>
          <p className="text-sm text-gray-500">Direct access to raw system data and maintenance controls</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePause}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all",
              dbData.isSystemPaused 
                ? "bg-emerald-500 text-white hover:bg-emerald-600" 
                : "bg-amber-500 text-white hover:bg-amber-600"
            )}
          >
            {dbData.isSystemPaused ? <Play size={18} /> : <Pause size={18} />}
            {dbData.isSystemPaused ? "Resume System" : "Pause System"}
          </button>
          <button 
            onClick={() => setShowResetConfirm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all"
          >
            <RefreshCcw size={18} />
            Factory Reset
          </button>
        </div>
      </div>

      {showResetConfirm && (
        <div className="bg-rose-50 border border-rose-200 p-6 rounded-2xl space-y-4">
          <div className="flex items-center gap-3 text-rose-800">
            <ShieldAlert size={24} />
            <p className="font-bold">CRITICAL: Factory Reset Confirmation</p>
          </div>
          <p className="text-sm text-rose-700">
            This will wipe all sales records and reset inventory to default settings. 
            This action is permanent and cannot be undone.
          </p>
          <div className="flex gap-3">
            <button 
              onClick={handleReset}
              className="px-4 py-2 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700 transition-all"
            >
              Yes, Reset Everything
            </button>
            <button 
              onClick={() => setShowResetConfirm(false)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {resetSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-emerald-800 font-bold">
          System has been reset to factory settings.
        </div>
      )}

      {dbData.isSystemPaused && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 text-amber-800">
          <ShieldAlert size={24} />
          <div>
            <p className="font-bold">System is Currently Paused</p>
            <p className="text-sm">POS transactions are blocked. Maintenance mode is active.</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100 flex-wrap">
          <TabButton active={activeTab === "inventory"} onClick={() => setActiveTab("inventory")} label="Inventory" count={dbData.inventory.length} />
          <TabButton active={activeTab === "sales"} onClick={() => setActiveTab("sales")} label="Sales" count={dbData.sales.length} />
          <TabButton active={activeTab === "staff"} onClick={() => setActiveTab("staff")} label="Staff" count={dbData.staff.length} />
          <TabButton active={activeTab === "audit"} onClick={() => setActiveTab("audit")} label="Audit Trail" count={dbData.auditTrail.length} />
          <TabButton active={activeTab === "history"} onClick={() => setActiveTab("history")} label="Sales History" count={historyData.length} />
        </div>

        {activeTab === "history" && (
          <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-gray-500 uppercase">Month</label>
              <select 
                value={historyMonth} 
                onChange={(e) => setHistoryMonth(Number(e.target.value))}
                className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-sm outline-none"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-gray-500 uppercase">Year</label>
              <select 
                value={historyYear} 
                onChange={(e) => setHistoryYear(Number(e.target.value))}
                className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-sm outline-none"
              >
                {[2024, 2025, 2026, 2027].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="p-0 overflow-x-auto max-h-[500px]">
          {activeTab === "inventory" && <RawTable data={dbData.inventory} />}
          {activeTab === "sales" && <RawTable data={dbData.sales} />}
          {activeTab === "staff" && <RawTable data={dbData.staff} />}
          {activeTab === "audit" && <RawTable data={dbData.auditTrail} />}
          {activeTab === "history" && <RawTable data={historyData} />}
        </div>
      </div>
    </div>
  );
};

const TabButton: React.FC<{ active: boolean, onClick: () => void, label: string, count: number }> = ({ active, onClick, label, count }) => (
  <button 
    onClick={onClick}
    className={cn(
      "px-6 py-4 text-sm font-bold transition-all border-b-2",
      active ? "border-[#00FF00] text-gray-900 bg-gray-50" : "border-transparent text-gray-400 hover:text-gray-600"
    )}
  >
    {label} <span className="ml-1 text-[10px] opacity-50">({count})</span>
  </button>
);

const RawTable: React.FC<{ data: any[] }> = ({ data }) => {
  if (data.length === 0) return <div className="p-12 text-center text-gray-400">No data records found.</div>;
  
  const headers = Object.keys(data[0]);

  return (
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="bg-gray-50/50">
          {headers.map(h => (
            <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400 border-b border-gray-100">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {data.map((row, i) => (
          <tr key={i} className="hover:bg-gray-50/50 transition-colors">
            {headers.map(h => (
              <td key={h} className="px-6 py-4 text-xs font-mono text-gray-600">
                {typeof row[h] === 'object' ? JSON.stringify(row[h]) : String(row[h])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
