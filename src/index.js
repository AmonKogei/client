import React, { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, Rect, IText, Circle, Triangle, Image as FabricImage, PencilBrush } from "fabric";
import { Canvas as ThreeCanvas, useThree } from "@react-three/fiber";
import { OrbitControls, Stage, Decal } from "@react-three/drei";
import * as THREE from "three";
import axios from "axios";
import { 
  ShoppingBag, Type, Shapes, Smile, Pencil, 
  Loader2, Box, ZoomIn, ZoomOut, ChevronDown, 
  Palette, Trash2, Undo2, Redo2, AlignCenter, AlignVerticalJustifyCenter, 
  MousePointer2, UploadCloud, X, Square, Copy, Phone, ArrowLeft,
  Layers, ChevronUp, ChevronDown as ChevronDownIcon, Plus
} from "lucide-react";

// --- CONFIGURATION ---
const CURRENCY = "KES";

const PRODUCT_CATEGORIES = [
  { 
    id: 'drink', name: 'Drinkware', image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=100&q=60',
    variants: [
      { id: 'mug_std', name: 'Ceramic Mug', type: 'standard', price: 800, color: '#ffffff' },
      { id: 'mug_black', name: 'Magic Mug', type: 'standard', price: 1200, color: '#1a1a1a' }
    ]
  },
  { 
    id: 'wear', name: 'Apparel', image: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Blue_Tshirt.jpg',
    variants: [
      { id: 'tee_white', name: 'White Cotton Tee', type: 'tshirt', price: 1500, color: '#ffffff' },
      { id: 'tee_black', name: 'Premium Black Tee', type: 'tshirt', price: 1800, color: '#1a1a1a' }
    ]
  }
];

const STICKERS = ["🔥", "💖", "⭐", "🎉", "🌈", "💀", "🚀", "🍀", "🍕", "🐶", "👑", "👀"];

// --- 3D COMPONENTS ---
const ZoomHandler = ({ zoomLevel }) => {
  const { camera } = useThree();
  useEffect(() => { camera.zoom = zoomLevel; camera.updateProjectionMatrix(); }, [zoomLevel, camera]);
  return null;
};

// Robust Procedural Models (No Downloads)
const TShirt = ({ texture, color }) => {
  return (
    <group position={[0, 0.5, 0]}>
      <mesh castShadow receiveShadow position={[0, 0, 0]} scale={[1, 1, 0.5]}>
         <cylinderGeometry args={[0.55, 0.55, 1.4, 32]} />
         <meshStandardMaterial color={color} roughness={0.6} />
         {texture && <Decal position={[0, 0.2, 0.55]} rotation={[0, 0, 0]} scale={[0.4, 0.4, 0.4]} map={texture} depthTest={true}/>}
      </mesh>
      <mesh position={[-0.55, 0.6, 0]} scale={[1, 0.8, 0.6]}><sphereGeometry args={[0.25, 32, 32]} /><meshStandardMaterial color={color} roughness={0.6} /></mesh>
      <mesh position={[0.55, 0.6, 0]} scale={[1, 0.8, 0.6]}><sphereGeometry args={[0.25, 32, 32]} /><meshStandardMaterial color={color} roughness={0.6} /></mesh>
      <mesh position={[-0.75, 0.45, 0]} rotation={[0, 0, 0.3]}><cylinderGeometry args={[0.22, 0.2, 0.5, 32]} /><meshStandardMaterial color={color} roughness={0.6} /></mesh>
      <mesh position={[0.75, 0.45, 0]} rotation={[0, 0, -0.3]}><cylinderGeometry args={[0.22, 0.2, 0.5, 32]} /><meshStandardMaterial color={color} roughness={0.6} /></mesh>
      <mesh position={[0, 0.7, 0]} rotation={[1.57, 0, 0]} scale={[1, 1, 0.5]}><torusGeometry args={[0.25, 0.05, 16, 32]} /><meshStandardMaterial color={color} roughness={0.6} /></mesh>
    </group>
  );
};

const Mug = ({ texture, color }) => {
  return (
    <group position={[0, 0.5, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[1, 0.8, 2.4, 64]} />
        <meshStandardMaterial color={color} roughness={0.1} metalness={0.05} />
        {texture && <Decal position={[0, 0, 1.01]} rotation={[0, 0, 0]} scale={[1.5, 1.5, 1.5]} map={texture} />}
      </mesh>
      <mesh position={[1, 0, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.6, 0.15, 16, 32, Math.PI]} /><meshStandardMaterial color={color} roughness={0.1} metalness={0.05} /></mesh>
    </group>
  );
};

const App = () => {
  const canvasEl = useRef(null);       
  const editorRef = useRef(null);      
  const savedGrid = useRef(null);      
  
  // UI State
  const [activeTool, setActiveTool] = useState("select");
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [activeCategory, setActiveCategory] = useState(PRODUCT_CATEGORIES[0]);
  const [selectedVariant, setSelectedVariant] = useState(PRODUCT_CATEGORIES[0].variants[0]);
  const [viewMode, setViewMode] = useState("2D"); 
  const [generatedTexture, setGeneratedTexture] = useState(null);
  const [selectedObject, setSelectedObject] = useState(null); 
  const [zoom3D, setZoom3D] = useState(1);
  
  // Cart & Checkout
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStep, setPaymentStep] = useState(1); // 1 = Summary/Upsell, 2 = Mpesa

  // Undo/Redo
  const [history, setHistory] = useState([]);
  const [historyStep, setHistoryStep] = useState(-1);
  const isHistoryLocked = useRef(false);

  // --- INITIALIZATION & HOTKEYS ---
  useEffect(() => {
    if (viewMode === "2D" && canvasEl.current) {
      if (editorRef.current) editorRef.current.dispose();

      const canvas = new FabricCanvas(canvasEl.current, {
        width: 500, height: 500, backgroundColor: '#ffffff', selection: true, preserveObjectStacking: true
      });
      editorRef.current = canvas;
      
      const brush = new PencilBrush(canvas);
      brush.color = "#333333";
      brush.width = 5;
      canvas.freeDrawingBrush = brush;

      if (savedGrid.current) {
        canvas.loadFromJSON(savedGrid.current, () => {
          canvas.calcOffset(); canvas.renderAll();
          requestAnimationFrame(() => { if (editorRef.current) editorRef.current.renderAll(); });
        });
      }

      const handleSelection = (e) => setSelectedObject(e.selected ? e.selected[0] : null);
      canvas.on('selection:created', handleSelection);
      canvas.on('selection:updated', handleSelection);
      canvas.on('selection:cleared', () => setSelectedObject(null));
      canvas.on('object:modified', () => saveHistory(canvas));
      canvas.on('object:added', () => saveHistory(canvas));
      canvas.on('path:created', () => saveHistory(canvas));

      // --- HOTKEYS LISTENER ---
      const handleKeyDown = (e) => {
        const activeObj = canvas.getActiveObject();
        if (!activeObj) return;

        // "Delete" or "Backspace" to remove
        if (e.key === 'Delete' || e.key === 'Backspace') {
             // Don't delete if editing text
             if (activeObj.type === 'i-text' && activeObj.isEditing) return;
             canvas.remove(activeObj);
             canvas.discardActiveObject();
             saveHistory(canvas);
        }

        // "Ctrl + [" Send Backward
        if (e.ctrlKey && e.key === '[') {
            canvas.sendBackwards(activeObj);
            saveHistory(canvas);
        }

        // "Ctrl + ]" Bring Forward
        if (e.ctrlKey && e.key === ']') {
            canvas.bringForward(activeObj);
            saveHistory(canvas);
        }
      };

      // Attach global listener when canvas is active
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        if (editorRef.current) {
            savedGrid.current = editorRef.current.toJSON(); 
            editorRef.current.dispose(); 
            editorRef.current = null;
        }
      };
    }
  }, [viewMode]); 

  // --- LAYER HELPERS ---
  const bringForward = () => {
      if(editorRef.current && selectedObject) {
          editorRef.current.bringForward(selectedObject);
          saveHistory(editorRef.current);
      }
  }
  const sendBackward = () => {
      if(editorRef.current && selectedObject) {
          editorRef.current.sendBackwards(selectedObject);
          saveHistory(editorRef.current);
      }
  }


  // --- CART FUNCTIONS ---
  const getDesignData = () => {
    const canvas = editorRef.current;
    if (viewMode === "2D" && canvas) {
        canvas.discardActiveObject();
        canvas.renderAll();
        return canvas.toDataURL({ format: "png", multiplier: 2 });
    } else if (generatedTexture) {
        return generatedTexture.image.src;
    }
    return null;
  };

  const addToCart = (variantOverride = null) => {
    const designData = getDesignData();
    if (!designData) return;

    // Use selected variant OR the override (for upsells)
    const variantToUse = variantOverride || selectedVariant;
    const categoryToUse = variantOverride 
        ? PRODUCT_CATEGORIES.find(c => c.variants.find(v => v.id === variantOverride.id))
        : activeCategory;

    const newItem = {
        id: Date.now() + Math.random(),
        variant: variantToUse,
        category: categoryToUse,
        price: variantToUse.price + 500, 
        design: designData,
        canvasState: viewMode === "2D" ? editorRef.current.toJSON() : savedGrid.current
    };

    setCart([...cart, newItem]);
    if(!isCheckoutModalOpen) setIsCartOpen(true); // Don't open cart drawer if we are in checkout modal
  };

  // The "Quick Add" feature in checkout
  const quickAddUpsell = (variantId) => {
      // Find the variant details
      let foundVariant = null;
      PRODUCT_CATEGORIES.forEach(cat => {
          const v = cat.variants.find(v => v.id === variantId);
          if(v) foundVariant = v;
      });
      
      if(foundVariant) {
          addToCart(foundVariant);
      }
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const reuseDesign = (item) => {
    savedGrid.current = item.canvasState;
    setViewMode("2D");
    setIsCartOpen(false);
  };

  const handleMpesaCheckout = async () => {
    if (!mpesaPhone) return alert("Please enter a valid Safaricom number");
    setIsProcessing(true);
    // Simulate STK Push
    setTimeout(() => {
        alert(`STK Push sent to ${mpesaPhone}! Enter your PIN.`);
        setCart([]); 
        setIsCheckoutModalOpen(false);
        setPaymentStep(1);
        setIsProcessing(false);
    }, 2000);
  };

  // --- ACTIONS ---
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

  const handleZoom = (dir) => {
    if (viewMode === "2D") {
      const c = editorRef.current;
      if (c) c.setZoom(c.getZoom() + (dir === 'in' ? 0.1 : -0.1));
    } else {
      setZoom3D(p => p + (dir === 'in' ? 0.2 : -0.2));
    }
  };

  const handleDragStart = (e, type, payload) => { /* simplified */ }; 

  // --- RENDER TOOLS ---
  const addText = (t) => { 
      const c = editorRef.current; if(!c) return; 
      const text = new IText(t, { left:100, top:100, fontFamily:'Inter', fill:'#333' }); 
      c.add(text); c.setActiveObject(text); saveHistory(c);
  };
  const addShape = (type) => {
      const c = editorRef.current; if(!c) return;
      let s; if(type==='rect') s=new Rect({left:200,top:200,fill:'#999',width:100,height:100});
      else if(type==='circle') s=new Circle({left:200,top:200,fill:'#999',radius:50});
      c.add(s); c.setActiveObject(s); saveHistory(c);
  };
  const addSticker = (s) => {
      const c = editorRef.current; if(!c) return;
      const t = new IText(s, {left:200,top:200,fontSize:80,editable:false});
      c.add(t); c.setActiveObject(t); saveHistory(c);
  };
  
  const toggle3D = () => {
    const canvas = editorRef.current;
    if (viewMode === "2D") {
      if (canvas) {
          savedGrid.current = canvas.toJSON(); 
          canvas.discardActiveObject(); canvas.renderAll();
          const dataURL = canvas.toDataURL({ format: "png", multiplier: 2 });
          const loader = new THREE.TextureLoader();
          loader.load(dataURL, (tex) => {
             tex.colorSpace = THREE.SRGBColorSpace;
             setGeneratedTexture(tex); setViewMode("3D"); setZoom3D(1);
          });
      } else { setViewMode("3D"); }
    } else { setViewMode("2D"); }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="flex flex-col h-screen bg-slate-100 font-sans text-slate-900 overflow-hidden">
      
      {/* HEADER */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200 shadow-sm z-50 h-16 relative">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">P</div>
          <span className="text-xl font-bold tracking-tight">Print<span className="text-indigo-600">ForMe</span></span>
        </div>
        
        {/* CONTEXT TOOLBAR WITH LAYER CONTROLS */}
        {viewMode === "2D" && selectedObject && (
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-2">
                <button onClick={() => { editorRef.current?.centerObjectH(selectedObject); }} title="Center" className="p-1 hover:bg-white rounded"><AlignCenter size={18}/></button>
                <button onClick={() => { editorRef.current?.centerObjectV(selectedObject); }} title="Middle" className="p-1 hover:bg-white rounded"><AlignVerticalJustifyCenter size={18}/></button>
                <div className="h-4 w-px bg-slate-300 mx-1"></div>
                {/* NEW LAYER CONTROLS */}
                <button onClick={bringForward} title="Bring Forward (Ctrl + ])" className="p-1 hover:bg-white rounded"><ChevronUp size={18}/></button>
                <button onClick={sendBackward} title="Send Backward (Ctrl + [)" className="p-1 hover:bg-white rounded"><ChevronDownIcon size={18}/></button>
                <div className="h-4 w-px bg-slate-300 mx-1"></div>
                <div className="flex items-center gap-2">
                    <Palette size={16} className="text-slate-500"/>
                    <input type="color" className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
                        onChange={(e) => { selectedObject.set('fill', e.target.value); editorRef.current?.renderAll(); saveHistory(editorRef.current); }}
                        value={selectedObject.fill}
                    />
                </div>
                <button onClick={() => { editorRef.current?.remove(selectedObject); setSelectedObject(null); saveHistory(editorRef.current); }} className="text-red-500 hover:bg-red-50 p-1 rounded ml-2">
                    <Trash2 size={18} />
                </button>
            </div>
        )}

        <div className="flex items-center gap-4">
            <button onClick={() => setIsCartOpen(true)} className="relative p-2 text-slate-600 hover:text-indigo-600 transition">
                <ShoppingBag size={24} />
                {cart.length > 0 && <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">{cart.length}</span>}
            </button>
            <button onClick={() => addToCart()} className="bg-slate-900 text-white px-6 py-2 rounded-full font-medium shadow-lg hover:bg-slate-800 transition-all flex items-center gap-2">
                <span>Add to Cart</span>
                <span className="bg-slate-700 px-2 py-0.5 rounded text-xs">{CURRENCY} {selectedVariant.price + 500}</span>
            </button>
        </div>
      </header>

      {/* --- CHECKOUT MODAL (The User Friendly Popup) --- */}
      {isCheckoutModalOpen && (
          <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
              {/* Click outside to close handled by backdrop, but we put a wrapper to catch clicks */}
              <div className="absolute inset-0" onClick={() => setIsCheckoutModalOpen(false)}></div>
              
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
                  
                  {/* Modal Header */}
                  <div className="bg-slate-50 p-6 border-b border-slate-100 flex justify-between items-center">
                      <div>
                          <h2 className="text-2xl font-bold text-slate-900">Checkout</h2>
                          <p className="text-slate-500 text-sm">Review your custom designs</p>
                      </div>
                      <button onClick={() => setIsCheckoutModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500"><X size={24}/></button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6">
                      
                      {/* STEP 1: REVIEW & UPSELL */}
                      {paymentStep === 1 && (
                          <div className="space-y-8">
                             {/* Order List */}
                             <div className="space-y-4">
                                {cart.map((item) => (
                                    <div key={item.id} className="flex gap-4 p-4 bg-white border border-slate-200 rounded-xl items-center shadow-sm">
                                        <div className="w-16 h-16 bg-slate-50 rounded-lg p-1 border border-slate-100">
                                            <img src={item.design} className="w-full h-full object-contain" alt=""/>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-bold text-slate-800">{item.variant.name}</h4>
                                            <p className="text-xs text-slate-500">Custom Printed</p>
                                        </div>
                                        <span className="font-bold text-slate-700">{CURRENCY} {item.price}</span>
                                        <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-red-500"><Trash2 size={18}/></button>
                                    </div>
                                ))}
                             </div>

                             {/* UPSELL SECTION: "Want to add this design on...?" */}
                             {cart.length > 0 && (
                                 <div className="bg-indigo-50 p-5 rounded-xl border border-indigo-100">
                                     <div className="flex items-center gap-2 mb-3 text-indigo-800">
                                         <ShoppingBag size={18}/>
                                         <span className="font-bold text-sm uppercase tracking-wide">Match your look! Quick Add:</span>
                                     </div>
                                     <div className="flex gap-3 overflow-x-auto pb-2">
                                         {/* We show products that are NOT the current one (simplified logic: just show all) */}
                                         {PRODUCT_CATEGORIES.flatMap(c => c.variants).slice(0, 3).map(v => (
                                             <button 
                                                key={v.id} 
                                                onClick={() => quickAddUpsell(v.id)}
                                                className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-indigo-200 hover:border-indigo-500 shadow-sm transition-all"
                                             >
                                                 <Plus size={16} className="text-indigo-600"/>
                                                 <div className="text-left">
                                                     <div className="text-xs font-bold text-slate-800">{v.name}</div>
                                                     <div className="text-[10px] text-slate-500">{CURRENCY} {v.price + 500}</div>
                                                 </div>
                                             </button>
                                         ))}
                                     </div>
                                 </div>
                             )}

                             <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                                 <div>
                                     <p className="text-sm text-slate-500">Total Amount</p>
                                     <p className="text-3xl font-bold text-slate-900">{CURRENCY} {cartTotal}</p>
                                 </div>
                                 <button onClick={() => setPaymentStep(2)} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-slate-800 flex items-center gap-2">
                                     Continue to Pay <ArrowLeft className="rotate-180" size={18}/>
                                 </button>
                             </div>
                          </div>
                      )}

                      {/* STEP 2: M-PESA PAYMENT */}
                      {paymentStep === 2 && (
                          <div className="space-y-6 animate-in slide-in-from-right-8 duration-300">
                              <button onClick={() => setPaymentStep(1)} className="text-slate-500 text-sm flex items-center gap-1 hover:text-slate-800 mb-2">
                                  <ArrowLeft size={16}/> Back to Summary
                              </button>
                              
                              <div className="text-center mb-6">
                                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                                      <Phone size={32}/>
                                  </div>
                                  <h3 className="text-xl font-bold text-slate-900">M-Pesa Payment</h3>
                                  <p className="text-slate-500">Secure payment via Safaricom</p>
                              </div>

                              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">M-Pesa Number</label>
                                  <input 
                                    type="tel" 
                                    autoFocus
                                    placeholder="07XX XXX XXX" 
                                    value={mpesaPhone}
                                    onChange={(e) => setMpesaPhone(e.target.value)}
                                    className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-lg font-medium outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all"
                                  />
                              </div>

                              <button 
                                onClick={handleMpesaCheckout} 
                                disabled={isProcessing}
                                className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-lg shadow-xl shadow-green-100 hover:bg-green-700 disabled:opacity-50 transition-all flex justify-center items-center gap-2"
                              >
                                  {isProcessing ? <Loader2 className="animate-spin"/> : `Pay ${CURRENCY} ${cartTotal}`}
                              </button>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* --- MAIN LAYOUT (Unchanged structure) --- */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* SIDEBAR */}
        <aside className={`w-20 bg-white border-r border-slate-200 flex flex-col items-center py-4 gap-2 z-40 ${viewMode === '3D' ? 'opacity-50 pointer-events-none' : ''}`}>
             <button onClick={() => setActiveTool('select')} className="p-3 text-slate-500 hover:bg-slate-100 rounded-xl"><MousePointer2 size={24}/></button>
             <button onClick={() => {setActiveTool('text'); setIsDrawerOpen(true)}} className="p-3 text-slate-500 hover:bg-slate-100 rounded-xl"><Type size={24}/></button>
             <button onClick={() => {setActiveTool('shapes'); setIsDrawerOpen(true)}} className="p-3 text-slate-500 hover:bg-slate-100 rounded-xl"><Square size={24}/></button>
             <button onClick={() => {setActiveTool('stickers'); setIsDrawerOpen(true)}} className="p-3 text-slate-500 hover:bg-slate-100 rounded-xl"><Smile size={24}/></button>
             <button onClick={() => setActiveTool('draw')} className="p-3 text-slate-500 hover:bg-slate-100 rounded-xl"><Pencil size={24}/></button>
             
             <div className="mt-auto pb-4 flex flex-col gap-2">
                 <button onClick={undo} className="p-2 text-slate-400 hover:text-indigo-600"><Undo2 size={20}/></button>
                 <button onClick={redo} className="p-2 text-slate-400 hover:text-indigo-600"><Redo2 size={20}/></button>
             </div>
        </aside>

        {/* DRAWERS (Shortened for brevity) */}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'stickers' && (
             <div className="w-64 bg-white border-r border-slate-200 p-4 z-30 animate-in slide-in-from-left">
                 <div className="flex justify-between mb-4"><h3 className="font-bold">Stickers</h3><button onClick={()=>setIsDrawerOpen(false)}><X/></button></div>
                 <div className="grid grid-cols-4 gap-2">{STICKERS.map(s => <button key={s} onClick={()=>addSticker(s)} className="text-2xl p-2 hover:bg-slate-100 rounded">{s}</button>)}</div>
             </div>
        )}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'text' && (
             <div className="w-64 bg-white border-r border-slate-200 p-4 z-30 animate-in slide-in-from-left">
                 <div className="flex justify-between mb-4"><h3 className="font-bold">Text</h3><button onClick={()=>setIsDrawerOpen(false)}><X/></button></div>
                 <button onClick={()=>addText('Heading')} className="block w-full text-left p-3 font-bold text-xl hover:bg-slate-50 rounded">Heading</button>
                 <button onClick={()=>addText('Body')} className="block w-full text-left p-3 text-sm hover:bg-slate-50 rounded">Body text</button>
             </div>
        )}
        {viewMode === "2D" && isDrawerOpen && activeTool === 'shapes' && (
             <div className="w-64 bg-white border-r border-slate-200 p-4 z-30 animate-in slide-in-from-left">
                 <div className="flex justify-between mb-4"><h3 className="font-bold">Shapes</h3><button onClick={()=>setIsDrawerOpen(false)}><X/></button></div>
                 <button onClick={()=>addShape('rect')} className="p-3 bg-slate-100 m-1 rounded"><Square/></button>
                 <button onClick={()=>addShape('circle')} className="p-3 bg-slate-100 m-1 rounded rounded-full"><Circle/></button>
             </div>
        )}

        {/* WORKSPACE */}
        <main className="flex-1 bg-slate-100 flex flex-col items-center justify-center relative overflow-hidden">
             {/* TOGGLE */}
             <div className="absolute top-6 z-30 bg-white p-1 rounded-full shadow-md flex border border-slate-200">
                <button onClick={() => viewMode === '3D' && toggle3D()} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${viewMode === '2D' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>Design</button>
                <button onClick={() => viewMode === '2D' && toggle3D()} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${viewMode === '3D' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>Preview</button>
             </div>

             <div className="relative shadow-2xl rounded-sm overflow-hidden bg-white ring-1 ring-slate-900/5 transition-all" style={{ width: 500, height: 500 }}>
                  <div className={`absolute inset-0 ${viewMode === '2D' ? 'z-10' : 'z-0'}`}><canvas ref={canvasEl} /></div>
                  <div className={`absolute inset-0 bg-slate-200 ${viewMode === '3D' ? 'z-20' : 'z-0'}`}>
                      {viewMode === '3D' && (
                         <ThreeCanvas shadows camera={{ position: [3, 1, 4], fov: 50 }} dpr={[1, 2]}>
                            <Stage environment="city" intensity={0.6}>
                                <ZoomHandler zoomLevel={zoom3D} />
                                {activeCategory.id === 'wear' ? <TShirt texture={generatedTexture} color={selectedVariant.color} /> : <Mug texture={generatedTexture} color={selectedVariant.color} />}
                            </Stage>
                            <OrbitControls autoRotate />
                         </ThreeCanvas>
                      )}
                  </div>
                  <div className="absolute bottom-4 left-4 flex gap-2 z-30">
                     <button onClick={() => handleZoom('out')} className="bg-white p-2 rounded-lg shadow"><ZoomOut size={16}/></button>
                     <button onClick={() => handleZoom('in')} className="bg-white p-2 rounded-lg shadow"><ZoomIn size={16}/></button>
                  </div>
             </div>
        </main>

        {/* RIGHT SIDEBAR (Products) */}
        <aside className="w-80 bg-white border-l border-slate-200 flex flex-col z-40 p-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Product</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 mb-4">
                {PRODUCT_CATEGORIES.map(cat => (
                    <button key={cat.id} onClick={() => { setActiveCategory(cat); setSelectedVariant(cat.variants[0]); }}
                        className={`flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg border ${activeCategory.id === cat.id ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}>
                        <img src={cat.image} className="w-6 h-6 rounded-full object-cover" alt="" />
                        <span className="text-sm font-medium">{cat.name}</span>
                    </button>
                ))}
            </div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Variant</label>
            <div className="relative mb-6">
                <select value={selectedVariant.id} onChange={(e) => setSelectedVariant(activeCategory.variants.find(v => v.id === e.target.value))}
                    className="w-full appearance-none bg-white border border-slate-300 text-slate-700 py-2.5 px-4 pr-8 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
                    {activeCategory.variants.map(v => ( <option key={v.id} value={v.id}>{v.name} ({v.color})</option> ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-3 text-slate-500" />
            </div>

            <div className="mt-auto bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex justify-between font-bold text-slate-900 text-lg"><span>Price</span><span>{CURRENCY} {selectedVariant.price}</span></div>
            </div>
            {/* Main Checkout Trigger from Sidebar */}
            <button 
                onClick={() => setIsCheckoutModalOpen(true)}
                disabled={cart.length === 0}
                className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-bold flex justify-center items-center gap-2 disabled:opacity-50"
            >
               Checkout ({cart.length})
            </button>
        </aside>

      </div>
    </div>
  );
};

export default App;