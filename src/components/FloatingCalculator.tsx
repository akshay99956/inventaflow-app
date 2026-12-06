import { useCallback, useEffect, useMemo, useState } from "react";
import { Calculator, Copy, X } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { applyInput, formatResult, initialCalcState, plainResult, previewResult } from "@/lib/calculator";
import type { CalcKey, CalcState } from "@/lib/calculator";
import { playClick } from "@/lib/soundUtils";
import { toastWithSound as toast } from "@/lib/toastWithSound";
import { cn } from "@/lib/utils";

type KeyVariant = "num" | "op" | "fn" | "eq";

type KeyDef = {
  label: string;
  key: CalcKey;
  variant: KeyVariant;
  wide?: boolean;
};

const KEYS: KeyDef[] = [
  { label: "C", key: "C", variant: "fn" },
  { label: "⌫", key: "⌫", variant: "fn" },
  { label: "%", key: "%", variant: "fn" },
  { label: "÷", key: "÷", variant: "op" },
  { label: "7", key: "7", variant: "num" },
  { label: "8", key: "8", variant: "num" },
  { label: "9", key: "9", variant: "num" },
  { label: "×", key: "×", variant: "op" },
  { label: "4", key: "4", variant: "num" },
  { label: "5", key: "5", variant: "num" },
  { label: "6", key: "6", variant: "num" },
  { label: "−", key: "-", variant: "op" },
  { label: "1", key: "1", variant: "num" },
  { label: "2", key: "2", variant: "num" },
  { label: "3", key: "3", variant: "num" },
  { label: "+", key: "+", variant: "op" },
  { label: "0", key: "0", variant: "num" },
  { label: ".", key: ".", variant: "num" },
  { label: "=", key: "=", variant: "eq", wide: true },
];

const KEYBOARD_MAP: Record<string, CalcKey | undefined> = {
  "+": "+",
  "-": "-",
  "*": "×",
  x: "×",
  X: "×",
  "/": "÷",
  ".": ".",
  "%": "%",
  "=": "=",
  Enter: "=",
  Backspace: "⌫",
  c: "C",
  C: "C",
};

function copyText(value: string): boolean {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(value).catch(() => fallbackCopy(value));
    return true;
  }
  return fallbackCopy(value);
}

function fallbackCopy(value: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export const FloatingCalculator = () => {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<CalcState>(initialCalcState);

  const press = useCallback((key: CalcKey) => {
    playClick();
    setState((current) => applyInput(current, key));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        press(event.key as CalcKey);
        return;
      }
      const mapped = KEYBOARD_MAP[event.key];
      if (mapped) {
        event.preventDefault();
        press(mapped);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, press]);

  const preview = useMemo(() => previewResult(state.expression), [state.expression]);
  const hasOperation =
    /[+×÷]/.test(state.expression) || state.expression.slice(1).includes("-");
  const mainLine = state.error
    ? state.error
    : hasOperation && preview !== null
      ? formatResult(preview)
      : state.expression || "0";
  const copyValue = state.error
    ? ""
    : preview !== null
      ? plainResult(preview)
      : state.expression;

  const handleCopy = () => {
    if (!copyValue) {
      toast.warning("Nothing to copy yet");
      return;
    }
    const ok = copyText(copyValue);
    playClick();
    if (ok) toast.success(`Copied ${copyValue}`);
    else toast.error("Could not copy the result");
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open calculator"
        title="Calculator"
        onClick={() => {
          playClick();
          setOpen(true);
        }}
        className="calculator-fab fixed z-50 flex h-14 w-14 items-center justify-center rounded-full gradient-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform active:scale-90"
      >
        <Calculator className="h-6 w-6" />
      </button>

      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerContent className="mx-auto max-w-sm pb-[env(safe-area-inset-bottom,0px)]">
          <div className="px-4 pb-4 pt-2">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-sm font-semibold">Calculator</DrawerTitle>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Copy result"
                  onClick={handleCopy}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted active:scale-95"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Close calculator"
                  onClick={() => {
                    playClick();
                    setOpen(false);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <DrawerDescription className="sr-only">
              Quick calculator with the four basic operations.
            </DrawerDescription>

            <div className="mt-2 rounded-xl bg-muted/70 px-3 py-2 text-right">
              <p className="min-h-[1rem] truncate text-xs text-muted-foreground">
                {state.expression || "\u00A0"}
              </p>
              <p
                className={cn(
                  "truncate text-2xl font-bold tabular-nums",
                  state.error && "text-destructive",
                )}
              >
                {mainLine}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {KEYS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => press(item.key)}
                  className={cn(
                    "flex h-12 items-center justify-center rounded-xl text-base font-semibold transition-transform active:scale-95",
                    item.wide && "col-span-2",
                    item.variant === "num" && "bg-muted text-foreground hover:bg-muted/70",
                    item.variant === "fn" && "bg-muted text-muted-foreground hover:bg-muted/70",
                    item.variant === "op" && "bg-primary/10 text-primary hover:bg-primary/20",
                    item.variant === "eq" && "gradient-primary text-primary-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};
