import React, { useState, useEffect } from 'react';
import { LayoutDashboard, ShoppingCart, Package, Printer, Truck, Inbox, X, Download, CheckCircle2, Image as ImageIcon, Lock } from 'lucide-react';

const CURRENCY = "KES";

const Admin = () => {
  // --- AUTH STATE ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authForm, setAuthForm] = useState({ phoneOrEmail: '', password: '' });
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('orders'); 
  const [selectedOrder, setSelectedOrder] = useState(null); 
  const [selectedProduct, setSelectedProduct] = useState(null); 
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  // --- DASHBOARD MATH ---
  const totalRevenue = orders.reduce((sum, order) => sum + (order.amount || 0), 0);
  const submittedCount = orders.filter(o => o.status === 'submitted' || o.status === 'pending').length;
  const printingCount = orders.filter(o => o.status === 'printing').length;
  const deliveredCount = orders.filter(o => o.status === 'delivered').length;
  const productCount = products.length;

  useEffect(() => {
    if (isAuthenticated) {
        fetch('http://localhost:5000/api/orders').then(res => res.json()).then(data => setOrders(data));
        fetch('http://localhost:5000/api/products').then(res => res.json()).then(data => setProducts(data));
    }
  }, [isAuthenticated, activeTab]); 

  // --- LOGIN LOGIC ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
        const res = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(authForm)
        });
        const data = await res.json();
        
        if (res.ok && data.user.role === 'admin') {
            setIsAuthenticated(true);
        } else {
            setAuthError(data.error || 'Access Denied. Admins only.');
        }
    } catch (err) {
        setAuthError("Network error. Is the server running?");
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) });
      if (res.ok) {
        setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        setSelectedOrder(prev => ({ ...prev, status: newStatus }));
      }
    } catch (err) { alert("Failed to update status."); }
  };

  const getStatusBadge = (rawStatus) => {
    const status = rawStatus === 'pending' ? 'submitted' : rawStatus;
    const styles = { submitted: 'bg-amber-100 text-amber-700', printing: 'bg-blue-100 text-blue-700', delivered: 'bg-emerald-100 text-emerald-700' };
    const icons = { submitted: <Inbox size={12} className="mr-1"/>, printing: <Printer size={12} className="mr-1"/>, delivered: <Truck size={12} className="mr-1"/> };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center w-max capitalize ${styles[status] || styles.submitted}`}>{icons[status] || icons.submitted} {status || 'submitted'}</span>;
  };

  // ==========================================
  // ⛔ GATEKEEPER: ADMIN LOGIN SCREEN
  // ==========================================
  if (!isAuthenticated) {
      return (
          <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans relative overflow-hidden">
              <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-indigo-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-50"></div>
              <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-sm relative z-10 animate-in fade-in zoom-in-95 duration-500">
                  <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-6 border border-indigo-100 shadow-sm mx-auto">
                      <Lock size={32} />
                  </div>
                  <h2 className="text-2xl font-black text-center text-slate-800 mb-1">Admin Portal</h2>
                  <p className="text-center text-sm text-slate-500 mb-8">Enter your credentials to manage orders.</p>
                  
                  {authError && <div className="bg-red-50 text-red-600 text-xs font-bold p-3 rounded-lg mb-4 text-center border border-red-100">{authError}</div>}
                  
                  <form onSubmit={handleLogin} className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Username / Email</label>
                          <input type="text" required value={authForm.phoneOrEmail} onChange={e => setAuthForm({...authForm, phoneOrEmail: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition" placeholder="admin" />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Password</label>
                          <input type="password" required value={authForm.password} onChange={e => setAuthForm({...authForm, password: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition" placeholder="••••••••" />
                      </div>
                      <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-slate-200 transition-all active:scale-95 mt-6">
                          Login to Dashboard
                      </button>
                  </form>
              </div>
          </div>
      );
  }

  // ==========================================
  // ✅ AUTHENTICATED ADMIN DASHBOARD
  // ==========================================
  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden animate-in fade-in duration-500">
      
      {/* SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col z-20">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold mr-3">P</div>
          <span className="text-xl font-bold tracking-tight text-white">Print<span className="text-indigo-400">Admin</span></span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}><LayoutDashboard size={18} /> <span className="font-medium text-sm">Dashboard</span></button>
          <button onClick={() => setActiveTab('orders')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'orders' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}><ShoppingCart size={18} /> <span className="font-medium text-sm">Orders</span>{submittedCount > 0 && <span className="ml-auto bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{submittedCount}</span>}</button>
          <button onClick={() => setActiveTab('products')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'products' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}><Package size={18} /> <span className="font-medium text-sm">Products</span></button>
        </nav>
        
        {/* LOGOUT BUTTON */}
        <div className="p-4 border-t border-slate-800">
            <button onClick={() => setIsAuthenticated(false)} className="w-full py-2 text-sm font-bold text-slate-400 hover:text-white bg-slate-800 rounded-lg transition-colors">Log Out</button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-10">
          <h1 className="text-xl font-bold text-slate-800 capitalize">{activeTab}</h1>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in">
                <div className="grid grid-cols-2 gap-6">
                    <div className="bg-indigo-600 text-white p-8 rounded-2xl shadow-md border border-indigo-500">
                        <p className="text-indigo-200 font-bold uppercase tracking-wider text-sm mb-2">Total Revenue Collected</p>
                        <h3 className="text-5xl font-black">{CURRENCY} {totalRevenue.toLocaleString()}</h3>
                    </div>
                    <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center">
                        <p className="text-slate-500 font-bold uppercase tracking-wider text-sm mb-2">Products in Catalog</p>
                        <h3 className="text-5xl font-black text-slate-800">{productCount} <span className="text-xl text-slate-400 font-medium">live items</span></h3>
                    </div>
                </div>
                <h3 className="text-lg font-bold text-slate-800 pt-4">Order Pipeline</h3>
                <div className="grid grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-t-4 border-t-amber-400"><div className="flex justify-between items-start mb-4"><p className="text-slate-500 font-medium">Submitted</p><div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Inbox size={20}/></div></div><h3 className="text-4xl font-black text-slate-800">{submittedCount}</h3></div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-t-4 border-t-blue-400"><div className="flex justify-between items-start mb-4"><p className="text-slate-500 font-medium">Printing</p><div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Printer size={20}/></div></div><h3 className="text-4xl font-black text-slate-800">{printingCount}</h3></div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-t-4 border-t-emerald-400"><div className="flex justify-between items-start mb-4"><p className="text-slate-500 font-medium">Delivered</p><div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Truck size={20}/></div></div><h3 className="text-4xl font-black text-slate-800">{deliveredCount}</h3></div>
                </div>
            </div>
          )}
          
          {activeTab === 'orders' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col animate-in fade-in">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center"><h2 className="text-lg font-bold text-slate-800">Order Management</h2></div>
                <table className="w-full text-left border-collapse">
                  <thead><tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200"><th className="px-6 py-4 font-bold">Order ID</th><th className="px-6 py-4 font-bold">Customer</th><th className="px-6 py-4 font-bold">Item</th><th className="px-6 py-4 font-bold">Amount</th><th className="px-6 py-4 font-bold">Status</th><th className="px-6 py-4 text-right font-bold">Action</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-4 font-bold text-indigo-600">{order.id}</td><td className="px-6 py-4 font-medium text-slate-800">{order.customer}</td><td className="px-6 py-4 text-slate-600">{order.items && order.items[0] ? order.items[0].productName : 'Custom Item'}</td><td className="px-6 py-4 font-bold text-slate-800">{CURRENCY} {order.amount}</td><td className="px-6 py-4">{getStatusBadge(order.status)}</td>
                        <td className="px-6 py-4 text-right"><button onClick={() => setSelectedOrder(order)} className="bg-white border border-slate-200 text-slate-700 px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:border-indigo-300 hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100">Manage</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          )}

          {activeTab === 'products' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col animate-in fade-in">
                <div className="p-6 border-b border-slate-100"><h2 className="text-lg font-bold text-slate-800">Product Catalog</h2></div>
                <table className="w-full text-left border-collapse">
                  <thead><tr className="bg-white text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200"><th className="px-6 py-4 font-bold">Product</th><th className="px-6 py-4 font-bold">Category</th><th className="px-6 py-4 font-bold">Price</th><th className="px-6 py-4 text-right font-bold">Action</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 flex items-center gap-4"><img src={product.mockupFront} className="w-12 h-12 rounded-lg border object-cover" alt="" /><span className="font-bold text-slate-800">{product.name}</span></td>
                        <td className="px-6 py-4 text-slate-600">{product.category}</td><td className="px-6 py-4 font-bold text-slate-800">{CURRENCY} {product.price}</td>
                        <td className="px-6 py-4 text-right"><button onClick={() => setSelectedProduct({...product})} className="bg-white border border-slate-200 text-slate-700 px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:border-indigo-300 transition-all">Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          )}
        </div>
      </main>

      {/* SLIDE-OUT: ORDER FULFILLMENT */}
      {selectedOrder && (
        <>
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm z-40" onClick={() => setSelectedOrder(null)}></div>
          <div className="absolute right-0 top-0 bottom-0 w-[500px] bg-white shadow-2xl z-50 animate-in slide-in-from-right flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div><h2 className="text-xl font-black text-slate-800">{selectedOrder.id}</h2></div>
              <button onClick={() => setSelectedOrder(null)} className="p-2 bg-white border rounded-full text-slate-500"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="bg-white border rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-500 mb-3">Change Order Status</h3>
                <div className="flex bg-slate-100 p-1 rounded-xl border">
                    <button onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'submitted')} className={`flex-1 flex justify-center py-2 text-xs font-bold rounded-lg ${selectedOrder.status === 'submitted' || selectedOrder.status === 'pending' ? 'bg-white text-amber-600 shadow-md' : 'text-slate-500'}`}>Submitted</button>
                    <button onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'printing')} className={`flex-1 flex justify-center py-2 text-xs font-bold rounded-lg ${selectedOrder.status === 'printing' ? 'bg-white text-blue-600 shadow-md' : 'text-slate-500'}`}>Printing</button>
                    <button onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'delivered')} className={`flex-1 flex justify-center py-2 text-xs font-bold rounded-lg ${selectedOrder.status === 'delivered' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500'}`}>Delivered</button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-800 mb-3">Print Assets</h3>
                {selectedOrder.items && selectedOrder.items.map((cartItem, idx) => (
                    <div key={idx} className="bg-white rounded-xl border p-4 mb-4">
                      <p className="text-sm font-bold text-slate-700 mb-4">{cartItem.productName}</p>
                      {cartItem.designFront && <a href={cartItem.designFront} download={`${selectedOrder.id}_FRONT.png`} className="w-full bg-indigo-50 text-indigo-700 border hover:bg-indigo-600 hover:text-white py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 mb-2"><Download size={16} /> Download Front PNG</a>}
                      {cartItem.designBack && <a href={cartItem.designBack} download={`${selectedOrder.id}_BACK.png`} className="w-full bg-slate-100 text-slate-700 border hover:bg-slate-700 hover:text-white py-2.5 rounded-lg font-bold flex items-center justify-center gap-2"><Download size={16} /> Download Back PNG</a>}
                    </div>
                ))}
              </div>

            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Admin;