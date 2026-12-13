import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Search,
  ShoppingBag,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { formatCurrency } from '../../data/minasGerais';
import { useStore } from '../../context/StoreContext';
import type { OrderStatus, WholesaleOrder } from '../../types';

const STATUS_LABELS: Record<OrderStatus, { label: string; tone: string }> = {
  aguardando_aprovacao: { label: 'Aguardando Aprovação', tone: 'text-amber-700' },
  faturado: { label: 'Faturado (NF-e)', tone: 'text-[#0077C8]' },
  em_transporte: { label: 'Em Transporte MG', tone: 'text-sky-700' },
  entregue: { label: 'Entregue', tone: 'text-emerald-700' },
  cancelado: { label: 'Cancelado', tone: 'text-red-700' },
};

export function OrdersView() {
  const { orders, isAdmin, updateOrderStatus, setView } = useStore();
  const [statusFilter, setStatusFilter] = useState<'todos' | OrderStatus>('todos');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<WholesaleOrder | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const sMatch = statusFilter === 'todos' || o.status === statusFilter;
      const tMatch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.resellerName.toLowerCase().includes(q) ||
        o.resellerCnpj.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.sellerName.toLowerCase().includes(q);
      return sMatch && tMatch;
    });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(orderId, { status: nextStatus });
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['todos', 'Todos'],
              ['aguardando_aprovacao', 'Aguardando'],
              ['faturado', 'Faturados'],
              ['em_transporte', 'Em Transporte'],
              ['entregue', 'Entregues'],
              ['cancelado', 'Cancelados'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[36px] ${
                statusFilter === val
                  ? 'bg-[#0077C8] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar pedido, CNPJ ou cidade..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs sm:text-sm focus:border-[#0077C8] focus:outline-none min-h-[38px]"
            />
          </div>
          <button
            type="button"
            onClick={() => setView('storefront')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Ver Vitrine</span>
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-display font-semibold text-slate-900">Nenhum pedido encontrado</p>
            <p className="text-sm text-slate-500">
              Ajuste os filtros ou monte um novo pedido atacado diretamente no catálogo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">Pedido</th>
                  <th className="py-3 px-4 font-semibold">Revendedor / CNPJ</th>
                  <th className="py-3 px-4 font-semibold">Destino MG</th>
                  <th className="py-3 px-4 font-semibold">Representante</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ord) => {
                  const st = STATUS_LABELS[ord.status];
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono tabular-nums font-semibold text-slate-900">
                          {ord.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {ord.totalBoxes} cx · {ord.paymentMethod}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900 truncate max-w-[210px]">
                          {ord.resellerName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {ord.resellerCnpj}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <p className="font-medium text-slate-900">{ord.city}</p>
                        <p className="text-slate-500 font-mono tabular-nums">CEP {ord.cep}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {ord.sellerName}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <p className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatCurrency(ord.totalAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                          Frete: {ord.freightCost === 0 ? 'Grátis' : formatCurrency(ord.freightCost)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${st.tone}`}>{st.label}</span>
                        <p className="text-[11px] text-slate-500">
                          {ord.erpSynced ? `ERP: ${ord.erpOrderRef || 'OK'}` : 'Pendente ERP'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-[#0077C8] hover:text-[#0077C8] rounded-md cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detalhes</span>
                          </button>

                          {isAdmin && ord.status === 'aguardando_aprovacao' && (
                            <button
                              type="button"
                              disabled={updatingId === ord.id}
                              onClick={() => handleStatusChange(ord.id, 'faturado')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-md cursor-pointer"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Faturar</span>
                            </button>
                          )}

                          {isAdmin && ord.status === 'faturado' && (
                            <button
                              type="button"
                              disabled={updatingId === ord.id}
                              onClick={() => handleStatusChange(ord.id, 'em_transporte')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0086B3] hover:bg-[#006B8F] rounded-md cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Despachar</span>
                            </button>
                          )}

                          {isAdmin && ord.status === 'em_transporte' && (
                            <button
                              type="button"
                              disabled={updatingId === ord.id}
                              onClick={() => handleStatusChange(ord.id, 'entregue')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Entregue</span>
                            </button>
                          )}

                          {!isAdmin && ord.status === 'aguardando_aprovacao' && (
                            <button
                              type="button"
                              disabled={updatingId === ord.id}
                              onClick={() => handleStatusChange(ord.id, 'cancelado')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Cancelar</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Pedido {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedOrder.resellerName} · CNPJ {selectedOrder.resellerCnpj}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Entrega Minas Gerais</span>
                  <span className="font-semibold text-slate-900">
                    {selectedOrder.city} — {selectedOrder.region} (CEP {selectedOrder.cep})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Transporte & Prazo</span>
                  <span className="font-semibold text-slate-900 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0077C8]" />
                    {selectedOrder.shippingCarrier} · {selectedOrder.estimatedDays}d úteis
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Vendedor Responsável</span>
                  <span className="font-semibold text-slate-900">{selectedOrder.sellerName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Sincronização ERP</span>
                  <span className="font-semibold text-slate-900">
                    {selectedOrder.erpSynced
                      ? `Integrado (${selectedOrder.erpOrderRef})`
                      : 'Aguardando fila ERP'}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">SKU / Produto</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Caixas</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Preço Cx</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedOrder.items.map((item, idx) => (
                      <tr key={`${item.sku}_${idx}`}>
                        <td className="py-2.5 px-3">
                          <p className="font-medium text-slate-900">{item.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {item.sku} · {item.unitsPerBox} un/cx
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {item.boxes}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatCurrency(item.boxPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                          {formatCurrency(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-xs border-t border-slate-200 pt-3">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Mercadorias</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(selectedOrder.subtotal)}
                  </span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Desconto Comercial ({selectedOrder.paymentMethod})</span>
                    <span className="font-mono tabular-nums">
                      - {formatCurrency(selectedOrder.discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Frete MG</span>
                  <span className="font-mono tabular-nums">
                    {selectedOrder.freightCost === 0
                      ? 'Grátis'
                      : formatCurrency(selectedOrder.freightCost)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total do Pedido</span>
                  <span className="font-mono tabular-nums text-[#0077C8]">
                    {formatCurrency(selectedOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
