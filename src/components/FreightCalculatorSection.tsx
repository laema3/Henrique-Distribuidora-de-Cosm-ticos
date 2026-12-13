import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Truck,
} from 'lucide-react';
import {
  calculateMgFreight,
  formatCep,
  formatCurrency,
  MG_REGIONS,
} from '../data/minasGerais';
import { useStore } from '../context/StoreContext';

export function FreightCalculatorSection() {
  const { user, setView, setDashboardTab, setLoginModalOpen } = useStore();
  const [cepInput, setCepInput] = useState('38010-120');
  const [selectedRegion, setSelectedRegion] = useState(MG_REGIONS[0].name);
  const [simSubtotal, setSimSubtotal] = useState(1450);
  const [simWeight, setSimWeight] = useState(28);

  const quote = useMemo(
    () =>
      calculateMgFreight({
        cep: cepInput,
        regionName: selectedRegion,
        weightKg: simWeight,
        subtotal: simSubtotal,
      }),
    [cepInput, selectedRegion, simWeight, simSubtotal]
  );

  const handleRegionPick = (regionName: string) => {
    setSelectedRegion(regionName);
    const info = MG_REGIONS.find((r) => r.name === regionName);
    if (info) {
      setCepInput(`${info.cepPrefixes[0].padEnd(5, '0')}-000`);
    }
  };

  const freeProgress = quote.valid
    ? Math.min(100, Math.round((simSubtotal / quote.freeFreightThreshold) * 100))
    : 0;

  const handleContactRegionalRep = () => {
    if (user) {
      setDashboardTab('vendedores');
      setView('dashboard');
    } else {
      setLoginModalOpen(true);
    }
  };

  return (
    <section id="frete-mg" className="bg-[#F2F8FD] py-16 lg:py-20 border-b border-[#D6E8F8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Form Panel */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0074C7]">
                <Calculator className="w-4 h-4 shrink-0" />
                <span>Simulador de Frete e Prazo · Origem Uberaba (CD HD)</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A3256]">
                Estime prazo e valor de entrega para qualquer cidade de Minas Gerais
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Informe o CEP do seu estabelecimento (faixa mineira 30000-000 a 39999-999) ou
                selecione sua mesorregião para consultar rotas da frota própria e prazos de entrega.
              </p>
            </div>

            <div className="bg-white border border-[#D6E8F8] rounded-xl p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="mg-cep-input"
                    className="block text-xs font-semibold text-[#0A3256] mb-1.5"
                  >
                    CEP de destino em Minas Gerais
                  </label>
                  <input
                    id="mg-cep-input"
                    type="text"
                    inputMode="numeric"
                    value={cepInput}
                    onChange={(e) => setCepInput(formatCep(e.target.value))}
                    placeholder="38010-000"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#C6E0F7] rounded-lg font-mono tabular-nums text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[42px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="mg-region-select"
                    className="block text-xs font-semibold text-[#0A3256] mb-1.5"
                  >
                    Ou escolha a região de MG
                  </label>
                  <select
                    id="mg-region-select"
                    value={selectedRegion}
                    onChange={(e) => handleRegionPick(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#C6E0F7] rounded-lg text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[42px]"
                  >
                    {MG_REGIONS.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.shortName} ({r.hubCities[0]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6F2FC]">
                <div>
                  <label
                    htmlFor="sim-subtotal"
                    className="block text-xs font-semibold text-[#0A3256] mb-1.5"
                  >
                    Volume estimado da compra (R$)
                  </label>
                  <input
                    id="sim-subtotal"
                    type="number"
                    min={500}
                    max={50000}
                    step={50}
                    value={simSubtotal}
                    onChange={(e) => setSimSubtotal(Math.max(100, Number(e.target.value) || 0))}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#C6E0F7] rounded-lg font-mono tabular-nums text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[42px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sim-weight"
                    className="block text-xs font-semibold text-[#0A3256] mb-1.5"
                  >
                    Peso aproximado das caixas (kg)
                  </label>
                  <input
                    id="sim-weight"
                    type="number"
                    min={1}
                    max={2000}
                    step={1}
                    value={simWeight}
                    onChange={(e) => setSimWeight(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#C6E0F7] rounded-lg font-mono tabular-nums text-sm text-[#0A3256] focus:border-[#0074C7] focus:outline-none min-h-[42px]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Freight Result Panel */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-5 h-5 text-[#0077C8] shrink-0" />
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Cotação Logística Automática
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-slate-500">
                  CD Uberaba → {quote.cepFormatted || 'MG'}
                </span>
              </div>

              {!quote.valid ? (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>{quote.errorMessage}</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <span className="text-xs text-slate-500 block">Valor do Frete</span>
                      <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                        {quote.isFreeFreight ? (
                          <span className="text-emerald-700">Grátis</span>
                        ) : (
                          formatCurrency(quote.freightCost)
                        )}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs text-slate-500 block">Prazo Estimado</span>
                      <p className="font-mono tabular-nums text-2xl font-bold text-[#0077C8]">
                        {quote.estimatedDays} {quote.estimatedDays === 1 ? 'dia útil' : 'dias úteis'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs text-slate-500 block">Distância de Uberaba</span>
                      <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                        {quote.distanceKm === 0 ? 'Sede' : `${quote.distanceKm} km`}
                      </p>
                    </div>
                  </div>

                  {/* Route Metadata List */}
                  <div className="space-y-2.5 pt-4 border-t border-slate-200 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <MapPin className="w-4 h-4 text-[#0077C8]" />
                        Mesorregião atendida
                      </span>
                      <span className="font-medium text-slate-900 text-right">
                        {quote.regionName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Truck className="w-4 h-4 text-[#0077C8]" />
                        Modal de transporte
                      </span>
                      <span className="font-medium text-slate-900 text-right">{quote.carrier}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Package className="w-4 h-4 text-[#0077C8]" />
                        Peso calculado
                      </span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {quote.weightKg} kg
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Clock className="w-4 h-4 text-[#0077C8]" />
                        Corte para expedição no mesmo dia
                      </span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        Até 15h30 (Seg–Sex)
                      </span>
                    </div>
                  </div>

                  {/* Free Freight Progress Bar */}
                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            quote.isFreeFreight ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        />
                        {quote.isFreeFreight
                          ? `Frete Grátis liberado para ${quote.regionName}!`
                          : `Faltam ${formatCurrency(quote.remainingForFreeFreight)} para Frete Grátis nesta região`}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        Faixa: {formatCurrency(quote.freeFreightThreshold)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          quote.isFreeFreight ? 'bg-emerald-600' : 'bg-[#0077C8]'
                        }`}
                        style={{ width: `${freeProgress}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleContactRegionalRep}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>Consultar Representante da Região</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
