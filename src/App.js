import React, { useEffect, useRef, useState } from "react";
import { fabric } from "fabric"; 
import { 
  ShoppingBag, Type, Smile, Pencil, 
  Loader2, Palette, Trash2, AlignCenter, 
  UploadCloud, X, Square, Phone, ArrowLeft,
  ChevronUp, ChevronDown as ChevronDownIcon, Shirt, Coffee, Megaphone, Umbrella, Sticker, Box,
  MousePointer2, Undo2, Redo2, User, LogOut, Package, CheckCircle2, Clock, Printer, CreditCard, Banknote
} from "lucide-react";

const CURRENCY = "KES";

const PRODUCT_DATA = {
  wear: {
    id: 'wear', name: 'Apparel', icon: <Shirt size={20}/>,
    items: [
      { id: 'tee_white', name: 'Cotton Tee', price: 1500, color: '#ffffff', hasSides: true,
        mockup: {
            // Updated to point to your local image and adjusted placement for the chest
            front: { img: '/cottontee.png', overlay: { top: '30%', left: '50%', width: '20%' } },
            back: { img: '/cottontee2.png', overlay: { top: '35%', left: '50%', width: '25%' } }
        }
      },
      { id: 'tee_black', name: 'Premium Tee', price: 1800, color: '#1a1a1a', hasSides: true,
        mockup: {
            front: { img: '/premiumtee.png', overlay: { top: '40%', left: '50%', width: '25%' } },
            back: { img: '/premiumtee2.png', overlay: { top: '35%', left: '50%', width: '25%' } }
        }
      },
      { id: 'hoodie_grey', name: 'Heavy Hoodie', price: 3500, color: '#94a3b8', hasSides: true,
        mockup: {
            front: { img: '/heavyhoodie.png', overlay: { top: '42%', left: '50%', width: '22%' } },
            back: { img: '/heavyhoodie2.png', overlay: { top: '40%', left: '50%', width: '25%' } }
        }
      },
      { id: 'hoodie_black', name: 'Black Hoodie', price: 3500, color: '#1a1a1a', hasSides: true,
        mockup: {
            front: { img: '/heavyhoodie.png', overlay: { top: '42%', left: '50%', width: '22%' } },
            back: { img: '/heavyhoodie2.png', overlay: { top: '40%', left: '50%', width: '25%' } }
        }
      }
    ]
  },
  drink: {
    id: 'drink', name: 'Drinkware', icon: <Coffee size={20}/>,
    items: [
      { id: 'mug_std', name: 'Ceramic Mug', price: 800, color: '#ffffff', hasSides: false,
        mockup: { front: { img: 'ceramicmug.png', overlay: { top: '56%', left: '52%', width: '28%' } } }
      },
      { id: 'bottle', name: 'Water Bottle', price: 1200, color: '#e2e8f0', hasSides: false,
        mockup: { front: { img: 'waterbottle.png', overlay: { top: '55%', left: '50%', width: '16%' } } }
      }
    ]
  },
  marketing: {
    id: 'marketing', name: 'Marketing', icon: <Megaphone size={20}/>,
    items: [
      { id: 'banner_roll', name: 'Roll-up Banner', price: 8500, color: '#ffffff', hasSides: false,
        mockup: { front: { img: 'rollupbanner.png', overlay: { top: '52%', left: '50%', width: '45%' } } }
      }
    ]
  },
  accessories: {
    id: 'accessories', name: 'Access.', icon: <Umbrella size={20}/>,
    items: [
      { id: 'umbrella_large', name: 'Golf Umbrella', price: 2500, color: '#1a1a1a', hasSides: false,
        mockup: { front: { img: 'umbrella.png', overlay: { top: '40%', left: '62%', width: '18%' } } }
      }
    ]
  },
  stickers: {
    id: 'stickers', name: 'Stickers', icon: <Sticker size={20}/>,
    items: [
      { id: 'sticker_laptop', name: 'Laptop Skin', price: 500, color: '#cbd5e1', hasSides: false,
        mockup: { front: { img: 'laptop.png', overlay: { top: '48%', left: '50%', width: '35%' } } }
      },
      { id: 'sticker_phone', name: 'Phone Back', price: 300, color: '#1e293b', hasSides: false,
        mockup: { front: { img: 'phonecase.png', overlay: { top: '55%', left: '50%', width: '22%' } } }
      }
    ]
  }
};

const STICKERS = ["🔥", "💖", "⭐", "🎉", "🌈", "💀", "🚀", "🍀", "🍕", "🐶", "👑", "👀"];

const App = () => {
  const canvasEl = useRef(null);       
  const editorRef = useRef(null);      
  const savedDesigns = useRef({ front: null, back: null });      
  
  const [activeTool, setActiveTool] = useState("select");
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [activeCategoryKey, setActiveCategoryKey] = useState('wear');
  const [selectedVariant, setSelectedVariant] = useState(PRODUCT_DATA['wear'].items[0]);
  const [activeSide, setActiveSide] = useState('front'); 
  const [viewMode, setViewMode] = useState("2D"); 
  const [previewImages, setPreviewImages] = useState({ front: null, back: null }); 
  const [selectedObject, setSelectedObject] = useState(null); 
  const [history, setHistory] = useState([]);
  const [historyStep, setHistoryStep] = useState(-1);
  const isHistoryLocked = useRef(false);
  
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStep, setPaymentStep] = useState(1); 
  const [paymentMethod, setPaymentMethod] = useState('upfront'); // 'upfront' or 'cod'

  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); 
  const [authForm, setAuthForm] = useState({ name: '', phoneOrEmail: '', password: '' });

  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  useEffect(() => {
    if (canvasEl.current && !editorRef.current) {
      const canvas = new fabric.Canvas(canvasEl.current, {
        width: 500, height: 500, backgroundColor: '#ffffff', selection: true, preserveObjectStacking: true
      });
      editorRef.current = canvas;
      
      const brush = new fabric.PencilBrush(canvas);
      brush.color = "#1e293b";
      brush.width = 5;
      canvas.freeDrawingBrush = brush;

      canvas.on('selection:created', (e) => setSelectedObject(e.selected ? e.selected[0] : null));
      canvas.on('selection:updated', (e) => setSelectedObject(e.selected ? e.selected[0] : null));
      canvas.on('selection:cleared', () => setSelectedObject(null));
      canvas.on('object:modified', () => saveHistory(canvas));
      canvas.on('object:added', () => saveHistory(canvas));
    }
  }, []); 

  const saveHistory = (canvas) => {
    if (isHistoryLocked.current) return;
    const json = JSON.stringify(canvas.toJSON());
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(json);
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
  };
  
  const undo = () => {
    const canvas = editorRef.current;
    if (historyStep > 0 && canvas) {
      isHistoryLocked.current = true;
      const prevStep = historyStep - 1;
      canvas.loadFromJSON(history[prevStep], () => { canvas.renderAll(); setHistoryStep(prevStep); isHistoryLocked.current = false; });
    }
  };
  
  const redo = () => {
    const canvas = editorRef.current;
    if (historyStep < history.length - 1 && canvas) {
      isHistoryLocked.current = true;
      const nextStep = historyStep + 1;
      canvas.loadFromJSON(history[nextStep], () => { canvas.renderAll(); setHistoryStep(nextStep); isHistoryLocked.current = false; });
    }
  };
  
  const handleSideSwitch = (newSide) => {
    if (activeSide === newSide || !editorRef.current) return;
    savedDesigns.current[activeSide] = editorRef.current.toJSON();
    setActiveSide(newSide);
    editorRef.current.clear();
    editorRef.current.backgroundColor = '#ffffff';

    if (savedDesigns.current[newSide]) {
        editorRef.current.loadFromJSON(savedDesigns.current[newSide], () => editorRef.current.renderAll());
    } else {
        editorRef.current.renderAll();
    }
    
    if(viewMode === 'Preview') setViewMode('2D');
  };

  const handleVariantSelect = (item) => {
      setSelectedVariant(item);
      if (!item.hasSides && activeSide === 'back') handleSideSwitch('front');
  };

  const bringForward = () => { if(editorRef.current && selectedObject) { editorRef.current.bringForward(selectedObject); saveHistory(editorRef.current); } }
  const sendBackward = () => { if(editorRef.current && selectedObject) { editorRef.current.sendBackwards(selectedObject); saveHistory(editorRef.current); } }

  const handleDragStart = (e, type, payload) => { e.dataTransfer.setData("type", type); e.dataTransfer.setData("payload", payload); };
  const handleDrop = (e) => {
    e.preventDefault();
    const canvas = editorRef.current;
    if (!canvas || viewMode === 'Preview') return; 
    const type = e.dataTransfer.getData("type");
    const payload = e.dataTransfer.getData("payload");
    const rect = canvasEl.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (type === 'text') addText(payload, x, y);
    else if (type === 'shape') addShape(payload, x, y);
    else if (type === 'sticker') addSticker(payload, x, y);
  };
  
  const handleDragOver = (e) => { e.preventDefault(); };
  const addText = (t, l=100, top=100) => { const c = editorRef.current; if(!c) return; const text = new fabric.IText(t, { left:l, top:top, fontFamily:'Inter', fill:'#1e293b', fontSize: 24 }); c.add(text); c.setActiveObject(text); saveHistory(c); };
  const addShape = (type, l=200, top=200) => { const c = editorRef.current; if(!c) return; let s; const common = { left:l, top:top, fill:'#94a3b8' }; if(type==='rect') s=new fabric.Rect({...common, width:100, height:100, rx:4}); else if(type==='circle') s=new fabric.Circle({...common, radius:50}); else if(type==='triangle') s=new fabric.Triangle({...common, width:100, height:100}); c.add(s); c.setActiveObject(s); saveHistory(c); };
  const addSticker = (s, l=200, top=200) => { const c = editorRef.current; if(!c) return; const t = new fabric.IText(s, {left:l,top:top,fontSize:80,editable:false}); c.add(t); c.setActiveObject(t); saveHistory(c); };
  
  const handleImageUpload = (e) => { 
    const c = editorRef.current; 
    if (!c || !e.target.files[0]) return; 
    const reader = new FileReader(); 
    reader.onload = function (f) { 
        const imgObj = new Image(); 
        imgObj.src = f.target.result;
        imgObj.crossOrigin = "anonymous"; 
        imgObj.onload = function () { 
            const i = new fabric.Image(imgObj); 
            i.scaleToWidth(200); 
            c.add(i); c.centerObject(i); c.setActiveObject(i); 
            saveHistory(c); 
        }; 
    }; 
    reader.readAsDataURL(e.target.files[0]); 
  };

  const togglePreview = () => {
    if (viewMode === "Preview") {
        setViewMode("2D");
        return;
    }
    const canvas = editorRef.current;
    if (canvas) {
        canvas.discardActiveObject(); 
        const originalBg = canvas.backgroundColor;
        canvas.setBackgroundColor(null, () => {
            canvas.renderAll();
            const dataURL = canvas.toDataURL({ format: "png", multiplier: 1.5 });
            setPreviewImages(prev => ({ ...prev, [activeSide]: dataURL }));
            setViewMode("Preview");
            canvas.setBackgroundColor(originalBg, () => canvas.renderAll());
        });
    }
  };

  const addToCart = () => {
    if (editorRef.current) {
        savedDesigns.current[activeSide] = editorRef.current.toJSON();
    }
    const newItem = {
        id: Date.now(),
        variant: selectedVariant,
        price: selectedVariant.price + 500, 
        previewFront: previewImages.front, 
        previewBack: previewImages.back
    };
    setCart([...cart, newItem]);
    if(!isCheckoutModalOpen) setIsCartOpen(true);
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    
    try {
        const res = await fetch(`http://127.0.0.1:5000${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(authForm)
        });
        const data = await res.json();
        
        if (res.ok) {
            setCurrentUser(data.user);
            setMpesaPhone(data.user.phoneOrEmail); 
            setIsAuthModalOpen(false);
            alert(`Welcome, ${data.user.name || 'User'}!`);
        } else {
            alert(data.error);
        }
    } catch (err) {
        alert("Network Error. Is the backend running?");
    }
  };

  const handleOpenMyOrders = async () => {
    if (!currentUser) return;
    setIsOrdersModalOpen(true);
    setIsLoadingOrders(true);
    try {
        const res = await fetch(`http://127.0.0.1:5000/api/orders/user/${encodeURIComponent(currentUser.phoneOrEmail)}`);
        if (res.ok) {
            const data = await res.json();
            setMyOrders(data);
        }
    } catch (err) {
        console.error("Failed to fetch orders");
    } finally {
        setIsLoadingOrders(false);
    }
  };

  const handleCheckout = async () => {
    if (!mpesaPhone) return alert("Please enter your phone or email");
    setIsProcessing(true);
    
    const orderPayload = {
      customer: mpesaPhone, 
      amount: cartTotal,
      paymentMethod: paymentMethod === 'upfront' ? 'M-Pesa (Paid)' : 'Pay on Delivery',
      items: cart.map(item => ({
        productName: item.variant.name,
        price: item.price,
        mockupRef: item.variant.mockup.front.img,
        designFront: item.previewFront || null,
        designBack: item.previewBack || null
      }))
    };

    try {
      const response = await fetch('http://127.0.0.1:5000/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });

      if (response.ok) {
        alert(paymentMethod === 'upfront' ? 'Payment Successful & Order Placed!' : 'Order Placed! Please pay on delivery.');
        setCart([]); 
        setIsCheckoutModalOpen(false); 
        setPaymentStep(1); 
        setPaymentMethod('upfront');
      } else {
        alert("Failed to connect to the server.");
      }
    } catch (error) {
      alert("Network error. Is the backend server running?");
    } finally {
      setIsProcessing(false);
    }
  };

  const currentMockup = selectedVariant.mockup[activeSide] || selectedVariant.mockup['front'];

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* HEADER */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200 shadow-sm z-50 h-16 relative">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-indigo-200 shadow-lg">P</div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Print<span className="text-indigo-600">ForMe</span></span>
        </div>
        
        {selectedVariant.hasSides && (
            <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner border border-slate-200 absolute left-1/2 -translate-x-1/2">
                <button onClick={() => handleSideSwitch('front')} className={`px-6 py-1.5 rounded-lg text-sm font-bold transition-all ${activeSide === 'front' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Front</button>
                <button onClick={() => handleSideSwitch('back')} className={`px-6 py-1.5 rounded-lg text-sm font-bold transition-all ${activeSide === 'back' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Back</button>
            </div>
        )}
        
        <div className="flex items-center gap-4">
            {currentUser && (
                <button onClick={handleOpenMyOrders} className="text-sm font-bold text-slate-600 hover:text-indigo-600 transition flex items-center gap-2 mr-2">
                    <Package size={18}/> My Orders
                </button>
            )}

            {currentUser ? (
                <div className="flex items-center gap-3 bg-slate-100 pl-3 pr-2 py-1.5 rounded-full border border-slate-200">
                    <span className="text-xs font-bold text-slate-700">{currentUser.name || currentUser.phoneOrEmail}</span>
                    <button onClick={() => setCurrentUser(null)} className="p-1.5 bg-white text-slate-400 hover:text-red-500 rounded-full shadow-sm transition"><LogOut size={14}/></button>
                </div>
            ) : (
                <button onClick={() => setIsAuthModalOpen(true)} className="text-sm font-bold text-slate-600 hover:text-indigo-600 transition flex items-center gap-2 mr-2">
                    <User size={18}/> Sign In
                </button>
            )}

            <button onClick={() => setIsCartOpen(true)} className="relative p-2 text-slate-500 hover:text-indigo-600 transition">
                <ShoppingBag size={24} /> {cart.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">{cart.length}</span>}
            </button>
            <button onClick={() => addToCart()} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-medium shadow-lg shadow-slate-200 hover:bg-slate-800 active:scale-95 transition-all flex items-center gap-2"><span>Add to Cart</span><span className="bg-slate-700 px-2 py-0.5 rounded text-xs text-slate-100">{CURRENCY} {selectedVariant.price + 500}</span></button>
        </div>
      </header>

      {/* --- MY ORDERS TRACKING MODAL --- */}
      {isOrdersModalOpen && (
          <div className="absolute inset-0 z-[110] flex items-center justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="absolute inset-0" onClick={() => setIsOrdersModalOpen(false)}></div>
              <div className="bg-white w-full max-w-md h-full relative z-10 flex flex-col shadow-2xl animate-in slide-in-from-right">
                  <div className="bg-slate-50 p-6 border-b border-slate-200 flex justify-between items-center">
                      <div>
                          <h2 className="text-xl font-black text-slate-900">Track Orders</h2>
                          <p className="text-xs text-slate-500 mt-1">See the status of your purchases.</p>
                      </div>
                      <button onClick={() => setIsOrdersModalOpen(false)} className="p-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-full text-slate-500 transition"><X size={20}/></button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 space-y-4">
                      {isLoadingOrders ? (
                          <div className="flex justify-center items-center py-10"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>
                      ) : myOrders.length === 0 ? (
                          <div className="text-center py-10 text-slate-500">You haven't placed any orders yet.</div>
                      ) : (
                          myOrders.map(order => {
                              const safeStatus = order.status === 'pending' ? 'submitted' : order.status;
                              return (
                              <div key={order.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                                  <div className="flex justify-between items-start mb-4">
                                      <div>
                                          <div className="flex items-center gap-2">
                                              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{order.id}</span>
                                              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">{order.paymentMethod || 'Prepaid'}</span>
                                          </div>
                                          <p className="text-[10px] text-slate-400 mt-2">{order.date}</p>
                                      </div>
                                      <span className="font-bold text-slate-800">{CURRENCY} {order.amount}</span>
                                  </div>
                                  
                                  <div className="relative pt-2">
                                      <div className="absolute top-5 left-4 right-4 h-0.5 bg-slate-100 z-0"></div>
                                      
                                      <div className="flex justify-between relative z-10">
                                          <div className="flex flex-col items-center gap-2">
                                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs ${safeStatus === 'submitted' || safeStatus === 'printing' || safeStatus === 'delivered' ? 'bg-amber-500 shadow-md shadow-amber-200' : 'bg-slate-200 text-slate-400'}`}><Clock size={12}/></div>
                                              <span className={`text-[10px] font-bold ${safeStatus === 'submitted' ? 'text-amber-600' : 'text-slate-400'}`}>Submitted</span>
                                          </div>
                                          
                                          <div className="flex flex-col items-center gap-2">
                                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs ${safeStatus === 'printing' || safeStatus === 'delivered' ? 'bg-blue-500 shadow-md shadow-blue-200' : 'bg-slate-200 text-slate-400'}`}><Printer size={12}/></div>
                                              <span className={`text-[10px] font-bold ${safeStatus === 'printing' ? 'text-blue-600' : 'text-slate-400'}`}>Printing</span>
                                          </div>
                                          
                                          <div className="flex flex-col items-center gap-2">
                                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs ${safeStatus === 'delivered' ? 'bg-emerald-500 shadow-md shadow-emerald-200' : 'bg-slate-200 text-slate-400'}`}><CheckCircle2 size={12}/></div>
                                              <span className={`text-[10px] font-bold ${safeStatus === 'delivered' ? 'text-emerald-600' : 'text-slate-400'}`}>Delivered</span>
                                          </div>
                                      </div>
                                  </div>
                              </div>
                          )})
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* AUTH POPUP MODAL */}
      {isAuthModalOpen && (
          <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in">
              <div className="absolute inset-0" onClick={() => setIsAuthModalOpen(false)}></div>
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm relative z-10 overflow-hidden">
                  
                  <div className="flex border-b border-slate-100">
                      <button onClick={() => setAuthMode('login')} className={`flex-1 py-4 text-sm font-bold transition-colors ${authMode === 'login' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-400 hover:bg-slate-50'}`}>Log In</button>
                      <button onClick={() => setAuthMode('register')} className={`flex-1 py-4 text-sm font-bold transition-colors ${authMode === 'register' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-400 hover:bg-slate-50'}`}>Sign Up</button>
                  </div>

                  <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
                      {authMode === 'register' && (
                          <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Full Name</label>
                              <input type="text" required value={authForm.name} onChange={e => setAuthForm({...authForm, name: e.target.value})} className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="John Doe" />
                          </div>
                      )}
                      <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Phone or Email</label>
                          <input type="text" required value={authForm.phoneOrEmail} onChange={e => setAuthForm({...authForm, phoneOrEmail: e.target.value})} className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="0712 345 678" />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Password</label>
                          <input type="password" required value={authForm.password} onChange={e => setAuthForm({...authForm, password: e.target.value})} className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="••••••••" />
                      </div>
                      
                      <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-slate-200 transition-all active:scale-95 mt-2">
                          {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                      </button>
                  </form>
              </div>
          </div>
      )}

      {/* CHECKOUT POPUP MODAL (WITH PAYMENT METHOD) */}
      {isCheckoutModalOpen && (
          <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="absolute inset-0" onClick={() => setIsCheckoutModalOpen(false)}></div>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
                  <div className="bg-white p-6 border-b border-slate-100 flex justify-between items-center">
                      <div><h2 className="text-xl font-bold text-slate-900">Checkout</h2></div>
                      <button onClick={() => setIsCheckoutModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition"><X size={20}/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                      {paymentStep === 1 && (
                          <div className="space-y-6">
                             {cart.map((item) => (
                                <div key={item.id} className="flex gap-4 p-3 bg-white border border-slate-100 rounded-xl items-center shadow-sm">
                                    <div className="w-14 h-14 bg-slate-50 rounded-lg p-1 border border-slate-100 flex items-center justify-center relative overflow-hidden">
                                        <img src={item.variant.mockup.front.img} className="absolute inset-0 w-full h-full object-cover opacity-50" alt="" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-sm text-slate-800">{item.variant.name}</h4>
                                        <p className="text-[10px] text-slate-500 uppercase tracking-wide">
                                            {item.previewFront ? 'Front Print' : ''} {item.previewBack && item.previewFront ? ' & ' : ''}{item.previewBack ? 'Back Print' : ''}
                                        </p>
                                    </div>
                                    <span className="font-bold text-slate-700 text-sm">{CURRENCY} {item.price}</span>
                                </div>
                             ))}
                             <div className="flex justify-between items-center pt-6 border-t border-slate-200">
                                 <div><p className="text-xs text-slate-500 uppercase font-bold">Total</p><p className="text-2xl font-bold text-slate-900">{CURRENCY} {cartTotal}</p></div>
                                 <button onClick={() => setPaymentStep(2)} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all flex items-center gap-2">Proceed <ArrowLeft className="rotate-180" size={16}/></button>
                             </div>
                          </div>
                      )}
                      {paymentStep === 2 && (
                          <div className="space-y-6 animate-in slide-in-from-right-8 duration-300">
                              <button onClick={() => setPaymentStep(1)} className="text-xs font-bold text-slate-500 flex items-center gap-1 hover:text-slate-800 mb-2"><ArrowLeft size={14}/> Back</button>
                              
                              <div>
                                  <label className="block text-xs font-bold text-slate-700 uppercase mb-3 ml-1">1. Select Payment Method</label>
                                  <div className="flex gap-3">
                                      <button onClick={() => setPaymentMethod('upfront')} className={`flex-1 flex flex-col items-center p-4 rounded-xl border-2 transition-all ${paymentMethod === 'upfront' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>
                                          <CreditCard size={24} className="mb-2"/>
                                          <span className="font-bold text-sm">Pay Upfront</span>
                                          <span className="text-[10px] opacity-80 mt-1">M-Pesa or Card</span>
                                      </button>
                                      <button onClick={() => setPaymentMethod('cod')} className={`flex-1 flex flex-col items-center p-4 rounded-xl border-2 transition-all ${paymentMethod === 'cod' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>
                                          <Banknote size={24} className="mb-2"/>
                                          <span className="font-bold text-sm">Pay on Delivery</span>
                                          <span className="text-[10px] opacity-80 mt-1">Cash when it arrives</span>
                                      </button>
                                  </div>
                              </div>

                              <div>
                                  <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1 mt-6">2. Confirm Contact Info</label>
                                  <input type="text" value={mpesaPhone} onChange={(e) => setMpesaPhone(e.target.value)} className="w-full bg-white border border-slate-300 rounded-xl px-4 py-3 font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" placeholder="Phone or Email"/>
                              </div>
                              
                              <button onClick={handleCheckout} disabled={isProcessing} className={`w-full text-white py-4 rounded-xl font-bold shadow-lg transition-all flex justify-center items-center gap-2 active:scale-95 ${paymentMethod === 'upfront' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'}`}>
                                  {isProcessing ? <Loader2 className="animate-spin"/> : paymentMethod === 'upfront' ? `Pay ${CURRENCY} ${cartTotal} Now` : `Confirm Order for ${CURRENCY} ${cartTotal}`}
                              </button>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* WORKSPACE */}
      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR: Tools */}
        <aside className={`w-20 bg-white border-r border-slate-200 flex flex-col items-center py-6 gap-3 z-40 shadow-sm ${viewMode === 'Preview' ? 'opacity-50 pointer-events-none' : ''}`}>
             <button onClick={() => setActiveTool('select')} className={`p-3 rounded-xl transition-all ${activeTool === 'select' ? 'bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}><MousePointer2 size={22}/></button>
             <button onClick={() => {setActiveTool('text'); setIsDrawerOpen(true)}} className={`p-3 rounded-xl transition-all ${activeTool === 'text' ? 'bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}><Type size={22}/></button>
             <button onClick={() => {setActiveTool('shapes'); setIsDrawerOpen(true)}} className={`p-3 rounded-xl transition-all ${activeTool === 'shapes' ? 'bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}><Square size={22}/></button>
             <button onClick={() => {setActiveTool('stickers'); setIsDrawerOpen(true)}} className={`p-3 rounded-xl transition-all ${activeTool === 'stickers' ? 'bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}><Smile size={22}/></button>
             <button onClick={() => setActiveTool('draw')} className={`p-3 rounded-xl transition-all ${activeTool === 'draw' ? 'bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}><Pencil size={22}/></button>
             <button onClick={() => {setActiveTool('upload'); setIsDrawerOpen(true)}} className={`p-3 rounded-xl transition-all ${activeTool === 'upload' ? 'bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}><UploadCloud size={22}/></button>
             <div className="mt-auto flex flex-col gap-2 pt-4 border-t border-slate-100 w-full px-2"><button onClick={undo} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><Undo2 size={18}/></button><button onClick={redo} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><Redo2 size={18}/></button></div>
        </aside>

        {/* DRAWERS */}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'text' && (
             <div className="w-72 bg-white border-r border-slate-200 p-5 z-30 animate-in slide-in-from-left shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
                 <div className="flex justify-between mb-6 items-center"><h3 className="font-bold text-slate-800">Add Text</h3><button onClick={()=>setIsDrawerOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={18}/></button></div>
                 <div className="space-y-3">{['Heading', 'Subheading', 'Body'].map(t => (<div key={t} draggable onDragStart={(e)=>handleDragStart(e, 'text', t)} onClick={()=>addText(t)} className="bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 p-4 rounded-xl cursor-grab active:cursor-grabbing transition-colors group"><span className={`block text-slate-700 group-hover:text-indigo-700 ${t === 'Heading' ? 'font-bold text-xl' : t === 'Subheading' ? 'font-medium text-lg' : 'text-sm'}`}>{t}</span></div>))}</div>
             </div>
        )}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'stickers' && (
             <div className="w-72 bg-white border-r border-slate-200 p-5 z-30 animate-in slide-in-from-left shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
                 <div className="flex justify-between mb-6 items-center"><h3 className="font-bold text-slate-800">Stickers</h3><button onClick={()=>setIsDrawerOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={18}/></button></div>
                 <div className="grid grid-cols-4 gap-2">{STICKERS.map(s => <button key={s} draggable onDragStart={(e) => handleDragStart(e, 'sticker', s)} onClick={()=>addSticker(s)} className="text-3xl p-2 hover:bg-slate-100 rounded-xl cursor-grab active:cursor-grabbing transition">{s}</button>)}</div>
             </div>
        )}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'shapes' && (
             <div className="w-72 bg-white border-r border-slate-200 p-5 z-30 animate-in slide-in-from-left shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
                 <div className="flex justify-between mb-6 items-center"><h3 className="font-bold text-slate-800">Shapes</h3><button onClick={()=>setIsDrawerOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={18}/></button></div>
                 <div className="grid grid-cols-3 gap-3">{['rect', 'circle', 'triangle'].map(s => (<button key={s} draggable onDragStart={(e)=>handleDragStart(e, 'shape', s)} onClick={()=>addShape(s)} className="aspect-square bg-slate-100 hover:bg-indigo-100 text-slate-500 hover:text-indigo-600 rounded-xl flex items-center justify-center transition-colors">{s === 'rect' && <Square size={20}/>}{s === 'circle' && <div className="w-5 h-5 rounded-full border-2 border-current"></div>}{s === 'triangle' && <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[20px] border-b-current"></div>}</button>))}</div>
             </div>
        )}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'upload' && (
             <div className="w-72 bg-white border-r border-slate-200 p-5 z-30 animate-in slide-in-from-left shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
                 <div className="flex justify-between mb-6 items-center"><h3 className="font-bold text-slate-800">Uploads</h3><button onClick={()=>setIsDrawerOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={18}/></button></div>
                 <div className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/30 h-40 flex flex-col items-center justify-center rounded-xl transition cursor-pointer group relative">
                     <input type="file" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer"/>
                     <UploadCloud className="text-slate-400 group-hover:text-indigo-500 mb-2 transition-colors" size={32}/>
                     <span className="text-sm font-bold text-slate-600 group-hover:text-indigo-600">Click to Upload</span>
                     <span className="text-xs text-slate-400 mt-1">JPG or PNG</span>
                 </div>
             </div>
        )}

        {/* CANVAS AREA */}
        <main className="flex-1 bg-slate-100/50 flex flex-col items-center justify-center relative overflow-hidden" onDrop={handleDrop} onDragOver={handleDragOver}>
             
             <div className="absolute top-6 z-30 bg-white p-1 rounded-full shadow-lg shadow-slate-200/50 border border-slate-100 flex">
                <button onClick={() => viewMode === 'Preview' && togglePreview()} className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold transition-all ${viewMode === '2D' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}><Pencil size={14}/> Design</button>
                <button onClick={() => viewMode === '2D' && togglePreview()} className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold transition-all ${viewMode === 'Preview' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}><Box size={14}/> Preview</button>
             </div>

             {viewMode === "2D" && selectedObject && (
                <div className="absolute top-20 z-40 flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm animate-in fade-in">
                    <button onClick={() => { editorRef.current?.centerObjectH(selectedObject); }} className="p-1.5 hover:bg-slate-100 hover:text-indigo-600 rounded text-slate-600 transition"><AlignCenter size={18}/></button>
                    <div className="h-4 w-px bg-slate-300 mx-1"></div>
                    <button onClick={bringForward} className="p-1.5 hover:bg-slate-100 hover:text-indigo-600 rounded text-slate-600 transition"><ChevronUp size={18}/></button>
                    <button onClick={sendBackward} className="p-1.5 hover:bg-slate-100 hover:text-indigo-600 rounded text-slate-600 transition"><ChevronDownIcon size={18}/></button>
                    <div className="h-4 w-px bg-slate-300 mx-1"></div>
                    <div className="flex items-center gap-2"><Palette size={16} className="text-slate-500"/><input type="color" className="w-6 h-6 rounded cursor-pointer border-none bg-transparent" onChange={(e) => { selectedObject.set('fill', e.target.value); editorRef.current?.renderAll(); saveHistory(editorRef.current); }} value={selectedObject.fill} /></div>
                    <button onClick={() => { editorRef.current?.remove(selectedObject); setSelectedObject(null); saveHistory(editorRef.current); }} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded ml-2 transition"><Trash2 size={18} /></button>
                </div>
             )}
             
             <div className="relative shadow-2xl shadow-slate-300/50 rounded-sm overflow-hidden bg-white ring-1 ring-slate-200 transition-all flex items-center justify-center" style={{ width: 500, height: 500 }}>
                  <div className={`absolute inset-0 z-10 transition-opacity duration-300 bg-white ${viewMode === '2D' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5">
                          <div className="text-center">
                              <span className="text-6xl block mb-2">✨</span>
                              <span className="font-black text-2xl uppercase tracking-widest">Design {selectedVariant.hasSides ? activeSide : ''}</span>
                          </div>
                      </div>
                      <div><canvas ref={canvasEl} /></div>
                  </div>

                  <div className={`absolute inset-0 z-20 bg-slate-100 transition-opacity duration-300 flex items-center justify-center ${viewMode === 'Preview' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                      <img src={currentMockup.img} alt="Product Mockup" className="w-full h-full object-cover" />
                      {previewImages[activeSide] && (
                          <div className="absolute" style={{ top: currentMockup.overlay.top, left: currentMockup.overlay.left, width: currentMockup.overlay.width, transform: 'translate(-50%, -50%)' }}>
                              {/* --- MAGIC BLEND APPLIED HERE! --- */}
                              <img src={previewImages[activeSide]} alt="Design Overlay" className="w-full h-auto mix-blend-multiply opacity-90" />
                          </div>
                      )}
                  </div>
             </div>
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="w-80 bg-white border-l border-slate-200 flex flex-col z-40">
            <div className="grid grid-cols-3 gap-2 p-3 border-b border-slate-100 bg-slate-50/50">
                {Object.values(PRODUCT_DATA).map(cat => (
                    <button key={cat.id} onClick={() => { setActiveCategoryKey(cat.id); handleVariantSelect(cat.items[0]); }} className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${activeCategoryKey === cat.id ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}>
                        {cat.icon}
                        <span className="text-[10px] font-bold mt-1">{cat.name}</span>
                    </button>
                ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Select {PRODUCT_DATA[activeCategoryKey].name}</h3>
                <div className="space-y-2">
                    {PRODUCT_DATA[activeCategoryKey].items.map(item => (
                        <button key={item.id} onClick={() => handleVariantSelect(item)} className={`w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${selectedVariant.id === item.id ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-slate-300'}`}>
                            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shadow-sm">
                                <img src={item.mockup.front.img} alt="" className="w-full h-full object-cover" />
                            </div>
                            <div>
                                <div className="font-bold text-xs text-slate-800">{item.name}</div>
                                <div className="text-[10px] text-slate-500">{CURRENCY} {item.price}</div>
                            </div>
                            {selectedVariant.id === item.id && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-600"></div>}
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="p-5 border-t border-slate-200 bg-white">
                <div className="bg-slate-50 rounded-xl p-3 mb-3 border border-slate-100">
                    <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Base Item</span><span>{CURRENCY} {selectedVariant.price}</span></div>
                    <div className="flex justify-between text-xs text-slate-500 mb-2"><span>Custom Print</span><span>{CURRENCY} 500</span></div>
                    <div className="h-px bg-slate-200 my-2"></div>
                    <div className="flex justify-between font-bold text-slate-900 text-lg"><span>Total</span><span>{CURRENCY} {selectedVariant.price + 500}</span></div>
                </div>
                <button onClick={() => setIsCheckoutModalOpen(true)} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-slate-200 transition-all active:scale-95">
                    Checkout ({cart.length})
                </button>
            </div>
        </aside>
      </div>
    </div>
  );
};

export default App;