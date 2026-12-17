import { useEffect, useState } from 'react';
import { FileText, LayoutDashboard, LogIn, Menu, X } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/catalogSeed';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from './ResilientImage';

export function Navbar() {
  const { user, catalogPdf, openCatalogPdfModal, setView, setDashboardTab, setLoginModalOpen } =
    useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleOpenPanel = () => {
    setMobileOpen(false);
    if (user) {
      setDashboardTab('relatorios');
      setView('dashboard');
    } else {
      setLoginModalOpen(true);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D6E8F8] transition-all duration-200 ${
        scrolled ? 'shadow-md shadow-[#0A3256]/8' : ''
      }`}
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 transition-all duration-200 ${
          scrolled ? 'py-1.5' : 'py-2'
        }`}
      >
        {/* Zone 1: Prominent HD Distribuidora Brand Logo */}
        <a
          href="#topo"
          onClick={(e) => {
            e.preventDefault();
            setView('storefront');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ResilientImage
            src={BRAND_LOGO_URL}
            alt="Logo HD Distribuidora"
            className={`object-contain rounded-md bg-white transition-all duration-200 ${
              scrolled ? 'h-20 w-20 sm:h-24 sm:w-24' : 'h-40 w-40 sm:h-52 sm:w-52'
            }`}
            fallbackLabel="HD Distribuidora"
          />
          <span className="sr-only">HD Distribuidora</span>
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#0A3256]/80"
        >
          <a
            href="#topo"
            className="hover:text-[#0074C7] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Início
          </a>
          <a
            href="#catalogo"
            className="hover:text-[#0074C7] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Catálogo
          </a>
          {catalogPdf?.enabled && (
            <button
              type="button"
              onClick={openCatalogPdfModal}
              className="inline-flex items-center gap-1.5 text-[#0074C7] hover:text-[#005BA1] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Catálogo PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenPanel}
            className="hover:text-[#0074C7] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
          >
            Painel
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA Button + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenPanel}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {user ? (
              <>
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Acessar Painel</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Área do Revendedor</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D6E8F8] text-[#0A3256] hover:bg-[#F2F8FD] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <a
            href="#topo"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Início
          </a>
          <a
            href="#catalogo"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Catálogo Atacado
          </a>
          {catalogPdf?.enabled && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openCatalogPdfModal();
              }}
              className="w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-[#0074C7] hover:bg-[#F2F8FD] cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Abrir Catálogo em PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenPanel}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#0074C7] hover:bg-[#F2F8FD] cursor-pointer"
          >
            {user ? 'Abrir Painel de Controle' : 'Login de Revendedor'}
          </button>
        </div>
      )}
    </header>
  );
}
