import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CatalogSection } from './components/CatalogSection';
import { CoverageSection } from './components/CoverageSection';
import { ResellerLoginModal } from './components/ResellerLoginModal';
import { PdfCatalogModal } from './components/PdfCatalogModal';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { RealtimeReportsView } from './components/dashboard/RealtimeReportsView';
import { OrdersView } from './components/dashboard/OrdersView';
import { SellersView } from './components/dashboard/SellersView';
import { ErpIntegrationView } from './components/dashboard/ErpIntegrationView';
import { CatalogManagerView } from './components/dashboard/CatalogManagerView';
import { AccountView } from './components/dashboard/AccountView';

function AppShell() {
  const { view, dashboardTab, user, authReady, setLoginModalOpen, setView, toast } = useStore();

  const renderDashboardContent = () => {
    switch (dashboardTab) {
      case 'relatorios':
        return <RealtimeReportsView />;
      case 'pedidos':
        return <OrdersView />;
      case 'vendedores':
        return <SellersView />;
      case 'erp':
        return <ErpIntegrationView />;
      case 'produtos':
        return <CatalogManagerView />;
      case 'conta':
        return <AccountView />;
      default:
        return <RealtimeReportsView />;
    }
  };

  return (
    <>
      {view === 'dashboard' && user ? (
        <DashboardLayout>{renderDashboardContent()}</DashboardLayout>
      ) : (
        <div className="min-h-screen flex flex-col bg-white">
          <Navbar />
          <main className="flex-1">
            <HeroSection />
            <CatalogSection />
            <CoverageSection />
          </main>
        </div>
      )}

      {/* Guard if user clicks dashboard before signing in */}
      {view === 'dashboard' && authReady && !user && (
        <div className="fixed inset-0 z-40 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-sm w-full text-center space-y-4">
            <p className="font-display font-bold text-slate-900">
              Faça login para acessar o Painel de Controle
            </p>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => setView('storefront')}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg cursor-pointer"
              >
                Voltar à Vitrine
              </button>
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
              >
                Entrar
              </button>
            </div>
          </div>
        </div>
      )}

      <ResellerLoginModal />
      <PdfCatalogModal />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2.5 text-xs sm:text-sm"
        >
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
          {toast.type === 'error' && <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
