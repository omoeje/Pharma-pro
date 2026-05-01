import React, { useState, useEffect } from "react";
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart, 
  CheckCircle2,
  X
} from "lucide-react";
import { useAuth } from "../AuthContext";
import { useSystem } from "../SystemContext";
import { InventoryItem } from "../types";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";

export const POS: React.FC = () => {
  const { user } = useAuth();
  const { isPaused } = useSystem();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<{ item: InventoryItem, quantity: number }[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/inventory", {
      headers: { "Authorization": `Bearer ${user?.token}` }
    }).then(res => res.json()).then(setInventory);
  }, [user]);

  const filteredItems = inventory.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.category.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (item: InventoryItem) => {
    if (isPaused || item.stock <= 0) return;
    setError("");
    setCart(prev => {
      const existing = prev.find(i => i.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stock) return prev;
        return prev.map(i => i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.item.id !== id));
    setError("");
  };

  const updateQuantity = (id: string, delta: number) => {
    setError("");
    setCart(prev => prev.map(i => {
      if (i.item.id === id) {
        const newQty = Math.max(1, Math.min(i.item.stock, i.quantity + delta));
        return { ...i, quantity: newQty };
      }
      return i;
    }));
  };

  const total = cart.reduce((sum, i) => sum + (i.item.price * i.quantity), 0);

  const handleCheckout = async () => {
    if (isPaused || cart.length === 0) return;
    if (!customerName.trim()) {
      setError("Please enter a customer name.");
      return;
    }
    
    setError("");
    const response = await fetch("/api/sales", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${user?.token}`
      },
      body: JSON.stringify({
        items: cart.map(i => ({ id: i.item.id, quantity: i.quantity })),
        total,
        customerName,
        sellerName: user?.name
      })
    });

    if (response.ok) {
      setIsSuccess(true);
      setCart([]);
      setCustomerName("");
      // Refresh inventory
      fetch("/api/inventory", {
        headers: { "Authorization": `Bearer ${user?.token}` }
      }).then(res => res.json()).then(setInventory);
      setTimeout(() => setIsSuccess(false), 3000);
    } else {
      const data = await response.json();
      setError(data.error || "Failed to process sale.");
    }
  };

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6 overflow-hidden">
      {/* Product Selection */}
      <div className="flex-1 flex flex-col min-w-0">
        {isPaused && (
          <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-800">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <X size={20} />
            </div>
            <div>
              <p className="font-bold">System Paused</p>
              <p className="text-xs">Sales are temporarily disabled for maintenance.</p>
            </div>
          </div>
        )}
        <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Point of Sale</h1>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Search items..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#00FF00]/20 focus:border-[#00FF00]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto pr-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredItems.map(item => (
              <button
                key={item.id}
                onClick={() => addToCart(item)}
                disabled={isPaused || item.stock <= 0}
                className={cn(
                  "p-4 bg-white border border-gray-200 rounded-2xl text-left transition-all hover:shadow-md active:scale-[0.98] group relative overflow-hidden",
                  (isPaused || item.stock <= 0) ? "opacity-50 grayscale cursor-not-allowed" : "hover:border-[#00FF00]"
                )}
              >
                <div className="flex justify-between items-start mb-3">
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                    item.category === "Drug" ? "bg-blue-50 text-blue-600" : "bg-amber-50 text-amber-600"
                  )}>
                    {item.category}
                  </span>
                  <span className="text-lg font-bold text-gray-900">₦{item.price.toLocaleString()}</span>
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{item.name}</h3>
                <div className="flex items-center justify-between mt-4">
                  <p className={cn(
                    "text-xs font-medium",
                    item.stock <= item.minThreshold ? "text-rose-500" : "text-gray-400"
                  )}>
                    Stock: {item.stock}
                  </p>
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center group-hover:bg-[#00FF00] group-hover:text-black transition-colors">
                    <Plus size={16} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cart / Checkout */}
      <div className="w-full lg:w-[400px] bg-white border border-gray-200 rounded-2xl flex flex-col shadow-sm">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart size={20} />
            Current Order
          </h3>
          <span className="text-xs font-bold bg-gray-100 px-2 py-1 rounded-full text-gray-500">
            {cart.length} Items
          </span>
        </div>

        <div className="p-6 border-b border-gray-100">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Customer Name</label>
          <input 
            type="text" 
            placeholder="Enter customer name..." 
            value={customerName}
            onChange={(e) => {
              setCustomerName(e.target.value);
              if (error) setError("");
            }}
            className={cn(
              "w-full px-4 py-2 bg-gray-50 border rounded-xl text-sm outline-none transition-all",
              error ? "border-rose-500 bg-rose-50" : "border-gray-100 focus:bg-white focus:border-[#00FF00]"
            )}
          />
          {error && <p className="text-[10px] text-rose-500 mt-1 font-bold">{error}</p>}
        </div>

        <div className="flex-1 overflow-auto p-6 space-y-4">
          {cart.length > 0 ? cart.map(item => (
            <div key={item.item.id} className="flex gap-4 group">
              <div className="flex-1">
                <h4 className="text-sm font-bold text-gray-900">{item.item.name}</h4>
                <p className="text-xs text-gray-500">₦{item.item.price.toLocaleString()} / unit</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-gray-100 rounded-lg p-1">
                  <button 
                    onClick={() => updateQuantity(item.item.id, -1)}
                    className="p-1 hover:bg-white rounded transition-colors"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                  <button 
                    onClick={() => updateQuantity(item.item.id, 1)}
                    className="p-1 hover:bg-white rounded transition-colors"
                  >
                    <Plus size={12} />
                  </button>
                </div>
                <button 
                  onClick={() => removeFromCart(item.item.id)}
                  className="text-gray-300 hover:text-rose-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          )) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-4">
                <ShoppingCart size={32} />
              </div>
              <p className="text-sm text-gray-400">Your cart is empty</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span>
              <span>₦{total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-lg font-black text-gray-900 pt-2 border-t border-gray-200">
              <span>Total</span>
              <span>₦{total.toLocaleString()}</span>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={isPaused || cart.length === 0}
            className="w-full py-4 bg-[#151619] text-white font-bold rounded-xl hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isPaused ? "System Paused" : "Process Payment"}
          </button>
        </div>
      </div>

      {/* Success Notification */}
      <AnimatePresence>
        {isSuccess && (
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-[100]"
          >
            <CheckCircle2 size={24} />
            <div className="font-bold">Sale Processed Successfully!</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
