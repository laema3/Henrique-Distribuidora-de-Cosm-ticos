import { BarChart3, Building2, Database, LogIn, ShieldCheck, Truck, X } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/catalogSeed';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from './ResilientImage';

export function ResellerLoginModal() {
  const { loginModalOpen, setLoginModalOpen, signIn, setView, setDashboardTab } = useStore();

  if (!loginModalOpen) return null;

  const handleGoogleLogin = async () => {
    await signIn();
    setDashboardTab('relatorios');
    setView('dashboard');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Login do Revendedor HD Distribuidora"
    >
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 relative shadow-xl">
        <button
          type="button"
          aria-label="Fechar janela de login"
          onClick={() => setLoginModalOpen(false)}
          className="absolute top-4 right-4 w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-3 text-center">
          <div className="w-44 h-44 mx-auto rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-center">
            <ResilientImage
              src={BRAND_LOGO_URL}
              alt="HD Distribuidora"
              className="w-full h-full object-contain"
              fallbackLabel="HD"
            />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Área do Revendedor e Painel B2B
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Acesse com sua conta Google corporativa para gerenciar pedidos em atacado, acompanhar
            relatórios em tempo real e consultar seu representante em Minas Gerais.
          </p>
        </div>

        <div className="space-y-2.5 text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-[#0077C8] shrink-0" />
            <span>Pedidos atacado com frete automático para todo o estado de MG</span>
          </div>
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 text-[#0077C8] shrink-0" />
            <span>Relatórios de vendas e faturamento atualizados em tempo real</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-[#0077C8] shrink-0" />
            <span>Cadastro de vendedores por região mineira e metas</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Database className="w-4 h-4 text-[#0077C8] shrink-0" />
            <span>Painel administrativo de integração ao ERP local</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg transition-colors cursor-pointer min-h-[46px]"
        >
          <LogIn className="w-4 h-4" />
          <span>Entrar com Conta Google</span>
        </button>

        <p className="text-[11px] text-center text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0077C8]" />
          <span>Autenticação protegida com isolamento de dados por CNPJ e perfil</span>
        </p>
      </div>
    </div>
  );
}
