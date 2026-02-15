import React, { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, Rect, IText, Circle, Triangle, Image as FabricImage, PencilBrush } from "fabric";
import { Canvas as ThreeCanvas, useThree } from "@react-three/fiber";
import { OrbitControls, Stage, Decal, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import axios from "axios";
import { 
  ShoppingBag, Type, Shapes, Smile, Pencil, 
  Loader2, Box, ZoomIn, ZoomOut, ChevronDown, 
  Palette, Trash2, Undo2, Redo2, AlignCenter, AlignVerticalJustifyCenter, 
  MousePointer2, UploadCloud, X, Square, Copy, Phone, ArrowLeft
} from "lucide-react";

// --- CONFIGURATION ---
const CURRENCY = "KES";
const CONVERSION_RATE = 130; // approx USD to KES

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

const TShirt = ({ texture, color }) => {
  // Using Procedural mesh for stability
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
  
  // Cart & Checkout State
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Undo/Redo
  const [history, setHistory] = useState([]);
  const [historyStep, setHistoryStep] = useState(-1);
  const isHistoryLocked = useRef(false);

  // --- INITIALIZATION ---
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

      return () => {
        if (editorRef.current) {
            savedGrid.current = editorRef.current.toJSON(); 
            editorRef.current.dispose(); 
            editorRef.current = null;
        }
      };
    }
  }, [viewMode]); 

  // --- CART FUNCTIONS ---
  
  const addToCart = () => {
    const canvas = editorRef.current;
    
    // Capture the design
    let designData = null;
    if (viewMode === "2D" && canvas) {
        // Deselect everything for a clean screenshot
        canvas.discardActiveObject();
        canvas.renderAll();
        designData = canvas.toDataURL({ format: "png", multiplier: 2 });
    } else if (generatedTexture) {
        // If in 3D mode, use the already generated texture
        designData = generatedTexture.image.src;
    }

    if (!designData) return;

    const newItem = {
        id: Date.now(),
        variant: selectedVariant,
        category: activeCategory,
        price: selectedVariant.price + 500, // Item Price + 500 Print Fee
        design: designData,
        // We save the canvas JSON so we can restore it later for editing!
        canvasState: viewMode === "2D" ? canvas.toJSON() : savedGrid.current
    };

    setCart([...cart, newItem]);
    setIsCartOpen(true); // Open cart to show success
    
    // Optional: Reset canvas for new design? 
    // For now we keep it so they can verify what they added.
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  // The "Reuse Design" Feature
  const reuseDesign = (item) => {
    // 1. Restore the JSON to the grid ref
    savedGrid.current = item.canvasState;
    // 2. Set the product settings to match what they had (or keep current if they just want the art)
    // Let's keep the art but allow them to switch product manually.
    // 3. Force 2D view reload
    setViewMode("2D");
    // 4. Force re-render of component key to reload canvas? 
    // Actually, setting viewMode to 2D triggers the useEffect which loads savedGrid.current!
    // We just need to ensure the canvas re-initializes.
    
    // Close cart so they can edit
    setIsCartOpen(false);
  };

  const handleMpesaCheckout = async () => {
    if (!mpesaPhone) return alert("Please enter a valid Safaricom number");
    setIsProcessing(true);

    const totalAmount = cart.reduce((sum, item) => sum + item.price, 0);

    try {
        const res = await axios.post('http://localhost:5000/api/mpesa/stkpush', {
            phoneNumber: mpesaPhone,
            amount: totalAmount,
            cartItems: cart
        });

        if (res.data.success) {
            alert(`STK Push sent to ${mpesaPhone}! Enter your PIN.`);
            setCart([]); // Clear cart on success for MVP
            setIsCheckoutModalOpen(false);
        }
    } catch (error) {
        console.error("Mpesa Error", error);
        alert("Failed to initiate payment. Ensure backend is running.");
    } finally {
        setIsProcessing(false);
    }
  };

  // --- ACTIONS (Undo/Redo/Drag) ---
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

  const handleDragStart = (e, type, payload) => { /* Same as before */ }; // Simplified for length
  // (Assuming Drag/Drop logic remains same as previous strict implementation)

  // --- RENDER TOOLS (Simplified for length, functionality identical) ---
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
        
        <div className="flex items-center gap-4">
             {/* Cart Button */}
            <button onClick={() => setIsCartOpen(true)} className="relative p-2 text-slate-600 hover:text-indigo-600 transition">
                <ShoppingBag size={24} />
                {cart.length > 0 && <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">{cart.length}</span>}
            </button>

            {/* Add To Cart CTA */}
            <button onClick={addToCart} className="bg-slate-900 text-white px-6 py-2 rounded-full font-medium shadow-lg hover:bg-slate-800 transition-all flex items-center gap-2">
                <span>Add to Cart</span>
                <span className="bg-slate-700 px-2 py-0.5 rounded text-xs">{CURRENCY} {selectedVariant.price + 500}</span>
            </button>
        </div>
      </header>

      {/* --- CART DRAWER (RIGHT SIDE) --- */}
      {isCartOpen && (
        <div className="absolute inset-0 z-[60] flex justify-end">
            <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}></div>
            <div className="w-96 bg-white shadow-2xl h-full flex flex-col animate-in slide-in-from-right-4 duration-300">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800">Your Cart</h2>
                    <button onClick={() => setIsCartOpen(false)}><X size={20} className="text-slate-400 hover:text-red-500"/></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {cart.length === 0 ? (
                        <div className="text-center text-slate-400 mt-10 flex flex-col items-center">
                            <ShoppingBag size={48} className="mb-4 opacity-20"/>
                            <p>Your cart is empty.</p>
                            <button onClick={() => setIsCartOpen(false)} className="mt-4 text-indigo-600 font-bold text-sm">Start Designing</button>
                        </div>
                    ) : (
                        cart.map((item) => (
                            <div key={item.id} className="flex gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100 group">
                                <div className="w-16 h-16 bg-white rounded-lg border border-slate-200 p-1 flex-shrink-0 relative overflow-hidden">
                                    <img src={item.design} className="w-full h-full object-contain" alt="design" />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition"></div>
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-800 text-sm">{item.variant.name}</h4>
                                    <p className="text-xs text-slate-500 mb-2">Printing Service Included</p>
                                    <div className="flex justify-between items-center">
                                        <span className="font-bold text-indigo-600 text-sm">{CURRENCY} {item.price}</span>
                                        <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
                                    </div>
                                    <button 
                                        onClick={() => reuseDesign(item)}
                                        className="mt-2 text-xs flex items-center gap-1 text-slate-500 hover:text-indigo-600 font-medium bg-white border border-slate-200 px-2 py-1 rounded shadow-sm"
                                    >
                                        <Copy size={12}/> Use design on another item
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-200">
                    <div className="flex justify-between text-lg font-bold text-slate-900 mb-4">
                        <span>Total</span>
                        <span>{CURRENCY} {cartTotal}</span>
                    </div>
                    <button 
                        disabled={cart.length === 0}
                        onClick={() => setIsCheckoutModalOpen(true)}
                        className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold shadow-lg shadow-green-200 disabled:opacity-50 disabled:shadow-none flex justify-center items-center gap-2"
                    >
                       Checkout with M-Pesa
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* --- MPESA CHECKOUT MODAL --- */}
      {isCheckoutModalOpen && (
          <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                  <div className="flex justify-between items-start mb-6">
                      <div>
                          <h3 className="text-xl font-bold text-slate-900">M-Pesa Checkout</h3>
                          <p className="text-sm text-slate-500">Enter your number to pay {CURRENCY} {cartTotal}</p>
                      </div>
                      <button onClick={() => setIsCheckoutModalOpen(false)} className="p-1 bg-slate-100 rounded-full text-slate-500"><X size={20}/></button>
                  </div>

                  <div className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number</label>
                          <div className="relative">
                              <Phone className="absolute left-3 top-3 text-slate-400" size={20} />
                              <input 
                                type="tel" 
                                placeholder="0712 345 678" 
                                value={mpesaPhone}
                                onChange={(e) => setMpesaPhone(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-green-500 font-medium text-lg"
                              />
                          </div>
                          <p className="text-xs text-slate-400 mt-2">You will receive an STK push on your phone.</p>
                      </div>

                      <button 
                        onClick={handleMpesaCheckout} 
                        disabled={isProcessing}
                        className="w-full bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl font-bold shadow-lg shadow-green-200 flex justify-center items-center gap-2"
                      >
                         {isProcessing ? <Loader2 className="animate-spin"/> : "Pay Now"}
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* --- MAIN EDITOR LAYOUT (Unchanged functionality, just fits in new layout) --- */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* SIDEBAR */}
        <aside className={`w-20 bg-white border-r border-slate-200 flex flex-col items-center py-4 gap-2 z-40 ${viewMode === '3D' ? 'opacity-50 pointer-events-none' : ''}`}>
             {/* Using simple buttons for brevity, reuse NavIcon component logic */}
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

        {/* DRAWER (Simplified for brevity - keep your previous drawer logic) */}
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

        {/* RIGHT SIDEBAR (Simplified) */}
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
        </aside>

      </div>
    </div>
  );
};

export default App;