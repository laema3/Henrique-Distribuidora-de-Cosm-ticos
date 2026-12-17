import { useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Camera,
  Database,
  FileText,
  Instagram,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  BRAND_LOGO_URL,
  HERO_SHOWROOM_IMAGE,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
} from '../data/catalogSeed';
import { useStore } from '../context/StoreContext';
import { processCatalogImageUpload } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';

export function HeroSection() {
  const {
    user,
    isAdmin,
    heroImageUrl,
    catalogPdf,
    openCatalogPdfModal,
    updateHeroImage,
    resetHeroImage,
    setView,
    setDashboardTab,
    setLoginModalOpen,
    showToast,
  } = useStore();
  const [uploadingHero, setUploadingHero] = useState(false);
  const heroInputRef = useRef<HTMLInputElement | null>(null);

  const isCustomHero = heroImageUrl !== HERO_SHOWROOM_IMAGE;

  const openResellerArea = () => {
    if (user) {
      setDashboardTab('relatorios');
      setView('dashboard');
    } else {
      setLoginModalOpen(true);
    }
  };

  const handleHeroFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isAdmin) return;

    setUploadingHero(true);
    try {
      const processed = await processCatalogImageUpload(file, 'hero');
      await updateHeroImage(processed.dataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar a foto de capa.';
      showToast(msg, 'error');
    } finally {
      setUploadingHero(false);
    }
  };

  const handleRestoreHero = async () => {
    if (!isAdmin || uploadingHero) return;
    setUploadingHero(true);
    try {
      await resetHeroImage();
    } finally {
      setUploadingHero(false);
    }
  };

  return (
    <section
      id="topo"
      className="bg-gradient-to-b from-white via-[#F7FBFF] to-[#EEF6FD] border-b border-[#D6E8F8]"
    >
      {/* Hidden file input for hero photo upload */}
      <input
        ref={heroInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleHeroFileChange}
        className="hidden"
        aria-label="Selecionar nova foto principal do topo"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        {/* Balanced 2-Column Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
            <div className="space-y-6">
              {/* Quiet Unboxed Regional Kicker */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0074C7]">
                <MapPin className="w-3.5 h-3.5 text-[#0074C7] shrink-0" />
                <span>Henrique Distribuidora · Uberaba, MG</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-[#0A3256]/75">
                  Atendimento em todo o Estado de Minas Gerais
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0A3256] leading-[1.12]">
                Vitrine atacadista de perfumaria, higiene pessoal e cuidados infantis
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Conheça o portfólio oficial da Henrique Distribuidora em Uberaba. Distribuímos
                lenços umedecidos, fraldas, higiene pessoal, linhas capilares e perfumaria para
                drogarias, perfumarias e supermercados em toda Minas Gerais.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalogo"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <span>Explorar Vitrine e Catálogos</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </a>

                {catalogPdf?.enabled && (
                  <button
                    type="button"
                    onClick={openCatalogPdfModal}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0074C7] bg-[#E6F2FC] border border-[#B8D8F2] hover:bg-[#0074C7] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Abrir Catálogo em PDF</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={openResellerArea}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0A3256] bg-white border border-[#B8D8F2] hover:border-[#0074C7] hover:text-[#0074C7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#0074C7]" />
                  <span>{user ? 'Ir para o Painel de Controle' : 'Área do Revendedor'}</span>
                </button>
              </div>
            </div>

            {/* Brand Lockup + Official Instagram Assurance Line */}
            <div className="pt-6 border-t border-[#D6E8F8] flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-xl border border-[#D6E8F8] bg-white p-2 shrink-0 flex items-center justify-center">
                <ResilientImage
                  src={BRAND_LOGO_URL}
                  alt="HD Distribuidora Cosméticos e Higiene Pessoal"
                  className="w-full h-full object-contain"
                  fallbackLabel="HD"
                />
              </div>
              <div className="text-sm text-slate-600 leading-snug space-y-2">
                <p className="font-semibold text-[#0A3256]">
                  Henrique Distribuidora — Cosméticos e Higiene Pessoal
                </p>
                <p className="text-slate-600">
                  Vitrine oficial de linhas e catálogos para lojistas. Tabelas comerciais e
                  condições de atacado sob consulta com nossos representantes em MG.
                </p>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0074C7] hover:text-[#005BA1] transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5 shrink-0" />
                  <span>Acompanhe novidades em {INSTAGRAM_HANDLE}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Media Frame (Full-height cover, matched stretch, Admin uploadable) */}
          <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-[#C6E0F7] bg-[#E8F3FC] min-h-[300px] lg:min-h-[440px]">
            <ResilientImage
              src={heroImageUrl}
              alt="Vitrine atacadista da Henrique Distribuidora com linhas de cuidados capilares, lenços umedecidos, higiene pessoal e perfumaria"
              className="w-full h-full object-cover lg:h-full"
              fallbackLabel="Showroom HD Distribuidora — Uberaba/MG"
            />

            {isAdmin && (
              <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-10">
                {isCustomHero && (
                  <button
                    type="button"
                    disabled={uploadingHero}
                    onClick={handleRestoreHero}
                    title="Restaurar foto padrão da capa"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/95 hover:bg-white text-[#0A3256] text-xs font-semibold shadow-md border border-[#C6E0F7] transition-colors cursor-pointer disabled:opacity-70"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0 text-[#0074C7]" />
                    <span className="hidden sm:inline">Restaurar</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploadingHero}
                  onClick={() => heroInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A3256]/92 hover:bg-[#0074C7] text-white text-xs font-semibold shadow-md transition-colors cursor-pointer disabled:opacity-70"
                >
                  {uploadingHero ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{uploadingHero ? 'Enviando foto...' : 'Alterar foto da capa'}</span>
                </button>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A3256]/90 via-[#0A3256]/45 to-transparent p-6 text-white">
              <p className="text-xs font-semibold text-sky-200">
                Centro de Distribuição Uberaba · Av. Dep. José Marcus Cherem, 1359
              </p>
              <p className="font-display text-lg font-semibold mt-1">
                Mix completo de perfumaria, higiene e linha infantil com pronta entrega em MG
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Logistics Proof Strip */}
        <div className="mt-12 pt-8 border-t border-[#D6E8F8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#E6F2FC] text-[#0074C7] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-[#0A3256] text-lg tabular-nums">
                Uberaba / MG
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Sede logística na Vila São Cristóvão atendendo o Triângulo e todo o estado
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#E6F2FC] text-[#0074C7] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-[#0A3256] text-lg tabular-nums">
                12 Mesorregiões
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Cobertura comercial ativa em 853 municípios mineiros
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#E6F2FC] text-[#0074C7] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-[#0A3256] text-lg tabular-nums">
                Entrega Rápida
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Frota própria no Triângulo Mineiro e transportadoras parceiras em toda MG
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#E6F2FC] text-[#0074C7] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-[#0A3256] text-lg tabular-nums">
                ERP Integrado
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Gestão de catálogo, vendedores regionais e faturamento integrados
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
