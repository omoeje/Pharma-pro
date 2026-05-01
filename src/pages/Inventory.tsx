import React, { useState, useEffect } from "react";
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Filter, 
  Download,
  AlertCircle,
  X,
  Check
} from "lucide-react";
import { InventoryItem } from "../types";
import { cn } from "../lib/utils";
import { useSystem } from "../SystemContext";
import { useAuth } from "../AuthContext";

export const Inventory: React.FC = () => {
  const { user } = useAuth();
  const { isPaused } = useSystem();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<InventoryItem> | null>(null);

  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/inventory", {
      headers: { "Authorization": `Bearer ${user?.token}` }
    }).then(res => res.json()).then(setItems);
  }, [user]);

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingItem?.id ? "PUT" : "POST";
    const url = editingItem?.id ? `/api/inventory/${editingItem.id}` : "/api/inventory";
    
    const response = await fetch(url, {
      method,
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${user?.token}`
      },
      body: JSON.stringify(editingItem)
    });

    if (response.ok) {
      setIsModalOpen(false);
      setEditingItem(null);
      fetch("/api/inventory", {
        headers: { "Authorization": `Bearer ${user?.token}` }
      }).then(res => res.json()).then(setItems);
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    const response = await fetch(`/api/inventory/${itemToDelete}`, { 
      method: "DELETE",
      headers: { "Authorization": `Bearer ${user?.token}` }
    });
    if (response.ok) {
      setItemToDelete(null);
      fetch("/api/inventory", {
        headers: { "Authorization": `Bearer ${user?.token}` }
      }).then(res => res.json()).then(setItems);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-sm text-gray-500">Manage your drug and non-drug stock items</p>
        </div>
        <button 
          onClick={() => { setEditingItem({ category: "Drug", stock: 0, minThreshold: 10, price: 0 }); setIsModalOpen(true); }}
          disabled={isPaused}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-[#151619] text-white rounded-xl font-bold hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={18} />
          {isPaused ? "System Paused" : "Add New Item"}
        </button>
      </div>

      {itemToDelete && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-800">
            <AlertCircle size={20} />
            <p className="text-sm font-bold">Are you sure you want to delete this item? This action is permanent.</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleDelete}
              className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700 transition-all"
            >
              Yes, Delete
            </button>
            <button 
              onClick={() => setItemToDelete(null)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-300 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Search inventory..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-lg text-sm outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors">
              <Filter size={16} />
              Filter
            </button>
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors">
              <Download size={16} />
              Export
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400 border-b border-gray-100">Item Name</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400 border-b border-gray-100">Category</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400 border-b border-gray-100 text-center">Stock</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400 border-b border-gray-100">Price</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400 border-b border-gray-100 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredItems.map(item => (
                <tr key={item.id} className="group hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        item.stock <= item.minThreshold ? "bg-amber-500 animate-gold-pulse" : "bg-emerald-500"
                      )} />
                      <span className="text-sm font-bold text-gray-900">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                      item.category === "Drug" ? "bg-blue-50 text-blue-600" : "bg-amber-50 text-amber-600"
                    )}>
                      {item.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="inline-flex flex-col items-center">
                      <span className={cn(
                        "text-sm font-bold",
                        item.stock <= item.minThreshold ? "text-rose-600" : "text-gray-900"
                      )}>
                        {item.stock}
                      </span>
                      <span className="text-[10px] text-gray-400">min: {item.minThreshold}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-gray-900">₦{item.price.toLocaleString()}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => { setEditingItem(item); setIsModalOpen(true); }}
                        disabled={isPaused}
                        className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => setItemToDelete(item.id)}
                        disabled={isPaused}
                        className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">{editingItem?.id ? "Edit Item" : "Add New Item"}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Item Name</label>
                <input 
                  required
                  type="text" 
                  value={editingItem?.name || ""}
                  onChange={(e) => setEditingItem(prev => ({ ...prev!, name: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Category</label>
                  <select 
                    value={editingItem?.category || "Drug"}
                    onChange={(e) => setEditingItem(prev => ({ ...prev!, category: e.target.value as any }))}
                    className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                  >
                    <option value="Drug">Drug</option>
                    <option value="Non-Drug">Non-Drug</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Price (₦)</label>
                  <input 
                    required
                    type="number" 
                    step="0.01"
                    value={editingItem?.price || 0}
                    onChange={(e) => setEditingItem(prev => ({ ...prev!, price: parseFloat(e.target.value) }))}
                    className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Initial Stock</label>
                  <input 
                    required
                    type="number" 
                    value={editingItem?.stock || 0}
                    onChange={(e) => setEditingItem(prev => ({ ...prev!, stock: parseInt(e.target.value) }))}
                    className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Min Threshold</label>
                  <input 
                    required
                    type="number" 
                    value={editingItem?.minThreshold || 10}
                    onChange={(e) => setEditingItem(prev => ({ ...prev!, minThreshold: parseInt(e.target.value) }))}
                    className="w-full px-4 py-2 bg-gray-50 border-transparent focus:bg-white focus:border-gray-200 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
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
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
