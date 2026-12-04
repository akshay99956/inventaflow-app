import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Save, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseStockQuantity } from "@/lib/inventoryView";
import { toastWithSound as toast } from "@/lib/toastWithSound";

type StockProduct = { id: string; name: string; quantity: number; unit: string | null; low_stock_threshold: number };

export function StockQuantityDialog({ product, onClose, onSaved }: {
  product: StockProduct | null;
  onClose: () => void;
  onSaved: (id: string, quantity: number) => void;
}) {
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const saveInFlight = useRef(false);
  useEffect(() => {
    setValue(product ? String(product.quantity) : "");
    setError("");
  }, [product]);
  const quantity = parseStockQuantity(value);
  const step = (amount: number) => setValue(String(Number(((quantity ?? product?.quantity ?? 0) + amount).toFixed(6))));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!product || quantity === null || saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    setError("");
    try {
      // Compare the original stock to avoid overwriting a sale or receipt made while editing.
      const { data, error: updateError } = await supabase.from("products")
        .update({ quantity }).eq("id", product.id).eq("quantity", product.quantity)
        .select("id, quantity").maybeSingle();
      if (updateError) throw updateError;
      if (!data) {
        setError("Stock changed while you were editing. Close and reopen this item to use its latest quantity.");
        return;
      }
      onSaved(data.id, data.quantity);
      toast.success("Stock quantity updated");
      onClose();
    } catch {
      setError("Could not update stock. Please try again.");
      toast.error("Could not update stock");
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }

  return <Dialog open={Boolean(product)} onOpenChange={open => { if (!open && !saving) onClose(); }}>
    <DialogContent className="w-[95vw] max-w-sm max-h-[90vh] overflow-y-auto" onInteractOutside={event => { if (saving) event.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>Update stock</DialogTitle>
        <DialogDescription className="break-words">{product?.name}</DialogDescription>
      </DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <div className="flex justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Current quantity</span>
          <span className="font-semibold">{product?.quantity} {product?.unit || "pc"}</span>
        </div>
        <div className="space-y-2">
          <Label htmlFor="stock-quantity">New quantity ({product?.unit || "pc"})</Label>
          <div className="flex gap-2 items-center">
            <Button type="button" variant="outline" className="h-11 w-11 shrink-0 p-0" aria-label="Decrease quantity" disabled={saving} onClick={() => step(-1)}><Minus /></Button>
            <Input id="stock-quantity" type="number" step="any" className="h-11 min-w-0 text-center text-base font-semibold" value={value} onChange={event => setValue(event.target.value)} disabled={saving} required aria-describedby="stock-save-error" />
            <Button type="button" variant="outline" className="h-11 w-11 shrink-0 p-0" aria-label="Increase quantity" disabled={saving} onClick={() => step(1)}><Plus /></Button>
          </div>
        </div>
        {quantity !== null && product && <div className="flex justify-between gap-2 text-sm border-t pt-3">
          <span className="text-muted-foreground">After update</span>
          <span className={quantity <= product.low_stock_threshold ? "font-semibold text-destructive" : "font-semibold text-success"}>{quantity} {product.unit || "pc"} · {quantity <= 0 ? "Out of stock" : quantity <= product.low_stock_threshold ? "Low stock" : "In stock"}</span>
        </div>}
        {error && <p id="stock-save-error" role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1 h-11" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1 h-11" disabled={saving || quantity === null || quantity === product?.quantity}>{saving ? <Loader2 className="animate-spin" /> : <Save />}Save</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}