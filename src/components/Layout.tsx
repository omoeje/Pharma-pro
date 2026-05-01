import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Outlet, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { useSystem } from "../SystemContext";
import { cn } from "../lib/utils";
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingCart, 
  LogOut, 
  Menu, 
  X,
  Bell,
  Search,
  Database,
  ShieldAlert,
  History
} from "lucide-react";

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const { isPaused } = useSystem();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard, roles: ["admin", "super_admin"] },
    { name: "POS / Sales", path: "/pos", icon: ShoppingCart, roles: ["seller", "admin", "super_admin"] },
    { name: "Inventory", path: "/inventory", icon: Package, roles: ["admin", "super_admin"] },
    { name: "Staff", path: "/staff", icon: Users, roles: ["admin", "super_admin"] },
    { name: "Sales History", path: "/sales-history", icon: History, roles: ["admin", "super_admin"] },
    { name: "Database", path: "/database", icon: Database, roles: ["super_admin"] },
  ].filter(item => user && item.roles.includes(user.role));

  if (!user) return <Outlet />;

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 bg-[#151619] text-white flex-col">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-xl font-bold tracking-tight text-[#00FF00]">PHARMAFLOW</h1>
          <p className="text-[10px] text-white/50 uppercase tracking-widest mt-1">Inventory System</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium",
                location.pathname === item.path 
                  ? "bg-[#00FF00] text-[#000]" 
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon size={18} />
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-4 py-3 text-white/50">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-[10px] uppercase tracking-tighter">{user.role.replace('_', ' ')}</p>
            </div>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 mt-2 text-sm font-medium text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-[#151619] text-white p-4 flex items-center justify-between">
        <h1 className="text-lg font-bold text-[#00FF00]">PHARMAFLOW</h1>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-[#151619] pt-16">
          <nav className="p-6 space-y-4">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-4 text-xl font-medium text-white"
              >
                <item.icon size={24} />
                {item.name}
              </Link>
            ))}
            <button 
              onClick={logout}
              className="flex items-center gap-4 text-xl font-medium text-red-400 pt-4 border-t border-white/10 w-full"
            >
              <LogOut size={24} />
              Logout
            </button>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search inventory, staff, or sales..." 
                className="w-full pl-10 pr-4 py-2 bg-gray-100 border-transparent focus:bg-white focus:border-gray-300 rounded-lg text-sm outline-none transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            {isPaused && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[10px] font-bold uppercase tracking-wider">
                <ShieldAlert size={14} />
                System Paused
              </div>
            )}
            <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet />
        </div>

        {/* Hidden Footer */}
        <footer 
          className="h-8 bg-gray-100 border-t border-gray-200 flex items-center justify-center cursor-default select-none shrink-0"
        >
          <p className="text-[10px] text-gray-400 uppercase tracking-[0.2em]">
            © 2026 PharmaFlow Systems • v1.0.4
          </p>
        </footer>
      </main>
    </div>
  );
};
