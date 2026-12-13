import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Boxes,
  Database,
  DollarSign,
  Download,
  Filter,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { formatCurrency, MG_REGIONS } from '../../data/minasGerais';
import { useStore } from '../../context/StoreContext';

export function RealtimeReportsView() {
  const {
    orders,
    ordersLoading,
    sellers,
    isAdmin,
    demoSeeded,
    seeding,
    seedInitialDemoData,
    setView,
    setDashboardTab,
  } = useStore();
  const [regionFilter, setRegionFilter] = useState('Todas');

  const validOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'cancelado') return false;
      if (regionFilter !== 'Todas' && o.region !== regionFilter) return false;
      return true;
    });
  }, [orders, regionFilter]);

  const metrics = useMemo(() => {
    const revenue = validOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const totalBoxes = validOrders.reduce((acc, o) => acc + o.totalBoxes, 0);
    const count = validOrders.length;
    const avgTicket = count > 0 ? revenue / count : 0;
    const erpSyncedCount = validOrders.filter((o) => o.erpSynced).length;
    const erpSyncRate = count > 0 ? Math.round((erpSyncedCount / count) * 100) : 0;
    return { revenue, totalBoxes, count, avgTicket, erpSyncedCount, erpSyncRate };
  }, [validOrders]);

  const salesByRegion = useMemo(() => {
    const map = new Map<string, { regiao: string; total: number; pedidos: number }>();
    for (const o of validOrders) {
      const short =
        MG_REGIONS.find((r) => r.name === o.region)?.shortName || o.region.slice(0, 18);
      const current = map.get(short) || { regiao: short, total: 0, pedidos: 0 };
      current.total = Number((current.total + o.totalAmount).toFixed(2));
      current.pedidos += 1;
      map.set(short, current);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [validOrders]);

  const salesByCategory = useMemo(() => {
    const map = new Map<string, { categoria: string; valor: number; caixas: number }>();
    for (const o of validOrders) {
      for (const item of o.items || []) {
        const cur = map.get(item.category) || {
          categoria: item.category,
          valor: 0,
          caixas: 0,
        };
        cur.valor = Number((cur.valor + item.lineTotal).toFixed(2));
        cur.caixas += item.boxes;
        map.set(item.category, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.valor - a.valor);
  }, [validOrders]);

  const handleExportCsv = () => {
    const header = [
      'Pedido',
      'Revendedor',
      'CNPJ',
      'Regiao MG',
      'Cidade',
      'Vendedor',
      'Caixas',
      'Total (R$)',
      'Status',
      'ERP Sincronizado',
    ].join(';');

    const rows = validOrders.map((o) =>
      [
        o.orderNumber,
        `"${o.resellerName.replace(/"/g, '""')}"`,
        o.resellerCnpj,
        `"${o.region}"`,
        `"${o.city}"`,
        `"${o.sellerName}"`,
        o.totalBoxes,
        o.totalAmount.toFixed(2).replace('.', ','),
        o.status,
        o.erpSynced ? 'Sim' : 'Pendente',
      ].join(';')
    );

    const csv = '\uFEFF' + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-vendas-hd-distribuidora.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (ordersLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar: Region Filter + Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="report-region-filter" className="text-xs font-medium text-slate-600">
            Região MG:
          </label>
          <select
            id="report-region-filter"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:border-[#0077C8] focus:outline-none min-h-[40px]"
          >
            <option value="Todas">Todo o Estado de Minas Gerais</option>
            {MG_REGIONS.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={validOrders.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-[#0077C8] hover:text-[#0077C8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <BarChart3 className="w-10 h-10 text-[#0077C8] mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Ainda não há vendas registradas neste painel
            </h2>
            <p className="text-sm text-slate-600">
              {isAdmin
                ? 'Carregue a base inicial de Minas Gerais (produtos, vendedores regionais e pedidos de exemplo) ou realize um novo pedido pelo catálogo.'
                : 'Monte seu primeiro pedido atacado no catálogo online para acompanhar faturamento, entregas e relatórios aqui em tempo real.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isAdmin && !demoSeeded && (
              <button
                type="button"
                disabled={seeding}
                onClick={seedInitialDemoData}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{seeding ? 'Carregando base MG...' : 'Carregar Base Inicial MG'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('storefront')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:border-[#0077C8] rounded-lg cursor-pointer"
            >
              <Store className="w-4 h-4 text-[#0077C8]" />
              <span>Ir para o Catálogo Atacado</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* 4 KPI Summary Cards (Flat Single Elevation) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Faturamento Atacado</span>
                <DollarSign className="w-4 h-4 text-[#0077C8]" />
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {formatCurrency(metrics.revenue)}
              </p>
              <p className="text-xs text-slate-500">
                Atualização sincronizada em tempo real
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Pedidos Ativos</span>
                <ShoppingCart className="w-4 h-4 text-[#0077C8]" />
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {metrics.count}
              </p>
              <p className="text-xs text-slate-500">
                Ticket médio: <span className="font-mono tabular-nums">{formatCurrency(metrics.avgTicket)}</span>
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Volume Expedido</span>
                <Boxes className="w-4 h-4 text-[#0077C8]" />
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {metrics.totalBoxes} caixas
              </p>
              <p className="text-xs text-slate-500">
                {sellers.filter((s) => s.status === 'ativo').length} representantes ativos em MG
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Integração ERP Local</span>
                <Database className="w-4 h-4 text-[#0077C8]" />
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {metrics.erpSyncRate}%
              </p>
              <p className="text-xs text-slate-500">
                {metrics.erpSyncedCount} de {metrics.count} pedidos transmitidos ao ERP
              </p>
            </div>
          </div>

          {/* Real-Time Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Faturamento por Mesorregião de Minas Gerais
                  </h2>
                  <p className="text-xs text-slate-500">
                    Consolidado ao vivo conforme novos pedidos atacado entram no sistema
                  </p>
                </div>
                <TrendingUp className="w-4 h-4 text-[#0077C8] shrink-0" />
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesByRegion} margin={{ top: 8, right: 12, left: 4, bottom: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="regiao"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `R$${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val)), 'Faturamento']}
                      contentStyle={{
                        borderRadius: '8px',
                        borderColor: '#CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="total" fill="#0077C8" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Vendas por Categoria de Cosméticos
                </h2>
                <p className="text-xs text-slate-500">
                  Receita e giro de caixas por linha do catálogo
                </p>
              </div>

              <div className="space-y-4 pt-2">
                {salesByCategory.map((cat) => {
                  const maxVal = salesByCategory[0]?.valor || 1;
                  const pct = Math.max(6, Math.round((cat.valor / maxVal) * 100));
                  return (
                    <div key={cat.categoria} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{cat.categoria}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {formatCurrency(cat.valor)} · {cat.caixas} cx
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0086B3] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Live Orders Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Últimos Pedidos em Tempo Real
              </h2>
              <button
                type="button"
                onClick={() => setDashboardTab('pedidos')}
                className="text-xs font-semibold text-[#0077C8] hover:underline cursor-pointer"
              >
                Ver todos os pedidos
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-semibold">Pedido</th>
                    <th className="py-3 px-4 font-semibold">Revendedor</th>
                    <th className="py-3 px-4 font-semibold">Cidade / Região</th>
                    <th className="py-3 px-4 font-semibold">Vendedor</th>
                    <th className="py-3 px-4 font-semibold text-right">Caixas</th>
                    <th className="py-3 px-4 font-semibold text-right">Total</th>
                    <th className="py-3 px-4 font-semibold">ERP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {validOrders.slice(0, 6).map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-800 max-w-[200px] truncate">
                        {ord.resellerName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {ord.city} · {MG_REGIONS.find((r) => r.name === ord.region)?.shortName || ord.region}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {ord.sellerName}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-800">
                        {ord.totalBoxes}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(ord.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={ord.erpSynced ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                          {ord.erpSynced ? ord.erpOrderRef || 'Sincronizado' : 'Aguardando ERP'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
