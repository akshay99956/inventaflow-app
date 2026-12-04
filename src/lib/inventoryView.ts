export type StockFilter = "all" | "low" | "out";

type StockItem = {
  name: string;
  sku?: string | null;
  description?: string | null;
  category?: string | null;
  storage_location?: string | null;
  quantity: number;
  low_stock_threshold: number;
};

export function filterInventory<T extends StockItem>(items: T[], search: string, category: string, stock: StockFilter): T[] {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const result = items.filter(item => {
    const text = [item.name, item.sku, item.description, item.category, item.storage_location].filter(Boolean).join(" ").toLowerCase();
    return terms.every(term => text.includes(term))
      && (!category || item.category === category)
      && (stock !== "low" || item.quantity <= item.low_stock_threshold)
      && (stock !== "out" || item.quantity <= 0);
  });
  return stock === "all" ? result : result.sort((a, b) => a.quantity - b.quantity);
}

export function parseStockQuantity(value: string): number | null {
  if (!value.trim()) return null;
  const quantity = Number(value);
  return Number.isFinite(quantity) ? quantity : null;
}