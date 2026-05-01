import React, { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { cn } from "../lib/utils";
import { 
  TrendingUp, 
  DollarSign, 
  Package, 
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [inventory, setInventory] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/sales/stats", {
      headers: { "Authorization": `Bearer ${user?.token}` }
    }).then(res => res.json()).then(setStats);
    fetch("/api/inventory", {
      headers: { "Authorization": `Bearer ${user?.token}` }
    }).then(res => res.json()).then(setInventory);
  }, [user]);

  const lowStockItems = inventory.filter(item => item.stock <= item.minThreshold);

  const chartData = stats?.monthlySales ? Object.entries(stats.monthlySales).map(([month, amount]) => {
    const [year, monthNum] = month.split('-');
    const monthName = new Date(parseInt(year), parseInt(monthNum) - 1).toLocaleString('en-US', { month: 'short' });
    return {
      name: `${monthName} ${year}`,
      revenue: amount
    };
  }).sort((a, b) => a.name.localeCompare(b.name)) : [];

  const currentMonthName = new Date().toLocaleString('en-US', { month: 'long' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">System Overview</h1>
        <div className="text-sm text-gray-500 font-medium">
          {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </div>
      </div>

      {/* Financial Masking: Only Admin/Super Admin see these */}
      {(user?.role === "admin" || user?.role === "super_admin") && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <StatCard 
            title="Total Revenue" 
            value={`₦${stats?.totalRevenue?.toLocaleString() || '0'}`} 
            change="+12.5%" 
            isPositive={true}
            icon={DollarSign}
            color="bg-blue-500"
          />
          <StatCard 
            title={`${currentMonthName} Revenue`} 
            value={`₦${stats?.currentMonthRevenue?.toLocaleString() || '0'}`} 
            change="+18.2%" 
            isPositive={true}
            icon={TrendingUp}
            color="bg-emerald-500"
          />
          <StatCard 
            title="Net Sales (Est.)" 
            value={`₦${(stats?.totalRevenue * 0.85)?.toLocaleString() || '0'}`} 
            change="+8.2%" 
            isPositive={true}
            icon={TrendingUp}
            color="bg-indigo-500"
          />
          <StatCard 
            title="Inventory Value" 
            value={`₦${inventory.reduce((sum, i) => sum + (i.price * i.stock), 0).toLocaleString()}`} 
            change="-2.4%" 
            isPositive={false}
            icon={Package}
            color="bg-amber-500"
          />
          <StatCard 
            title="Low Stock Alerts" 
            value={lowStockItems.length.toString()} 
            change={lowStockItems.length > 0 ? "Action Required" : "All Good"} 
            isPositive={lowStockItems.length === 0}
            icon={AlertTriangle}
            color="bg-rose-500"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-900">Revenue Performance</h3>
            <select className="text-xs font-medium bg-gray-50 border-gray-200 rounded-lg px-2 py-1 outline-none">
              <option>Last 6 Months</option>
              <option>Last Year</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData.length > 0 ? chartData : [{name: 'Jan', revenue: 4000}, {name: 'Feb', revenue: 3000}, {name: 'Mar', revenue: 5000}]}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00FF00" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00FF00" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#999'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#999'}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#00FF00" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts List */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Critical Stock</h3>
          <div className="space-y-4">
            {lowStockItems.length > 0 ? lowStockItems.map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-rose-50 border border-rose-100 rounded-xl animate-pulse">
                <div>
                  <p className="text-sm font-bold text-rose-900">{item.name}</p>
                  <p className="text-[10px] text-rose-700 uppercase tracking-wider">{item.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-rose-900">{item.stock}</p>
                  <p className="text-[10px] text-rose-700">Left</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-12">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Package size={24} />
                </div>
                <p className="text-sm text-gray-500">All stock levels are healthy</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ 
  title: string, 
  value: string, 
  change: string, 
  isPositive: boolean,
  icon: any,
  color: string
}> = ({ title, value, change, isPositive, icon: Icon, color }) => (
  <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between mb-4">
      <div className={cn("p-2 rounded-xl text-white", color)}>
        <Icon size={20} />
      </div>
      <div className={cn(
        "flex items-center text-xs font-bold px-2 py-1 rounded-full",
        isPositive ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
      )}>
        {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        {change}
      </div>
    </div>
    <h3 className="text-sm font-medium text-gray-500">{title}</h3>
    <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
  </div>
);
