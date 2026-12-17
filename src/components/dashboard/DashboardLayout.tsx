import { useState } from 'react';
import {
  BarChart3,
  Database,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Sparkles,
  Store,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL } from '../../data/catalogSeed';
import { useStore, type DashboardTab } from '../../context/StoreContext';
import { ResilientImage } from '../ResilientImage';

interface NavItem {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { id: 'relatorios', label: 'Relatórios em Tempo Real', icon: BarChart3 },
  { id: 'pedidos', label: 'Pedidos em Atacado', icon: ShoppingCart },
  { id: 'vendedores', label: 'Vendedores e Regiões', icon: Users },
  { id: 'erp', label: 'Integração ERP Local', icon: Database },
  { id: 'produtos', label: 'Catálogo, Fotos & PDF', icon: Package },
  { id: 'conta', label: 'Cadastro Revendedor', icon: UserCheck },
];

const TAB_TITLES: Record<DashboardTab, string> = {
  relatorios: 'Relatórios de Vendas em Tempo Real',
  pedidos: 'Gestão de Pedidos em Atacado',
  vendedores: 'Vendedores e Regiões de Minas Gerais',
  erp: 'Painel de Integração ao ERP Local',
  produtos: 'Catálogo Atacadista, Fotos e Catálogo em PDF',
  conta: 'Cadastro Empresarial do Revendedor',
};

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const {
    user,
    isAdmin,
    userProfile,
    dashboardTab,
    setDashboardTab,
    setView,
    signOut,
    demoSeeded,
    seeding,
    seedInitialDemoData,
  } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelectTab = (tab: DashboardTab) => {
    setDashboardTab(tab);
    setSidebarOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setView('storefront')}
          className="flex flex-col items-center text-center w-full gap-1.5 cursor-pointer"
        >
          <ResilientImage
            src={BRAND_LOGO_URL}
            alt="HD Distribuidora"
            className="w-28 h-28 object-contain rounded-lg bg-white"
            fallbackLabel="HD"
          />
          <p className="text-[11px] font-medium text-slate-500">Uberaba · Minas Gerais</p>
        </button>

        <button
          type="button"
          aria-label="Fechar menu lateral"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Menu lateral do painel" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = dashboardTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[42px] ${
                active
                  ? 'bg-[#0077C8] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#0077C8]'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setView('storefront')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer min-h-[42px]"
          >
            <Store className="w-4 h-4 shrink-0 text-slate-500" />
            <span>Voltar para a Vitrine</span>
          </button>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3 shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {userProfile?.companyName || user?.displayName || 'Revendedor HD'}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {isAdmin ? 'Gestor Administrativo' : 'Conta Revendedor'} · {user?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={signOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-red-300 hover:text-red-700 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sair do Painel</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex bg-slate-950/45">
          <div className="w-[272px] max-w-[85vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Fechar menu"
            className="flex-1"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Abrir menu lateral"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 truncate">
                Painel HD Distribuidora / {TAB_TITLES[dashboardTab]}
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {TAB_TITLES[dashboardTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin && !demoSeeded && (
              <button
                type="button"
                disabled={seeding}
                onClick={seedInitialDemoData}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0077C8] bg-[#F0F7FC] border border-[#0077C8]/30 hover:bg-[#0077C8] hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{seeding ? 'Carregando...' : 'Carregar Base Inicial MG'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setView('storefront')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>Ver Vitrine</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
