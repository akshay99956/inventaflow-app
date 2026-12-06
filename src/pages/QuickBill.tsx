import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ChevronDown,
  ChevronUp,
  Mic,
  Minus,
  Plus,
  PlusCircle,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Volume2,
} from "lucide-react";
import { toastWithSound as toast } from "@/lib/toastWithSound";
import { subtractStockQuantity } from "@/lib/stockUtils";
import { resolveVoiceItem } from "@/lib/voiceBilling";
import { useSettings } from "@/contexts/SettingsContext";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DocumentPreview from "@/components/DocumentPreview";

type Product = {
  id: string;
  name: string;
  unit_price: number;
  purchase_price: number;
  quantity: number;
  category: string | null;
};

type CartItem = {
  product: Product;
  qty: number;
};

type SpeechResultEvent = {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
};

type SpeechErrorEvent = { error: string };

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type PreviewData = {
  docNumber: string;
  partyName: string;
  partyPhone?: string;
  date: string;
  items: { name: string; qty: number; unitPrice: number; amount: number }[];
  subtotal: number;
  tax: number;
  total: number;
};

const UNITS = ["kg", "ltr", "pc", "box", "pack", "set", "pair", "g", "ml", "dozen"];

const QuickBill = () => {
  const { settings } = useSettings();
  const cs = settings.currency_symbol || "₹";

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartExpanded, setCartExpanded] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: "", purchase_price: "", unit_price: "", category: "", unit: "pc" });
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from("products")
      .select("id, name, unit_price, purchase_price, quantity, category")
      .order("name");
    setProducts(data || []);
  };

  useEffect(() => {
    fetchProducts();
    return () => recognitionRef.current?.abort();
  }, []);

  const categories = Array.from(
    new Set(products.map((product) => product.category).filter(Boolean) as string[])
  ).sort();

  const filteredProducts = products.filter((product) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || product.name.toLowerCase().includes(query) ||
      Boolean(product.category?.toLowerCase().includes(query));
    return matchesSearch && (!selectedCategory || product.category === selectedCategory);
  });

  const addToCart = (product: Product, quantity = 1) => {
    setCart((previous) => {
      const existing = previous.find((item) => item.product.id === product.id);
      if (existing) {
        return previous.map((item) =>
          item.product.id === product.id ? { ...item, qty: item.qty + quantity } : item
        );
      }
      return [...previous, { product, qty: quantity }];
    });
    setCartExpanded(true);
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((previous) => previous
      .map((item) => item.product.id === productId ? { ...item, qty: item.qty + delta } : item)
      .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((previous) => previous.filter((item) => item.product.id !== productId));
  };

  const startVoiceAdd = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      toast.error("Voice entry is not supported in this browser. Search and tap a product instead.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (!transcript) {
        toast.error("No speech detected. Try again.");
        return;
      }
      const match = resolveVoiceItem(transcript, products);
      const product = match ? products.find((item) => item.id === match.productId) : null;
      if (!match || !product) {
        toast.error(`No product matched “${transcript}”. Try “add 2 sugar”.`);
        return;
      }
      addToCart(product, match.quantity);
      setSearch("");
      toast.success(`Added ${match.quantity} × ${product.name}`);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        toast.error("Microphone access is blocked. Allow it in browser settings or use search.");
      } else if (event.error !== "aborted") {
        toast.error("Voice entry did not work. Please try again or use search.");
      }
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      toast.info("Listening — try “add 2 sugar”");
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      toast.error("Voice entry could not start. Please use search.");
    }
  };

  const handleQuickAddProduct = async () => {
    if (!newProduct.name.trim()) {
      toast.error("Product name is required");
      return;
    }
    setIsAddingProduct(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("products")
        .insert({
          user_id: user.id,
          name: newProduct.name.trim(),
          purchase_price: parseFloat(newProduct.purchase_price) || 0,
          unit_price: parseFloat(newProduct.unit_price) || 0,
          category: newProduct.category.trim() || null,
          unit: newProduct.unit || "pc",
          quantity: 0,
        })
        .select("id, name, unit_price, purchase_price, quantity, category")
        .single();

      if (error) throw error;
      toast.success(`${data.name} added!`);
      setProducts((previous) => [...previous, data as Product].sort((a, b) => a.name.localeCompare(b.name)));
      addToCart(data as Product);
      setNewProduct({ name: "", purchase_price: "", unit_price: "", category: "", unit: "pc" });
      setShowQuickAdd(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to add product");
    } finally {
      setIsAddingProduct(false);
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.qty * item.product.unit_price, 0);
  const taxAmount = settings.tax_enabled ? subtotal * (settings.default_tax_rate / 100) : 0;
  const total = subtotal + taxAmount;
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const money = (value: number) => `${cs}${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  const handleGenerateBill = async () => {
    if (cart.length === 0) {
      toast.error("Add items first");
      return;
    }
    if (!customerName.trim()) {
      toast.error("Enter customer name");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: lastBill } = await supabase
        .from("bills")
        .select("bill_number")
        .order("created_at", { ascending: false })
        .limit(1);

      let nextNumber = 1;
      if (lastBill && lastBill.length > 0) {
        const lastNumber = parseInt(lastBill[0].bill_number.replace(/\D/g, "")) || 0;
        nextNumber = lastNumber + 1;
      }
      const billNumber = `${settings.bill_prefix}${String(nextNumber).padStart(4, "0")}`;
      const billDate = new Date().toISOString().split("T")[0];

      const { data: bill, error: billError } = await supabase
        .from("bills")
        .insert({
          user_id: user.id,
          bill_number: billNumber,
          customer_name: customerName.trim(),
          bill_date: billDate,
          subtotal,
          tax: taxAmount,
          total,
          status: "active",
        })
        .select()
        .single();

      if (billError) throw billError;

      const { error: itemsError } = await supabase.from("bill_items").insert(cart.map((item) => ({
        bill_id: bill.id,
        product_id: item.product.id,
        description: item.product.name,
        quantity: item.qty,
        unit_price: item.product.unit_price,
        amount: item.qty * item.product.unit_price,
      })));
      if (itemsError) throw itemsError;

      for (const item of cart) {
        await supabase
          .from("products")
          .update({ quantity: subtractStockQuantity(item.product.quantity, item.qty) })
          .eq("id", item.product.id);
      }

      toast.success(`Bill ${billNumber} created!`);
      setPreviewData({
        docNumber: billNumber,
        partyName: customerName.trim(),
        partyPhone: customerPhone.trim() || undefined,
        date: billDate,
        items: cart.map((item) => ({
          name: item.product.name,
          qty: item.qty,
          unitPrice: item.product.unit_price,
          amount: item.qty * item.product.unit_price,
        })),
        subtotal,
        tax: taxAmount,
        total,
      });
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      await fetchProducts();
    } catch (error: any) {
      toast.error(error.message || "Failed to create bill");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-2 md:p-4 pb-24 md:pb-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="min-w-0">
          <h1 className="text-lg md:text-2xl font-bold text-foreground leading-tight">Quick Bill</h1>
          <p className="text-[10px] md:text-xs text-muted-foreground">Tap, speak, and bill — all on one screen</p>
        </div>
        <Badge variant="secondary" className="h-6 shrink-0 text-[10px]">
          <ShoppingCart className="h-3 w-3 mr-1" />
          {cartCount} {cartCount === 1 ? "item" : "items"}
        </Badge>
      </div>

      <div className="flex gap-1.5 mb-2">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            aria-label="Search products"
            placeholder="Search stock..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-9 pl-8 pr-2 text-xs"
          />
        </div>
        <Button
          type="button"
          variant={isListening ? "default" : "outline"}
          size="icon"
          className={`h-9 w-9 shrink-0 ${isListening ? "gradient-primary text-primary-foreground animate-pulse" : "text-primary"}`}
          onClick={startVoiceAdd}
          aria-label={isListening ? "Stop voice item entry" : "Add item by voice"}
          aria-pressed={isListening}
          title="Say: add 2 sugar"
        >
          {isListening ? <Volume2 className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0 border-dashed border-primary/40 text-primary"
          onClick={() => setShowQuickAdd(true)}
          aria-label="Quick add new product"
        >
          <PlusCircle className="h-4 w-4" />
        </Button>
      </div>

      {isListening && (
        <p className="mb-2 text-[11px] font-medium text-primary" role="status">
          Listening… say an item and quantity, like “add 2 sugar”.
        </p>
      )}

      {categories.length > 0 && (
        <div className="flex gap-1 overflow-x-auto pb-1 mb-2 scrollbar-hide">
          <Button
            type="button"
            variant={selectedCategory === "" ? "default" : "outline"}
            size="sm"
            className="h-6 px-2 text-[10px] shrink-0"
            onClick={() => setSelectedCategory("")}
          >
            All
          </Button>
          {categories.map((category) => (
            <Button
              type="button"
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              size="sm"
              className="h-6 px-2 text-[10px] shrink-0 whitespace-nowrap"
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </Button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_21rem] gap-2 items-start">
        <section className="order-2 lg:order-1 min-w-0" aria-label="Products">
          <div className="flex items-center justify-between mb-1.5">
            <h2 className="text-xs font-semibold">Products</h2>
            <span className="text-[10px] text-muted-foreground">{filteredProducts.length} shown</span>
          </div>
          <div className="grid grid-cols-2 min-[480px]:grid-cols-3 xl:grid-cols-4 gap-1.5">
            {filteredProducts.map((product) => {
              const inCart = cart.find((item) => item.product.id === product.id)?.qty ?? 0;
              return (
                <Card
                  key={product.id}
                  className={`min-w-0 cursor-pointer transition-all active:scale-[0.98] ${inCart > 0 ? "ring-1 ring-primary border-primary/40" : ""}`}
                  onClick={() => addToCart(product)}
                >
                  <CardContent className="p-2">
                    <div className="flex items-start justify-between gap-1">
                      <p className="min-w-0 truncate text-xs font-semibold" title={product.name}>{product.name}</p>
                      {inCart > 0 && <Badge className="h-4 px-1 text-[9px]">×{inCart}</Badge>}
                    </div>
                    {product.category && <p className="truncate text-[9px] text-muted-foreground">{product.category}</p>}
                    <p className="mt-0.5 break-words text-sm font-bold text-primary">{money(product.unit_price)}</p>
                    <p className={`text-[10px] ${product.quantity < 5 ? "text-destructive" : "text-muted-foreground"}`}>
                      Stock: {product.quantity}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
            {filteredProducts.length === 0 && (
              <p className="col-span-full py-6 text-center text-xs text-muted-foreground">No products found</p>
            )}
          </div>
        </section>

        <section className="order-1 lg:order-2 lg:sticky lg:top-14 min-w-0" aria-label="Added items">
          <Card className="border-primary/25 shadow-sm">
            <CardContent className="p-2">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 text-left"
                onClick={() => setCartExpanded((expanded) => !expanded)}
                aria-expanded={cartExpanded}
                aria-controls="quick-bill-added-items"
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <ShoppingCart className="h-3.5 w-3.5 text-primary" />
                  Added items ({cartCount})
                </span>
                <span className="flex items-center gap-1 text-sm font-bold text-primary">
                  {money(total)}
                  {cartExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </span>
              </button>

              {cartExpanded && (
                <div id="quick-bill-added-items" className="mt-2">
                  {cart.length === 0 ? (
                    <p className="rounded-md bg-muted/60 px-2 py-2 text-center text-[10px] text-muted-foreground">
                      Tap a product or use the mic to start billing.
                    </p>
                  ) : (
                    <>
                      <div className="max-h-32 space-y-1 overflow-y-auto pr-0.5 lg:max-h-52">
                        {cart.map((item) => (
                          <div key={item.product.id} className="flex items-center gap-1 rounded-md border bg-card px-1.5 py-1">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11px] font-medium" title={item.product.name}>{item.product.name}</p>
                              <p className="text-[9px] text-muted-foreground">{money(item.product.unit_price)} × {item.qty}</p>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => updateQty(item.product.id, -1)}
                                aria-label={`Reduce ${item.product.name} quantity`}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-5 text-center text-[11px] font-bold">{item.qty}</span>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => updateQty(item.product.id, 1)}
                                aria-label={`Increase ${item.product.name} quantity`}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-destructive"
                                onClick={() => removeFromCart(item.product.id)}
                                aria-label={`Remove ${item.product.name}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                            <p className="w-14 shrink-0 text-right text-[11px] font-bold">{money(item.qty * item.product.unit_price)}</p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <Input
                          aria-label="Customer name"
                          placeholder="Customer name *"
                          value={customerName}
                          onChange={(event) => setCustomerName(event.target.value)}
                          className="h-8 px-2 text-[11px]"
                        />
                        <Input
                          aria-label="Customer WhatsApp phone"
                          placeholder="WhatsApp phone"
                          type="tel"
                          value={customerPhone}
                          onChange={(event) => setCustomerPhone(event.target.value)}
                          className="h-8 px-2 text-[11px]"
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t pt-1.5 text-[10px]">
                        <span className="text-muted-foreground">Subtotal: <strong className="text-foreground">{money(subtotal)}</strong></span>
                        {settings.tax_enabled && (
                          <span className="text-muted-foreground">
                            {settings.tax_name} ({settings.default_tax_rate}%): <strong className="text-foreground">{money(taxAmount)}</strong>
                          </span>
                        )}
                        <span>Total: <strong className="text-xs text-primary">{money(total)}</strong></span>
                      </div>

                      <Button
                        type="button"
                        onClick={handleGenerateBill}
                        disabled={isSubmitting}
                        className="mt-2 h-8 w-full gradient-primary text-xs text-primary-foreground"
                      >
                        <Receipt className="h-3.5 w-3.5 mr-1.5" />
                        {isSubmitting ? "Creating…" : "Create bill & preview"}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      {previewData && (
        <DocumentPreview
          open={!!previewData}
          onOpenChange={(open) => { if (!open) setPreviewData(null); }}
          type="bill"
          docNumber={previewData.docNumber}
          partyName={previewData.partyName}
          partyPhone={previewData.partyPhone}
          date={previewData.date}
          items={previewData.items}
          subtotal={previewData.subtotal}
          tax={previewData.tax}
          total={previewData.total}
        />
      )}

      <Dialog open={showQuickAdd} onOpenChange={setShowQuickAdd}>
        <DialogContent className="w-[95vw] max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <PlusCircle className="h-4 w-4 text-primary" />
              Quick Add Product
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Product Name *</Label>
              <Input
                placeholder="e.g. Sugar 1kg"
                value={newProduct.name}
                onChange={(event) => setNewProduct((previous) => ({ ...previous, name: event.target.value }))}
                autoFocus
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Sell Price *</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={newProduct.unit_price}
                  onChange={(event) => setNewProduct((previous) => ({ ...previous, unit_price: event.target.value }))}
                />
              </div>
              <div>
                <Label className="text-xs">Purchase Price</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={newProduct.purchase_price}
                  onChange={(event) => setNewProduct((previous) => ({ ...previous, purchase_price: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Category</Label>
                <Input
                  placeholder="e.g. Grocery"
                  value={newProduct.category}
                  onChange={(event) => setNewProduct((previous) => ({ ...previous, category: event.target.value }))}
                />
              </div>
              <div>
                <Label className="text-xs">Unit</Label>
                <Select value={newProduct.unit} onValueChange={(value) => setNewProduct((previous) => ({ ...previous, unit: value }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {UNITS.map((unit) => <SelectItem key={unit} value={unit}>{unit}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowQuickAdd(false)}>Cancel</Button>
            <Button
              onClick={handleQuickAddProduct}
              disabled={isAddingProduct || !newProduct.name.trim()}
              className="gradient-primary text-primary-foreground"
            >
              <Plus className="h-4 w-4 mr-1" />
              {isAddingProduct ? "Adding…" : "Add & Select"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default QuickBill;
