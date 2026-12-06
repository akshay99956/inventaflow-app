import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { FloatingCalculator } from "@/components/FloatingCalculator";
import { TopNavBar } from "@/components/TopNavBar";
import { PageTransition } from "@/components/PageTransition";
import { useBackStack } from "@/hooks/useBackStack";
import { useScrollPreservation } from "@/hooks/useScrollPreservation";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { ThemeProvider } from "next-themes";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrowserCompatibilityProvider } from "@/contexts/BrowserCompatibilityContext";
import { BrowserCompatibilityWarning } from "@/components/BrowserCompatibilityWarning";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Invoices from "./pages/Invoices";
import InvoiceCreate from "./pages/InvoiceCreate";
import Bills from "./pages/Bills";
import BillCreate from "./pages/BillCreate";
import BalanceSheet from "./pages/BalanceSheet";
import Settings from "./pages/Settings";
import Clients from "./pages/Clients";
import ProfitAnalytics from "./pages/ProfitAnalytics";
import Search from "./pages/Search";
import Profile from "./pages/Profile";
import QuickBill from "./pages/QuickBill";
import PurchaseOrders from "./pages/PurchaseOrders";
import QuickPurchase from "./pages/QuickPurchase";
import ProductDetail from "./pages/ProductDetail";
import NotFound from "./pages/NotFound";
const queryClient = new QueryClient();
const AppLayout = ({
  children
}: {
  children: React.ReactNode;
}) => {
  const location = useLocation();
  useBackStack();
  useScrollPreservation();
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <main className="flex-1 min-w-0 pb-16 md:pb-0 flex flex-col">
          {/* Mobile Top Nav */}
          <div className="md:hidden">
            <TopNavBar />
          </div>
          {/* Desktop Header */}
          <header className="hidden md:flex h-12 border-b items-center px-3 bg-background sticky top-0 z-10 justify-between">
            <SidebarTrigger />
            <ThemeToggle />
          </header>
          <div className="flex-1">
            <PageTransition key={location.pathname}>
              {children}
            </PageTransition>
          </div>
        </main>
        <MobileBottomNav />
        <FloatingCalculator />
      </div>
    </SidebarProvider>
  );
};
const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <BrowserCompatibilityProvider>
          <BrowserCompatibilityWarning />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<ProtectedRoute>
                  <AppLayout>
                    <Dashboard />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute>
                  <AppLayout>
                    <Inventory />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/inventory/:id" element={<ProtectedRoute>
                  <AppLayout>
                    <ProductDetail />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/invoices" element={<ProtectedRoute>
                  <AppLayout>
                    <Invoices />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/invoices/new" element={<ProtectedRoute>
                  <AppLayout>
                    <InvoiceCreate />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/bills" element={<ProtectedRoute>
                  <AppLayout>
                    <Bills />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/bills/new" element={<ProtectedRoute>
                  <AppLayout>
                    <BillCreate />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/quick-bill" element={<ProtectedRoute>
                  <AppLayout>
                    <QuickBill />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/purchase-orders" element={<ProtectedRoute>
                  <AppLayout>
                    <PurchaseOrders />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/quick-purchase" element={<ProtectedRoute>
                  <AppLayout>
                    <QuickPurchase />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/balance-sheet" element={<ProtectedRoute>
                  <AppLayout>
                    <BalanceSheet />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/clients" element={<ProtectedRoute>
                  <AppLayout>
                    <Clients />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/profit-analytics" element={<ProtectedRoute>
                  <AppLayout>
                    <ProfitAnalytics />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute>
                  <AppLayout>
                    <Settings />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/search" element={<ProtectedRoute>
                  <AppLayout>
                    <Search />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute>
                  <AppLayout>
                    <Profile />
                  </AppLayout>
                </ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </BrowserCompatibilityProvider>
        </BrowserRouter>
        </TooltipProvider>
      </SettingsProvider>
    </QueryClientProvider>
  </ThemeProvider>
);
export default App;