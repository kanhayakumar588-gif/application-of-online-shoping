import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, Search, Minus, Plus, Trash2, Package, CreditCard, CheckCircle2, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

// --- Types ---
/** @typedef {{ id:string, title:string, price:number, image:string, category:string, rating:number, stock:number, description:string, featured?:boolean }} Product */
/** @typedef {{ id:string, qty:number }} CartLine */

// --- Mock Catalog ---
/** @type {Product[]} */
const CATALOG = [
  { id: "p1", title: "Everyday Hoodie", price: 49.99, category: "Apparel", rating: 4.6, stock: 42, featured: true, image: "https://images.unsplash.com/photo-1520975916090-3105956dac38?q=80&w=1200&auto=format&fit=crop", description: "Cozy fleece hoodie with a relaxed fit and sturdy zipper." },
  { id: "p2", title: "Minimal Sneakers", price: 89.0, category: "Footwear", rating: 4.4, stock: 18, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=1200&auto=format&fit=crop", description: "Breathable low-tops designed for all‑day comfort." },
  { id: "p3", title: "Smartwatch S3", price: 179.99, category: "Electronics", rating: 4.2, stock: 9, image: "https://images.unsplash.com/photo-1517433456452-f9633a875f6f?q=80&w=1200&auto=format&fit=crop", description: "Track health, notifications, and more with 5‑day battery." },
  { id: "p4", title: "Wireless Earbuds Pro", price: 129.5, category: "Electronics", rating: 4.7, stock: 25, featured: true, image: "https://images.unsplash.com/photo-1585386959984-a41552231658?q=80&w=1200&auto=format&fit=crop", description: "Active noise cancellation and crystal‑clear calls." },
  { id: "p5", title: "Canvas Tote", price: 24.0, category: "Accessories", rating: 4.1, stock: 63, image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=1200&auto=format&fit=crop", description: "Durable 16oz canvas tote with inner pocket." },
  { id: "p6", title: "Chef Knife 8\"", price: 59.0, category: "Home & Kitchen", rating: 4.5, stock: 30, image: "https://images.unsplash.com/photo-1483825366482-1265f6ea9bc9?q=80&w=1200&auto=format&fit=crop", description: "Precision-forged stainless steel blade for daily prep." },
  { id: "p7", title: "Yoga Mat Pro", price: 39.99, category: "Sports", rating: 4.3, stock: 44, image: "https://images.unsplash.com/photo-1549570652-97324981a6fd?q=80&w=1200&auto=format&fit=crop", description: "Non-slip, extra‑cushioned mat for home & studio." },
  { id: "p8", title: "Desk Lamp LED", price: 34.5, category: "Home & Kitchen", rating: 4.0, stock: 21, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1200&auto=format&fit=crop", description: "Dimmable lamp with USB charging and night mode." },
  { id: "p9", title: "Leather Wallet", price: 54.0, category: "Accessories", rating: 4.6, stock: 52, image: "https://images.unsplash.com/photo-1520976223443-c1a7df1bfb3c?q=80&w=1200&auto=format&fit=crop", description: "Hand‑stitched full‑grain leather with RFID blocking." },
];

const ALL_CATEGORIES = ["All", ...Array.from(new Set(CATALOG.map(p => p.category)))];

// --- Helpers ---
const currency = (n) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n);
const subtotal = (cart, catalog) => cart.reduce((sum, line) => {
  const p = catalog.find((x) => x.id === line.id);
  return sum + (p ? p.price * line.qty : 0);
}, 0);
const persist = {
  get() {
    try { return JSON.parse(localStorage.getItem("cart.v1") || "[]"); } catch { return []; }
  },
  set(v) { localStorage.setItem("cart.v1", JSON.stringify(v)); }
};

// --- App ---
export default function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("relevance");
  const [priceRange, setPriceRange] = useState([0, 200]);
  const [cart, setCart] = useState(/** @type {CartLine[]} */(persist.get()));
  const [openCart, setOpenCart] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderId, setOrderId] = useState("");

  useEffect(() => { persist.set(cart); }, [cart]);

  const products = useMemo(() => {
    let list = [...CATALOG];
    // filter
    if (category !== "All") list = list.filter(p => p.category === category);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(p => `${p.title} ${p.description}`.toLowerCase().includes(q));
    }
    list = list.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);
    // sort
    switch (sort) {
      case "priceAsc": list.sort((a,b)=>a.price-b.price); break;
      case "priceDesc": list.sort((a,b)=>b.price-a.price); break;
      case "rating": list.sort((a,b)=>b.rating-a.rating); break;
      case "featured": list.sort((a,b)=> (b.featured?1:0) - (a.featured?1:0)); break;
      default: // relevance-ish: featured then rating
        list.sort((a,b)=> (b.featured?1:0) - (a.featured?1:0) || b.rating - a.rating);
    }
    return list;
  }, [query, category, sort, priceRange]);

  const qtyInCart = useMemo(() => cart.reduce((n, l) => n + l.qty, 0), [cart]);
  const grandTotal = useMemo(() => subtotal(cart, CATALOG), [cart]);

  const addToCart = (id, delta=1) => setCart(prev => {
    const found = prev.find(l => l.id === id);
    if (found) {
      const next = prev.map(l => l.id === id ? { ...l, qty: Math.max(1, l.qty + delta) } : l).filter(l => l.qty>0);
      return next;
    }
    return [...prev, { id, qty: 1 }];
  });
  const removeFromCart = (id) => setCart(prev => prev.filter(l => l.id !== id));
  const setQty = (id, qty) => setCart(prev => prev.map(l => l.id===id?{...l, qty: Math.max(1, qty||1)}:l));
  const clearCart = () => setCart([]);

  const onPlaceOrder = (payload) => {
    const id = "ORD-" + Math.random().toString(36).slice(2,8).toUpperCase();
    setOrderId(id);
    clearCart();
    setCheckoutOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50 text-slate-900">
      <Header
        query={query}
        onQuery={setQuery}
        qtyInCart={qtyInCart}
        onOpenCart={() => setOpenCart(true)}
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-24">
        <FiltersBar
          category={category}
          onCategory={setCategory}
          sort={sort}
          onSort={setSort}
          priceRange={priceRange}
          onPriceRange={setPriceRange}
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          <AnimatePresence mode="popLayout">
            {products.map((p) => (
              <motion.div key={p.id} layout initial={{opacity:0, y:8}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-8}}>
                <ProductCard p={p} onAdd={() => addToCart(p.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </main>

      {/* Cart Drawer */}
      <Sheet open={openCart} onOpenChange={setOpenCart}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5"/>Your Cart</SheetTitle>
          </SheetHeader>
          <div className="mt-4 flex flex-col gap-4">
            {cart.length === 0 && (
              <div className="text-center text-slate-500">
                Your cart is empty.
              </div>
            )}
            {cart.map((line) => {
              const p = CATALOG.find(x=>x.id===line.id)!;
              return (
                <Card key={line.id} className="overflow-hidden">
                  <CardContent className="p-4 flex gap-4">
                    <img src={p.image} alt={p.title} className="h-20 w-20 rounded-xl object-cover" />
                    <div className="flex-1">
                      <div className="font-medium">{p.title}</div>
                      <div className="text-sm text-slate-500">{currency(p.price)}</div>
                      <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-slate-100 px-2 py-1">
                        <button className="p-1" onClick={()=>addToCart(p.id, -1)} aria-label="Decrease"><Minus className="h-4 w-4"/></button>
                        <Input value={line.qty} onChange={(e)=>setQty(p.id, parseInt(e.target.value||"1"))} className="h-8 w-12 text-center"/>
                        <button className="p-1" onClick={()=>addToCart(p.id, +1)} aria-label="Increase"><Plus className="h-4 w-4"/></button>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{currency(p.price * line.qty)}</div>
                      <Button variant="ghost" size="icon" onClick={()=>removeFromCart(p.id)} aria-label="Remove"><Trash2 className="h-4 w-4"/></Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <div className="mt-4 border-t pt-4 space-y-3">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{currency(grandTotal)}</span></div>
            <div className="flex justify-between text-sm text-slate-500"><span>Shipping</span><span>Calculated at checkout</span></div>
            <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{currency(grandTotal)}</span></div>
            <div className="flex gap-2 pt-2">
              <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
                <DialogTrigger asChild>
                  <Button className="flex-1" disabled={cart.length===0}><CreditCard className="h-4 w-4 mr-2"/>Checkout</Button>
                </DialogTrigger>
                <CheckoutDialog total={grandTotal} onPlaceOrder={onPlaceOrder} />
              </Dialog>
              <Button variant="outline" onClick={clearCart} disabled={cart.length===0}>Clear</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Success Toasty Banner */}
      <AnimatePresence>
        {orderId && (
          <motion.div initial={{y:80, opacity:0}} animate={{y:0, opacity:1}} exit={{y:80, opacity:0}} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
            <div className="rounded-2xl bg-white shadow-lg px-4 py-3 flex items-center gap-3 border">
              <CheckCircle2 className="h-5 w-5"/>
              <div>
                <div className="font-medium">Order placed!</div>
                <div className="text-sm text-slate-600">Confirmation #{orderId}</div>
              </div>
              <Button variant="ghost" size="icon" onClick={()=>setOrderId("")}><X className="h-4 w-4"/></Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}

function Header({ query, onQuery, qtyInCart, onOpenCart }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-white/70 border-b">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="h-6 w-6"/>
          <span className="text-xl font-semibold">SwiftShop</span>
        </div>
        <div className="hidden md:flex items-center max-w-xl w-full mx-6">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"/>
            <Input value={query} onChange={(e)=>onQuery(e.target.value)} placeholder="Search products…" className="pl-9 rounded-2xl"/>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="md:hidden" onClick={()=>{}}><Search className="h-4 w-4 mr-2"/>Search</Button>
          <Button onClick={onOpenCart} className="relative rounded-2xl">
            <ShoppingCart className="h-4 w-4 mr-2"/>Cart
            {qtyInCart>0 && (
              <span className="absolute -top-2 -right-2 text-xs bg-black text-white rounded-full h-6 w-6 grid place-items-center">{qtyInCart}</span>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}

function FiltersBar({ category, onCategory, sort, onSort, priceRange, onPriceRange }) {
  return (
    <div className="mt-6 rounded-2xl border bg-white px-4 sm:px-6 py-4 shadow-sm">
      <div className="flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
        <div className="flex items-center gap-3 text-slate-600"><SlidersHorizontal className="h-4 w-4"/>Filters</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full lg:w-auto">
          <div className="flex flex-col gap-2">
            <Label className="text-xs text-slate-500">Category</Label>
            <Select value={category} onValueChange={onCategory}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Choose"/></SelectTrigger>
              <SelectContent>
                {ALL_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-xs text-slate-500">Sort by</Label>
            <Select value={sort} onValueChange={onSort}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Sort"/></SelectTrigger>
              <SelectContent>
                <SelectItem value="relevance">Relevance</SelectItem>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="priceAsc">Price: Low to High</SelectItem>
                <SelectItem value="priceDesc">Price: High to Low</SelectItem>
                <SelectItem value="rating">Rating</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-xs text-slate-500">Price range</Label>
            <div className="px-1">
              <Slider value={priceRange} min={0} max={200} step={1} onValueChange={onPriceRange} />
              <div className="mt-2 text-xs text-slate-600 flex justify-between">
                <span>{currency(priceRange[0])}</span>
                <span>{currency(priceRange[1])}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ p, onAdd }) {
  return (
    <Card className="rounded-2xl overflow-hidden group">
      <div className="relative">
        <img src={p.image} alt={p.title} className="aspect-[4/3] w-full object-cover"/>
        <AnimatePresence>
          {p.featured && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute left-3 top-3">
              <Badge className="rounded-full">Featured</Badge>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-start justify-between gap-2">
          <span>{p.title}</span>
          <span className="text-sm font-semibold">{currency(p.price)}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-sm text-slate-600 line-clamp-2">{p.description}</div>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-xs text-slate-500">⭐ {p.rating.toFixed(1)} • {p.category}</div>
          <Button className="rounded-xl" onClick={onAdd}>Add to cart</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function CheckoutDialog({ total, onPlaceOrder }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name:"", email:"", address:"", card:"" });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Valid email required";
    if (form.address.trim().length < 10) e.address = "Please enter full address";
    if (!/^\d{12,19}$/.test(form.card.replaceAll(" ",""))) e.card = "Card number must be 12–19 digits";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    // Simulate gateway delay
    await new Promise(r=>setTimeout(r, 900));
    onPlaceOrder({ ...form, total });
    setLoading(false);
  };

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5"/>Checkout</DialogTitle>
      </DialogHeader>
      <div className="grid gap-4 py-2">
        <Field label="Full name" error={errors.name}>
          <Input value={form.name} onChange={(e)=>setForm({...form, name:e.target.value})} placeholder="Alex Doe"/>
        </Field>
        <Field label="Email" error={errors.email}>
          <Input type="email" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} placeholder="alex@example.com"/>
        </Field>
        <Field label="Shipping address" error={errors.address}>
          <Input value={form.address} onChange={(e)=>setForm({...form, address:e.target.value})} placeholder="Street, City, ZIP"/>
        </Field>
        <Field label="Card number" error={errors.card}>
          <Input inputMode="numeric" value={form.card} onChange={(e)=>setForm({...form, card:e.target.value.replace(/[^\d ]/g,"")})} placeholder="4242 4242 4242 4242"/>
        </Field>
        <div className="flex justify-between items-center pt-2">
          <div className="text-sm text-slate-600">You will be charged</div>
          <div className="text-lg font-semibold">{currency(total)}</div>
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button variant="outline" asChild>
          <DialogTrigger>Cancel</DialogTrigger>
        </Button>
        <Button onClick={handleSubmit} disabled={loading}>
          {loading ? "Processing…" : "Place order"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function Field({ label, error, children }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-slate-500">{label}</Label>
      {children}
      {error && <div className="text-xs text-red-600">{String(error)}</div>}
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 grid gap-6 md:grid-cols-3">
        <div>
          <div className="text-lg font-semibold">SwiftShop</div>
          <div className="text-sm text-slate-600 mt-2">A minimalist demo storefront built with React, Tailwind and shadcn/ui.</div>
        </div>
        <div className="text-sm text-slate-600">
          <div className="font-semibold mb-2">Support</div>
          <ul className="space-y-1">
            <li>Help Center</li>
            <li>Shipping & Returns</li>
            <li>Privacy & Terms</li>
          </ul>
        </div>
        <div className="text-sm text-slate-600">
          <div className="font-semibold mb-2">Get updates</div>
          <div className="flex gap-2">
            <Input placeholder="Email address"/>
            <Button>Subscribe</Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
