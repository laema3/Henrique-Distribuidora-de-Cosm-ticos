import {
  Building2,
  Instagram,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  BRAND_LOGO_URL,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
} from '../data/catalogSeed';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from './ResilientImage';

export function CoverageSection() {
  const { user, setView, setDashboardTab, setLoginModalOpen } = useStore();

  const openPanel = () => {
    if (user) {
      setDashboardTab('vendedores');
      setView('dashboard');
    } else {
      setLoginModalOpen(true);
    }
  };

  return (
    <footer className="bg-[#0A3256] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/15">
          <div className="md:col-span-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <ResilientImage
                src={BRAND_LOGO_URL}
                alt="HD Distribuidora"
                className="h-28 w-28 sm:h-32 sm:w-32 object-contain rounded-xl border border-white/20 bg-white p-2 shrink-0"
                fallbackLabel="HD"
              />
              <div>
                <p className="font-display font-bold text-white text-base">
                  Henrique Distribuidora
                </p>
                <p className="text-xs text-sky-200 mt-0.5">
                  Cosméticos, Perfumaria e Higiene Pessoal
                </p>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5 shrink-0" />
                  <span>{INSTAGRAM_HANDLE}</span>
                </a>
              </div>
            </div>
            <p className="text-sm text-sky-100/80 leading-relaxed max-w-md">
              Henrique Distribuidora de Perfumaria Ltda. — sediada em Uberaba/MG com distribuição
              atacadista para perfumarias, drogarias e mercados em todo o território mineiro.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm text-sky-100/85">
            <p className="font-display font-semibold text-white">Sede & Central Comercial</p>
            <p className="flex items-start gap-2">
              <Building2 className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <span>
                Av. Deputado José Marcus Cherem, 1359 — Vila São Cristóvão, Uberaba - MG
              </span>
            </p>
            <p className="flex items-center gap-2 font-mono tabular-nums text-xs">
              <Phone className="w-4 h-4 text-sky-300 shrink-0" />
              <span>(34) 3315-2048 · Atendimento Comercial MG</span>
            </p>
            <p className="flex items-center gap-2 text-xs">
              <Mail className="w-4 h-4 text-sky-300 shrink-0" />
              <span>hdhenriquedistribuidora@gmail.com</span>
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-display font-semibold text-white">Acesso Rápido</p>
            <ul className="space-y-2 text-sky-100/85">
              <li>
                <a href="#topo" className="hover:text-white transition-colors">
                  Início da Vitrine
                </a>
              </li>
              <li>
                <a href="#catalogo" className="hover:text-white transition-colors">
                  Vitrine de Produtos e Catálogos
                </a>
              </li>
              <li>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram Oficial
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openPanel}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Painel do Revendedor e ERP
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-sky-200/80">
          <p>
            © {new Date().getFullYear()} Henrique Distribuidora de Perfumaria Ltda. Uberaba — MG.
          </p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
            <span>Vitrine Atacadista B2B · Distribuição em todo o Estado de Minas Gerais</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
