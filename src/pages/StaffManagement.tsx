import React, { useState, useEffect } from "react";
import { 
  Search, 
  UserPlus, 
  Trash2, 
  Shield, 
  Mail,
  MoreVertical,
  X,
  User
} from "lucide-react";
import { User as StaffUser } from "../types";
import { cn } from "../lib/utils";
import { useAuth } from "../AuthContext";
import { useSystem } from "../SystemContext";

export const StaffManagement: React.FC = () => {
  const { user } = useAuth();
  const { isPaused } = useSystem();
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newStaff, setNewStaff] = useState<Partial<StaffUser>>({ role: "seller" });

  const [staffToDelete, setStaffToDelete] = useState<{ id: string, role: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/staff", {
      headers: { "Authorization": `Bearer ${user?.token}` }
    }).then(res => res.json()).then(setStaff);
  }, [user]);

  const filteredStaff = staff.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await fetch("/api/staff", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${user?.token}`
      },
      body: JSON.stringify(newStaff)
    });

    if (response.ok) {
      setIsModalOpen(false);
      setNewStaff({ role: "seller" });
      fetch("/api/staff", {
        headers: { "Authorization": `Bearer ${user?.token}` }
      }).then(res => res.json()).then(setStaff);
    }
  };

  const handleDelete = async () => {
    if (!staffToDelete) return;
    
    if (user?.role === "admin" && staffToDelete.role === "super_admin") {
      setError("Admins cannot remove Super Admins.");
      setStaffToDelete(null);
      setTimeout(() => setError(null), 3000);
      return;
    }

    const response = await fetch(`/api/staff/${staffToDelete.id}`, { 
      method: "DELETE",
      headers: { "Authorization": `Bearer ${user?.token}` }
    });
    if (response.ok) {
      setStaffToDelete(null);
      fetch("/api/staff", {
        headers: { "Authorization": `Bearer ${user?.token}` }
      }).then(res => res.json()).then(setStaff);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
          <p className="text-sm text-gray-500">Register, edit and manage system users</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          disabled={isPaused}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-[#151619] text-white rounded-xl font-bold hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <UserPlus size={18} />
          {isPaused ? "System Paused" : "Register Staff"}
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl text-rose-800 font-bold flex items-center gap-2">
          <Shield size={18} />
          {error}
        </div>
      )}

      {staffToDelete && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-800">
            <Shield size={20} />
            <p className="text-sm font-bold">Are you sure you want to remove this staff member?</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleDelete}
              className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700 transition-all"
            >
              Yes, Remove
            </button>
            <button 
              onClick={() => setStaffToDelete(null)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-300 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStaff.map(member => (
          <div key={member.id} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all group relative">
            <div className="flex items-start justify-between mb-4">
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center",
                member.role === "super_admin" ? "bg-purple-50 text-purple-600" :
                member.role === "admin" ? "bg-blue-50 text-blue-600" : "bg-emerald-50 text-emerald-600"
              )}>
                {member.role === "super_admin" ? <Shield size={24} /> : <User size={24} />}
              </div>
              <button 
                onClick={() => setStaffToDelete({ id: member.id, role: member.role })}
                disabled={isPaused}
                className="p-2 text-gray-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100 disabled:opacity-0"
              >
                <Trash2 size={18} />
              </button>
            </div>
            
            <h3 className="text-lg font-bold text-gray-900">{member.name}</h3>
            <div className="flex items-center gap-2 text-gray-400 text-sm mt-1 mb-4">
              <Mail size={14} />
              {member.email}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-50">
              <span className={cn(
                "text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full",
                member.role === "super_admin" ? "bg-purple-100 text-purple-700" :
                member.role === "admin" ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"
              )}>
                {member.role.replace('_', ' ')}
              </span>
              <span className="text-[10px] text-gray-400 font-medium">ID: {member.id}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Register Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Register New Staff</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Full Name</label>
                <input 
                  required
                  type="text" 
                  value={newStaff.name || ""}
                  onChange={(e) => setNewStaff(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Username</label>
                  <input 
                    required
                    type="text" 
                    value={newStaff.username || ""}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, username: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Password</label>
                  <input 
                    required
                    type="password" 
                    value={newStaff.password || ""}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Email Address</label>
                <input 
                  required
                  type="email" 
                  value={newStaff.email || ""}
                  onChange={(e) => setNewStaff(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">System Role</label>
                <select 
                  value={newStaff.role || "seller"}
                  onChange={(e) => setNewStaff(prev => ({ ...prev, role: e.target.value as any }))}
                  className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                >
                  <option value="seller">Seller</option>
                  <option value="admin">Admin</option>
                  {user?.role === "super_admin" && <option value="super_admin">Super Admin</option>}
                </select>
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-3 bg-[#151619] text-white font-bold rounded-xl hover:bg-black transition-all"
                >
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

