import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatFileSize } from '../utils/pdfCatalog';

type LoadedPdfState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; kind: 'blob'; blobUrl: string }
  | { status: 'ready'; kind: 'url'; url: string; embedUrl: string }
  | { status: 'error'; message: string };

export function PdfCatalogModal() {
  const { catalogPdf, pdfModalOpen, closeCatalogPdfModal, loadCatalogPdfData } = useStore();
  const [state, setState] = useState<LoadedPdfState>({ status: 'idle' });

  useEffect(() => {
    if (!pdfModalOpen || !catalogPdf?.enabled) {
      setState({ status: 'idle' });
      return;
    }

    let cancelled = false;
    setState({ status: 'loading' });

    loadCatalogPdfData()
      .then((res) => {
        if (cancelled) return;
        if (res.kind === 'blob') {
          setState({ status: 'ready', kind: 'blob', blobUrl: res.blobUrl });
        } else {
          setState({ status: 'ready', kind: 'url', url: res.url, embedUrl: res.embedUrl });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : 'Não foi possível carregar o catálogo em PDF.';
        setState({ status: 'error', message: msg });
      });

    return () => {
      cancelled = true;
    };
  }, [pdfModalOpen, catalogPdf, loadCatalogPdfData]);

  if (!pdfModalOpen || !catalogPdf) return null;

  const openHref =
    state.status === 'ready'
      ? state.kind === 'blob'
        ? state.blobUrl
        : state.url
      : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-[#0A3256]/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={catalogPdf.title}
    >
      <div className="w-full max-w-5xl h-[92vh] bg-white border border-[#C6E0F7] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Top Toolbar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#D6E8F8] bg-[#F7FBFF] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0074C7] text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0A3256] truncate">
                {catalogPdf.title}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {catalogPdf.mode === 'upload'
                  ? `${catalogPdf.fileName}${
                      catalogPdf.fileSizeBytes ? ` · ${formatFileSize(catalogPdf.fileSizeBytes)}` : ''
                    }`
                  : 'Catálogo PDF Oficial · Henrique Distribuidora'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {state.status === 'ready' && state.kind === 'blob' && (
              <a
                href={state.blobUrl}
                download={catalogPdf.fileName || 'catalogo-henrique-distribuidora.pdf'}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Baixar PDF</span>
              </a>
            )}

            {openHref && (
              <a
                href={openHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0A3256] bg-white border border-[#C6E0F7] hover:border-[#0074C7] hover:text-[#0074C7] rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Abrir em nova aba</span>
              </a>
            )}

            <button
              type="button"
              aria-label="Fechar visualizador de PDF"
              onClick={closeCatalogPdfModal}
              className="w-9 h-9 rounded-lg border border-[#D6E8F8] bg-white flex items-center justify-center text-[#0A3256] hover:bg-[#F2F8FD] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 bg-slate-100 relative overflow-hidden">
          {state.status === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#0A3256]">
              <Loader2 className="w-8 h-8 animate-spin text-[#0074C7]" />
              <p className="text-sm font-semibold">Carregando catálogo em PDF...</p>
            </div>
          )}

          {state.status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
              <p className="font-display font-bold text-[#0A3256]">
                Não foi possível exibir o catálogo
              </p>
              <p className="text-sm text-slate-600 max-w-md">{state.message}</p>
            </div>
          )}

          {state.status === 'ready' && state.kind === 'blob' && (
            <object
              data={state.blobUrl}
              type="application/pdf"
              className="w-full h-full"
              aria-label={catalogPdf.title}
            >
              <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-4 bg-white">
                <FileText className="w-10 h-10 text-[#0074C7]" />
                <div className="space-y-1 max-w-sm">
                  <p className="font-display font-bold text-[#0A3256]">{catalogPdf.title}</p>
                  <p className="text-sm text-slate-600">
                    Seu navegador móvel prefere abrir este PDF diretamente pelo botão abaixo.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <a
                    href={state.blobUrl}
                    download={catalogPdf.fileName || 'catalogo-henrique-distribuidora.pdf'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0074C7] hover:bg-[#005BA1] rounded-lg"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar Catálogo PDF</span>
                  </a>
                  <a
                    href={state.blobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0A3256] border border-[#C6E0F7] rounded-lg hover:bg-[#F2F8FD]"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Abrir em Nova Aba</span>
                  </a>
                </div>
              </div>
            </object>
          )}

          {state.status === 'ready' && state.kind === 'url' && (
            <iframe
              src={state.embedUrl}
              title={catalogPdf.title}
              className="w-full h-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
