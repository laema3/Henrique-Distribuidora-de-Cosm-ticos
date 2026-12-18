import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Baby,
  BookOpen,
  Box,
  Camera,
  CheckCircle2,
  Droplets,
  Eye,
  FileDown,
  FileText,
  Flower2,
  Grid2x2,
  Instagram,
  Loader2,
  MapPin,
  Phone,
  Search,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  PRODUCT_CATEGORIES,
} from '../data/catalogSeed';
import { useStore } from '../context/StoreContext';
import type { Product, ProductCategory } from '../types';
import { processCatalogImageUpload } from '../utils/imageUpload';
import { formatFileSize } from '../utils/pdfCatalog';
import { ResilientImage } from './ResilientImage';

const CATEGORY_ICONS: Record<ProductCategory, React.ComponentType<{ className?: string }>> = {
  'Cuidados Infantis & Lenços': Baby,
  'Higiene Pessoal & Banho': Droplets,
  'Cuidados Capilares': Sparkles,
  'Perfumaria & Desodorantes': Flower2,
  'Skincare & Facial': Sun,
  'Cuidados Bucais & Toucador': Smile,
};

type SortKey = 'featured' | 'name_asc' | 'brand_asc';

export function CatalogSection() {
  const {
    products,
    catalogPdf,
    openCatalogPdfModal,
    user,
    isAdmin,
    setView,
    setDashboardTab,
    setLoginModalOpen,
    updateProductPhoto,
    deleteProduct,
    showToast,
  } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ProductCategory>('Todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<Product | null>(null);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const activeProduct = useMemo(
    () => (activeProductId ? products.find((p) => p.id === activeProductId) ?? null : null),
    [products, activeProductId]
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      const catMatch = selectedCategory === 'Todas' || p.category === selectedCategory;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'pt-BR');
      if (sortBy === 'brand_asc') return a.brand.localeCompare(b.brand, 'pt-BR');
      return Number(b.featured) - Number(a.featured);
    });
  }, [activeProducts, selectedCategory, searchTerm, sortBy]);

  const handleStartPhotoUpload = (product: Product) => {
    if (!isAdmin) return;
    uploadTargetRef.current = product;
    fileInputRef.current?.click();
  };

  const handlePhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = uploadTargetRef.current;
    e.target.value = '';
    if (!file || !target) return;

    setUploadingProductId(target.id);
    try {
      const processed = await processCatalogImageUpload(file);
      await updateProductPhoto(target, processed.dataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar a foto.';
      showToast(msg, 'error');
    } finally {
      setUploadingProductId(null);
      uploadTargetRef.current = null;
    }
  };

  const handleDownloadCatalogSheet = () => {
    const header = [
      'SKU',
      'Marca',
      'Categoria',
      'Produto',
      'Unidades por Caixa/Fardo',
      'Peso Bruto (kg)',
      'Descricao',
    ].join(';');

    const rows = filteredProducts.map((p) =>
      [
        p.sku,
        `"${p.brand.replace(/"/g, '""')}"`,
        `"${p.category}"`,
        `"${p.name.replace(/"/g, '""')}"`,
        p.unitsPerBox,
        p.boxWeightKg.toFixed(1).replace('.', ','),
        `"${p.description.replace(/"/g, '""')}"`,
      ].join(';')
    );

    const csv = '\uFEFF' + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug =
      selectedCategory === 'Todas'
        ? 'completo'
        : selectedCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `catalogo-henrique-distribuidora-${slug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Catálogo (${filteredProducts.length} itens) baixado com sucesso.`, 'success');
  };

  const handleRequestCommercialTable = () => {
    setActiveProductId(null);
    if (user) {
      setDashboardTab('vendedores');
      setView('dashboard');
    } else {
      setLoginModalOpen(true);
    }
  };

  return (
    <section
      id="catalogo"
      className="scroll-mt-28 bg-white py-16 lg:py-20 border-b border-[#D6E8F8]"
    >
      {/* Hidden photo upload input for authenticated admins */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handlePhotoFileSelected}
        className="hidden"
        aria-label="Selecionar nova foto para produto da vitrine"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header + Download Catalog CTA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#D6E8F8]">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0074C7]">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Vitrine de Produtos & Catálogos Oficiais · Henrique Distribuidora</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A3256]">
              Linhas de perfumaria, higiene pessoal e cuidados infantis
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Explore as categorias distribuídas a partir de Uberaba, confira os detalhes de
              fardo e caixa fechada e baixe o catálogo da linha. Valores sob consulta para lojistas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {catalogPdf?.enabled && (
              <button
                type="button"
                onClick={openCatalogPdfModal}
                className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#0074C7] hover:bg-[#005BA1] text-white rounded-lg text-sm font-semibold transition-colors shrink-0 cursor-pointer min-h-[44px]"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Abrir Catálogo em PDF</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setDashboardTab('produtos');
                  setView('dashboard');
                }}
                className="inline-flex items-center gap-2 px-4 py-3 bg-[#0A3256] hover:bg-[#005BA1] text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Gerenciar Fotos & PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadCatalogSheet}
              disabled={filteredProducts.length === 0}
              className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#F2F8FD] border border-[#B8D8F2] hover:bg-[#0074C7] hover:text-white hover:border-[#0074C7] disabled:opacity-50 rounded-lg text-sm font-semibold text-[#0A3256] transition-colors shrink-0 cursor-pointer min-h-[44px]"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">
                Baixar Planilha ({filteredProducts.length} itens)
              </span>
            </button>
          </div>
        </div>

        {/* Dedicated Official PDF Catalog Showcase Card on Home Page */}
        {catalogPdf?.enabled ? (
          <div className="mt-8 rounded-2xl bg-gradient-to-r from-[#0A3256] via-[#005BA1] to-[#0074C7] p-6 sm:p-7 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-14 h-14 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <FileText className="w-7 h-7 text-white" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">
                  Catálogo Completo em PDF · Henrique Distribuidora
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                  {catalogPdf.title}
                </h3>
                <p className="text-xs sm:text-sm text-sky-100/90">
                  {catalogPdf.mode === 'upload'
                    ? `Arquivo pronto para visualização imediata (${catalogPdf.fileName}${
                        catalogPdf.fileSizeBytes
                          ? ` · ${formatFileSize(catalogPdf.fileSizeBytes)}`
                          : ''
                      }).`
                    : 'Clique ao lado para folhear o catálogo oficial completo diretamente na tela.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={openCatalogPdfModal}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-white text-[#0A3256] hover:bg-[#E6F2FC] rounded-xl text-sm font-bold shadow-sm transition-colors cursor-pointer min-h-[48px] whitespace-nowrap"
              >
                <Eye className="w-4 h-4 text-[#0074C7] shrink-0" />
                <span>Abrir Catálogo em PDF</span>
              </button>
            </div>
          </div>
        ) : (
          isAdmin && (
            <div className="mt-8 rounded-2xl bg-[#F2F8FD] border-2 border-dashed border-[#9CC9EE] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#0074C7]/10 text-[#0074C7] flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#0074C7]">
                    Espaço do Catálogo Oficial em PDF (visível somente para você enquanto vazio)
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0A3256]">
                    Nenhum catálogo em PDF publicado ainda
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Envie seu arquivo PDF (até 60 MB com otimização automática) ou cole o link do
                    Google Drive no painel para exibir o banner de abertura aqui na tela inicial.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDashboardTab('produtos');
                  setView('dashboard');
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0074C7] hover:bg-[#005BA1] text-white rounded-xl text-sm font-semibold transition-colors shrink-0 cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Enviar Catálogo em PDF</span>
              </button>
            </div>
          )
        )}

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('Todas')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              selectedCategory === 'Todas'
                ? 'bg-[#0074C7] text-white'
                : 'bg-[#F2F8FD] text-[#0A3256] border border-[#D6E8F8] hover:border-[#0074C7]'
            }`}
          >
            <Grid2x2 className="w-4 h-4 shrink-0" />
            <span>Todas as Linhas ({activeProducts.length})</span>
          </button>

          {PRODUCT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat];
            const count = activeProducts.filter((p) => p.category === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  active
                    ? 'bg-[#0074C7] text-white'
                    : 'bg-[#F2F8FD] text-[#0A3256] border border-[#D6E8F8] hover:border-[#0074C7]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>
                  {cat} ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Sort Toolbar */}
        <div className="mt-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#0074C7]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por produto, marca (ex: Junqueira Wipes) ou SKU..."
              aria-label="Buscar na vitrine de produtos"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#C6E0F7] rounded-lg text-sm text-[#0A3256] placeholder:text-slate-400 focus:border-[#0074C7] focus:outline-none min-h-[42px]"
            />
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-[#0074C7]/70 shrink-0" />
            <label
              htmlFor="catalog-sort"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              Ordenar:
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="px-3 py-2 bg-white border border-[#C6E0F7] rounded-lg text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[42px]"
            >
              <option value="featured">Destaques do catálogo</option>
              <option value="name_asc">Nome do produto (A–Z)</option>
              <option value="brand_asc">Marca (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Showcase Product Grid (Vitrine) */}
        {filteredProducts.length === 0 ? (
          <div className="mt-10 bg-[#F2F8FD] border border-[#D6E8F8] rounded-xl p-10 text-center space-y-3">
            <p className="font-display font-semibold text-[#0A3256]">
              Nenhum produto encontrado com esses filtros
            </p>
            <p className="text-sm text-slate-600">
              Limpe a busca ou selecione outra categoria na vitrine da Henrique Distribuidora.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Todas');
                setSearchTerm('');
              }}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-[#0074C7] border border-[#0074C7] rounded-lg hover:bg-white cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const isUploading = uploadingProductId === product.id;
              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#D6E8F8] rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#0074C7]/60"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-[#F2F8FD] overflow-hidden border-b border-[#E6F2FC] group">
                      <button
                        type="button"
                        onClick={() => setActiveProductId(product.id)}
                        className="block w-full h-full cursor-pointer text-left"
                      >
                        <ResilientImage
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                          fallbackLabel={product.name}
                        />
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartPhotoUpload(product);
                          }}
                          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A3256]/90 hover:bg-[#0074C7] text-white text-xs font-semibold shadow-md transition-colors cursor-pointer disabled:opacity-70"
                        >
                          {isUploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <Camera className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{isUploading ? 'Enviando...' : 'Alterar foto'}</span>
                        </button>
                      )}
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate font-semibold text-[#0074C7]">
                          {product.brand} · {product.category}
                        </span>
                        <span className="font-mono tabular-nums shrink-0 text-slate-500">
                          {product.sku}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold text-[#0A3256] leading-snug min-h-[2.75rem]">
                        {product.name}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {product.description}
                      </p>

                      <div className="pt-3 border-t border-[#E6F2FC] flex items-center justify-between text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0A3256]">
                          <Box className="w-3.5 h-3.5 text-[#0074C7] shrink-0" />
                          Embalagem:{' '}
                          <strong className="font-mono tabular-nums">{product.unitsPerBox}</strong>{' '}
                          un
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {product.boxWeightKg.toFixed(1)} kg/cx
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Pronta entrega Uberaba
                        </span>
                        <span className="text-[#0A3256]/70 font-medium">Sob consulta</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveProductId(product.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0074C7] bg-[#F2F8FD] border border-[#D6E8F8] hover:bg-[#0074C7] hover:text-white hover:border-[#0074C7] rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
                    >
                      <Eye className="w-4 h-4 shrink-0" />
                      <span>Ver Ficha do Produto</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Specification Modal (Vitrine) */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A3256]/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha técnica de ${activeProduct.name}`}
        >
          <div className="max-w-2xl w-full bg-white border border-[#D6E8F8] rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#D6E8F8] bg-[#F7FBFF] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-[#0074C7] font-semibold font-mono tabular-nums">
                  {activeProduct.sku} · {activeProduct.brand} · {activeProduct.category}
                </p>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0A3256] truncate">
                  {activeProduct.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fechar ficha do produto"
                onClick={() => setActiveProductId(null)}
                className="w-9 h-9 rounded-lg border border-[#D6E8F8] bg-white flex items-center justify-center text-[#0A3256] hover:bg-[#F2F8FD] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-12 gap-6">
              <div className="sm:col-span-5 space-y-3">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#D6E8F8] bg-[#F2F8FD]">
                  <ResilientImage
                    src={activeProduct.imageUrl}
                    alt={activeProduct.name}
                    className="w-full h-full object-cover"
                    fallbackLabel={activeProduct.name}
                  />
                </div>

                {isAdmin && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={uploadingProductId === activeProduct.id}
                      onClick={() => handleStartPhotoUpload(activeProduct)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#0074C7] bg-[#F2F8FD] border border-[#B8D8F2] hover:bg-[#0074C7] hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {uploadingProductId === activeProduct.id ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      ) : (
                        <Upload className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {uploadingProductId === activeProduct.id
                          ? 'Enviando nova foto...'
                          : 'Alterar foto por upload'}
                      </span>
                    </button>

                    {confirmDeleteId === activeProduct.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={deletingProductId === activeProduct.id}
                          onClick={async () => {
                            setDeletingProductId(activeProduct.id);
                            try {
                              await deleteProduct(activeProduct.id);
                              setConfirmDeleteId(null);
                              setActiveProductId(null);
                            } finally {
                              setDeletingProductId(null);
                            }
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {deletingProductId === activeProduct.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>Confirmar exclusão</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeProduct.id)}
                        className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-600 bg-red-50/60 border border-red-200 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Excluir produto do catálogo</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {activeProduct.description}
                </p>

                <div className="p-4 rounded-xl bg-[#F2F8FD] border border-[#D6E8F8] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Embalagem atacado</span>
                    <span className="font-semibold text-[#0A3256] font-mono tabular-nums">
                      Caixa/Fardo ({activeProduct.unitsPerBox} unidades)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Peso bruto aproximado</span>
                    <span className="font-semibold text-[#0A3256] font-mono tabular-nums">
                      {activeProduct.boxWeightKg.toFixed(1)} kg
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Disponibilidade</span>
                    <span className="font-semibold text-emerald-700">
                      Pronta entrega — CD Uberaba/MG
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Atendimento comercial</span>
                    <span className="font-semibold text-[#0A3256]">Lojistas e Revendedores MG</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#0074C7] shrink-0" />
                    <span>Av. Dep. José Marcus Cherem, 1359 — Uberaba/MG</span>
                  </p>
                  <p className="flex items-center gap-2 font-mono tabular-nums">
                    <Phone className="w-4 h-4 text-[#0074C7] shrink-0" />
                    <span>Central Comercial: (34) 3315-2048</span>
                  </p>
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-[#0074C7] font-semibold hover:underline"
                  >
                    <Instagram className="w-4 h-4 shrink-0" />
                    <span>{INSTAGRAM_HANDLE}</span>
                  </a>
                </div>

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleRequestCommercialTable}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors cursor-pointer min-h-[42px]"
                  >
                    <span>Consultar Tabela com Representante</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveProductId(null)}
                    className="px-4 py-2.5 text-sm font-medium text-[#0A3256] border border-[#C6E0F7] rounded-lg hover:bg-[#F2F8FD] cursor-pointer min-h-[42px]"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
