import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  ImagePlus,
  Link2,
  Loader2,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CATEGORY_IMAGES,
  HERO_SHOWROOM_IMAGE,
  PRODUCT_CATEGORIES,
} from '../../data/catalogSeed';
import { formatCurrency } from '../../data/minasGerais';
import { useStore } from '../../context/StoreContext';
import type { Product, ProductCategory } from '../../types';
import { processCatalogImageUpload } from '../../utils/imageUpload';
import { formatFileSize, type PdfProgressInfo } from '../../utils/pdfCatalog';
import { ResilientImage } from '../ResilientImage';

interface ProductFormState {
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  description: string;
  unitsPerBox: number;
  unitWholesalePrice: number;
  suggestedRetailPrice: number;
  boxWeightKg: number;
  stockBoxes: number;
  imageUrl: string;
  active: boolean;
  featured: boolean;
}

const EMPTY_PRODUCT: ProductFormState = {
  sku: 'HD-NEW-801',
  name: '',
  brand: '',
  category: 'Cuidados Infantis & Lenços',
  description: '',
  unitsPerBox: 12,
  unitWholesalePrice: 18.5,
  suggestedRetailPrice: 36.9,
  boxWeightKg: 4.5,
  stockBoxes: 80,
  imageUrl: CATEGORY_IMAGES['Cuidados Infantis & Lenços'],
  active: true,
  featured: false,
};

export function CatalogManagerView() {
  const {
    heroImageUrl,
    catalogPdf,
    openCatalogPdfModal,
    setView,
    products,
    isAdmin,
    saveProduct,
    updateProductPhoto,
    updateHeroImage,
    resetHeroImage,
    uploadCatalogPdf,
    saveCatalogPdfUrl,
    removeCatalogPdf,
    deleteProduct,
    showToast,
  } = useStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'Todas' | ProductCategory>('Todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT);
  const [customPhotoSelected, setCustomPhotoSelected] = useState(false);
  const [photoMeta, setPhotoMeta] = useState<string | null>(null);
  const [uploadingModalPhoto, setUploadingModalPhoto] = useState(false);
  const [uploadingRowId, setUploadingRowId] = useState<string | null>(null);
  const [deletingRowId, setDeletingRowId] = useState<string | null>(null);
  const [uploadingHeroBanner, setUploadingHeroBanner] = useState(false);
  const [pdfMode, setPdfMode] = useState<'upload' | 'url'>('upload');
  const [pdfTitle, setPdfTitle] = useState('Catálogo Oficial Henrique Distribuidora');
  const [pdfUrlInput, setPdfUrlInput] = useState('');
  const [savingPdf, setSavingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<PdfProgressInfo | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);

  const modalFileInputRef = useRef<HTMLInputElement | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const quickTargetProductRef = useRef<Product | null>(null);

  useEffect(() => {
    if (catalogPdf) {
      setPdfTitle(catalogPdf.title || 'Catálogo Oficial Henrique Distribuidora');
      setPdfMode(catalogPdf.mode);
      if (catalogPdf.mode === 'url') {
        setPdfUrlInput(catalogPdf.pdfUrl);
      }
    }
  }, [catalogPdf]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const cMatch = catFilter === 'Todas' || p.category === catFilter;
      const tMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return cMatch && tMatch;
    });
  }, [products, search, catFilter]);

  const openNew = () => {
    setEditingId(undefined);
    setCustomPhotoSelected(false);
    setPhotoMeta(null);
    setForm({
      ...EMPTY_PRODUCT,
      sku: `HD-PRD-${Math.floor(800 + Math.random() * 199)}`,
      imageUrl: CATEGORY_IMAGES[EMPTY_PRODUCT.category],
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    const isDefaultCatImg = Object.values(CATEGORY_IMAGES).includes(p.imageUrl);
    setCustomPhotoSelected(!isDefaultCatImg);
    setPhotoMeta(null);
    setForm({
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      category: p.category,
      description: p.description,
      unitsPerBox: p.unitsPerBox,
      unitWholesalePrice: p.unitWholesalePrice,
      suggestedRetailPrice: p.suggestedRetailPrice,
      boxWeightKg: p.boxWeightKg,
      stockBoxes: p.stockBoxes,
      imageUrl: p.imageUrl || CATEGORY_IMAGES[p.category],
      active: p.active,
      featured: p.featured,
    });
    setModalOpen(true);
  };

  const handleModalPhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadingModalPhoto(true);
    try {
      const processed = await processCatalogImageUpload(file);
      setForm((prev) => ({ ...prev, imageUrl: processed.dataUrl }));
      setCustomPhotoSelected(true);
      setPhotoMeta(`${processed.width}×${processed.height}px · ${processed.sizeKb} KB`);
      showToast('Foto carregada e otimizada. Clique em Salvar Produto para confirmar.', 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar a foto.';
      showToast(msg, 'error');
    } finally {
      setUploadingModalPhoto(false);
      if (modalFileInputRef.current) modalFileInputRef.current.value = '';
    }
  };

  const handleTriggerQuickUpload = (product: Product) => {
    quickTargetProductRef.current = product;
    quickFileInputRef.current?.click();
  };

  const handleQuickFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = quickTargetProductRef.current;
    e.target.value = '';
    if (!file || !target) return;

    setUploadingRowId(target.id);
    try {
      const processed = await processCatalogImageUpload(file);
      await updateProductPhoto(target, processed.dataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível atualizar a foto.';
      showToast(msg, 'error');
    } finally {
      setUploadingRowId(null);
      quickTargetProductRef.current = null;
    }
  };

  const handleCategoryChange = (nextCategory: ProductCategory) => {
    setForm((prev) => ({
      ...prev,
      category: nextCategory,
      imageUrl: customPhotoSelected ? prev.imageUrl : CATEGORY_IMAGES[nextCategory],
    }));
  };

  const handleRestoreDefaultPhoto = () => {
    setForm((prev) => ({ ...prev, imageUrl: CATEGORY_IMAGES[prev.category] }));
    setCustomPhotoSelected(false);
    setPhotoMeta(null);
  };

  const handleHeroBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingHeroBanner(true);
    try {
      const processed = await processCatalogImageUpload(file, 'hero');
      await updateHeroImage(processed.dataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível atualizar a foto da capa.';
      showToast(msg, 'error');
    } finally {
      setUploadingHeroBanner(false);
    }
  };

  const handleDeleteRow = async (product: Product) => {
    if (deletingRowId) return;
    setDeletingRowId(product.id);
    try {
      await deleteProduct(product.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível excluir o produto.';
      showToast(msg, 'error');
    } finally {
      setDeletingRowId(null);
    }
  };

  const handlePdfFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPdfError(null);
    setSavingPdf(true);
    setPdfProgress({
      stage: 'reading',
      percent: 2,
      message: 'Iniciando leitura do arquivo PDF...',
    });
    try {
      await uploadCatalogPdf(file, pdfTitle, (info) => setPdfProgress(info));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar o arquivo PDF.';
      setPdfError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingPdf(false);
      setPdfProgress(null);
    }
  };

  const handleSavePdfLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setPdfError(null);
    setSavingPdf(true);
    try {
      await saveCatalogPdfUrl(pdfUrlInput, pdfTitle);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível salvar o link do PDF.';
      setPdfError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingPdf(false);
    }
  };

  const handleRemovePdf = async () => {
    setPdfError(null);
    setSavingPdf(true);
    try {
      await removeCatalogPdf();
      setPdfUrlInput('');
    } finally {
      setSavingPdf(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProduct(
        {
          ...form,
          imageUrl: form.imageUrl || CATEGORY_IMAGES[form.category],
        },
        editingId
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Hidden input for instant row photo upload */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleQuickFileChange}
        className="hidden"
        aria-label="Selecionar nova foto para produto do catálogo"
      />
      <input
        ref={heroFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleHeroBannerFileChange}
        className="hidden"
        aria-label="Selecionar nova foto da capa principal da vitrine"
      />

      {isAdmin && (
        <div className="bg-white border border-[#D6E8F8] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-full sm:w-44 h-28 rounded-lg overflow-hidden border border-[#C6E0F7] bg-[#F2F8FD] shrink-0">
            <ResilientImage
              src={heroImageUrl}
              alt="Foto principal do topo da vitrine"
              className="w-full h-full object-cover"
              fallbackLabel="Capa da Vitrine"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <p className="text-xs font-semibold text-[#0074C7]">
              Foto Principal do Topo (ao lado do título da vitrine)
            </p>
            <p className="text-sm font-bold text-[#0A3256]">
              Imagem de destaque da Henrique Distribuidora
            </p>
            <p className="text-xs text-slate-500">
              Envie uma foto da fachada, estoque, showroom ou campanha atual em JPG, PNG ou WEBP.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={uploadingHeroBanner}
              onClick={() => heroFileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors cursor-pointer disabled:opacity-60 min-h-[40px]"
            >
              {uploadingHeroBanner ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Upload className="w-4 h-4 shrink-0" />
              )}
              <span>{uploadingHeroBanner ? 'Enviando...' : 'Alterar Foto da Capa'}</span>
            </button>
            {heroImageUrl !== HERO_SHOWROOM_IMAGE && (
              <button
                type="button"
                disabled={uploadingHeroBanner}
                onClick={() => resetHeroImage()}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#0A3256] bg-[#F2F8FD] border border-[#C6E0F7] hover:border-[#0074C7] rounded-lg transition-colors cursor-pointer min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0 text-[#0074C7]" />
                <span>Restaurar</span>
              </button>
            )}
          </div>
        </div>
      )}

      <input
        ref={pdfFileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handlePdfFileUpload}
        className="hidden"
        aria-label="Selecionar arquivo PDF do catálogo oficial"
      />

      {isAdmin && (
        <div className="bg-white border border-[#D6E8F8] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#E6F2FC] text-[#0074C7] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0074C7]">
                  Catálogo Oficial em PDF (exibido na vitrine para os clientes)
                </p>
                <h3 className="text-sm font-bold text-[#0A3256]">
                  Envie o arquivo PDF ou cole o link do catálogo completo
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ao publicar, o botão <strong>Abrir Catálogo em PDF</strong> aparece no topo e no
                  catálogo da vitrine para leitura imediata.
                </p>
              </div>
            </div>

            {catalogPdf?.enabled && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openCatalogPdfModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0074C7] bg-[#F2F8FD] border border-[#B8D8F2] hover:bg-[#0074C7] hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Visualizar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('storefront')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0A3256] bg-white border border-[#C6E0F7] hover:border-[#0074C7] hover:text-[#0074C7] rounded-lg transition-colors cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5 shrink-0" />
                  <span>Ver na Vitrine</span>
                </button>
                <button
                  type="button"
                  disabled={savingPdf}
                  onClick={handleRemovePdf}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 bg-red-50/70 border border-red-200 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Remover</span>
                </button>
              </div>
            )}
          </div>

          {catalogPdf?.enabled && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <span className="inline-flex items-center gap-2 font-medium min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">
                  Publicado na tela inicial: <strong>{catalogPdf.title}</strong> (
                  {catalogPdf.mode === 'upload'
                    ? `${catalogPdf.fileName}${
                        catalogPdf.fileSizeBytes
                          ? ` · ${formatFileSize(catalogPdf.fileSizeBytes)}`
                          : ''
                      }`
                    : catalogPdf.pdfUrl}
                  )
                </span>
              </span>
            </div>
          )}

          {catalogPdf && !catalogPdf.enabled && !savingPdf && (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Um envio anterior foi interrompido antes de concluir. Selecione o PDF novamente ou
                cole o link do Google Drive para publicar na tela inicial.
              </span>
            </div>
          )}

          {pdfError && (
            <div className="flex items-start justify-between gap-2.5 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{pdfError}</span>
              </div>
              <button
                type="button"
                aria-label="Fechar aviso de erro"
                onClick={() => setPdfError(null)}
                className="text-red-500 hover:text-red-700 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
            <div className="lg:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título do Catálogo PDF
              </label>
              <input
                type="text"
                value={pdfTitle}
                onChange={(e) => setPdfTitle(e.target.value)}
                maxLength={120}
                placeholder="Ex: Catálogo Atacado Henrique Distribuidora 2026"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[40px]"
              />
            </div>

            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPdfMode('upload')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    pdfMode === 'upload'
                      ? 'bg-[#0074C7] text-white'
                      : 'bg-[#F2F8FD] text-[#0A3256] border border-[#D6E8F8]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload de PDF (até 60 MB)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPdfMode('url')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    pdfMode === 'url'
                      ? 'bg-[#0074C7] text-white'
                      : 'bg-[#F2F8FD] text-[#0A3256] border border-[#D6E8F8]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Link do PDF (Google Drive / URL)</span>
                </button>
              </div>

              {pdfMode === 'upload' ? (
                <div className="space-y-3 p-3 rounded-lg bg-[#F7FBFF] border border-dashed border-[#B8D8F2]">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <button
                      type="button"
                      disabled={savingPdf}
                      onClick={() => pdfFileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {savingPdf ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      ) : (
                        <Upload className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {savingPdf
                          ? 'Processando PDF...'
                          : catalogPdf?.mode === 'upload'
                          ? 'Trocar Arquivo PDF'
                          : 'Selecionar Arquivo PDF'}
                      </span>
                    </button>
                    <p className="text-xs text-slate-600">
                      Envie arquivos <strong>.pdf</strong> de até <strong>60 MB</strong>. Arquivos
                      grandes (ex: 28 MB) são otimizados automaticamente para abrir rápido no celular
                      e computador.
                    </p>
                  </div>

                  {savingPdf && pdfProgress && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#0A3256]">{pdfProgress.message}</span>
                        <span className="font-mono font-semibold text-[#0074C7] tabular-nums">
                          {pdfProgress.percent}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#D6E8F8] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0074C7] transition-all duration-200 rounded-full"
                          style={{ width: `${pdfProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSavePdfLink} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    required
                    value={pdfUrlInput}
                    onChange={(e) => setPdfUrlInput(e.target.value)}
                    placeholder="https://drive.google.com/file/d/... ou link direto do .pdf"
                    className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[40px]"
                  />
                  <button
                    type="submit"
                    disabled={savingPdf}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors cursor-pointer disabled:opacity-60 shrink-0 min-h-[40px]"
                  >
                    {savingPdf ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Link2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{savingPdf ? 'Salvando...' : 'Publicar Link'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar SKU, produto ou marca..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:border-[#0074C7] focus:outline-none min-h-[40px]"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'Todas' | ProductCategory)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:border-[#0074C7] focus:outline-none min-h-[40px]"
          >
            <option value="Todas">Todas as categorias</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <PackagePlus className="w-4 h-4" />
            <span>Novo Produto</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-semibold">Foto</th>
                <th className="py-3 px-4 font-semibold">SKU</th>
                <th className="py-3 px-4 font-semibold">Produto / Marca</th>
                <th className="py-3 px-4 font-semibold">Categoria</th>
                <th className="py-3 px-4 font-semibold text-right">Un/Cx</th>
                <th className="py-3 px-4 font-semibold text-right">Unitário</th>
                <th className="py-3 px-4 font-semibold text-right">Caixa</th>
                <th className="py-3 px-4 font-semibold text-right">Estoque</th>
                <th className="py-3 px-4 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isUploadingRow = uploadingRowId === p.id;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4">
                      <div className="relative w-14 h-11 rounded-lg overflow-hidden border border-[#D6E8F8] bg-[#F2F8FD] group shrink-0">
                        <ResilientImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          fallbackLabel={p.name}
                        />
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={isUploadingRow}
                            onClick={() => handleTriggerQuickUpload(p)}
                            title="Alterar foto por upload"
                            aria-label={`Alterar foto de ${p.name}`}
                            className="absolute inset-0 bg-[#0A3256]/60 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                          >
                            {isUploadingRow ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Camera className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-600 whitespace-nowrap">
                      {p.sku}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 text-sm">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.brand}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {p.category}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700">
                      {p.unitsPerBox}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {formatCurrency(p.unitWholesalePrice)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-[#0074C7] whitespace-nowrap">
                      {formatCurrency(p.unitWholesalePrice * p.unitsPerBox)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {p.stockBoxes} cx
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              disabled={isUploadingRow}
                              title="Alterar foto por upload"
                              aria-label={`Enviar nova foto para ${p.name}`}
                              onClick={() => handleTriggerQuickUpload(p)}
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-[#C6E0F7] bg-[#F2F8FD] text-xs font-semibold text-[#0074C7] hover:bg-[#0074C7] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {isUploadingRow ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Camera className="w-3.5 h-3.5" />
                              )}
                              <span>Foto</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Editar ${p.name}`}
                              onClick={() => openEdit(p)}
                              className="w-8 h-8 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:border-[#0074C7] hover:text-[#0074C7] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingRowId === p.id}
                              aria-label={`Excluir ${p.name}`}
                              title="Excluir produto do catálogo"
                              onClick={() => handleDeleteRow(p)}
                              className="w-8 h-8 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:border-red-300 hover:text-red-600 cursor-pointer disabled:opacity-60"
                            >
                              {deletingRowId === p.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-500">Em catálogo</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal with Photo Upload */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A3256]/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-xl w-full bg-white border border-[#D6E8F8] rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0A3256]">
                {editingId ? 'Editar Produto do Catálogo' : 'Cadastrar Produto no Catálogo'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-sm">
              {/* Product Photo Upload Block */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#0A3256]">
                    Foto do Produto na Vitrine
                  </label>
                  {customPhotoSelected && (
                    <button
                      type="button"
                      onClick={handleRestoreDefaultPhoto}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0074C7] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restaurar imagem padrão</span>
                    </button>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    handleModalPhotoFile(file);
                  }}
                  className={`flex flex-col sm:flex-row items-center gap-4 p-3.5 rounded-xl border-2 border-dashed transition-colors ${
                    dragActive
                      ? 'border-[#0074C7] bg-[#E6F2FC]'
                      : 'border-[#C6E0F7] bg-[#F7FBFF]'
                  }`}
                >
                  <div className="w-32 h-24 rounded-lg overflow-hidden border border-[#D6E8F8] bg-white shrink-0">
                    <ResilientImage
                      src={form.imageUrl}
                      alt={form.name || 'Prévia do produto'}
                      className="w-full h-full object-cover"
                      fallbackLabel="Prévia"
                    />
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Arraste uma foto aqui ou clique abaixo para enviar do computador ou celular
                      (JPG, PNG ou WEBP).
                    </p>
                    {photoMeta && (
                      <p className="text-[11px] font-mono text-[#0074C7] font-semibold">
                        Otimizada: {photoMeta}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <input
                        ref={modalFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleModalPhotoFile(e.target.files?.[0])}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingModalPhoto}
                        onClick={() => modalFileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {uploadingModalPhoto ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {uploadingModalPhoto ? 'Processando...' : 'Enviar Foto por Upload'}
                        </span>
                      </button>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <ImagePlus className="w-3.5 h-3.5 text-[#0074C7]" />
                        Ajuste automático para vitrine
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nome do Produto
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Marca</label>
                  <input
                    type="text"
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoria
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descrição Comercial
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Un/Cx</label>
                  <input
                    type="number"
                    min={1}
                    value={form.unitsPerBox}
                    onChange={(e) => setForm({ ...form, unitsPerBox: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Atacado R$
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.1}
                    value={form.unitWholesalePrice}
                    onChange={(e) =>
                      setForm({ ...form, unitWholesalePrice: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sugerido R$
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.1}
                    value={form.suggestedRetailPrice}
                    onChange={(e) =>
                      setForm({ ...form, suggestedRetailPrice: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Peso Cx (kg)
                  </label>
                  <input
                    type="number"
                    min={0.2}
                    step={0.1}
                    value={form.boxWeightKg}
                    onChange={(e) => setForm({ ...form, boxWeightKg: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estoque Cx
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stockBoxes}
                    onChange={(e) => setForm({ ...form, stockBoxes: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingModalPhoto}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>{saving ? 'Salvando...' : 'Salvar Produto'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
