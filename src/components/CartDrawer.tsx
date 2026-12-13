import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  LogIn,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  calculateMgFreight,
  formatCep,
  formatCurrency,
  MG_REGIONS,
} from '../data/minasGerais';
import { useStore } from '../context/StoreContext';
import type { PaymentMethod, WholesaleOrder } from '../types';
import { ResilientImage } from './ResilientImage';

const MIN_WHOLESALE_ORDER = 500;

export function CartDrawer() {
  const {
    user,
    userProfile,
    cart,
    cartTotals,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartBoxes,
    removeFromCart,
    createWholesaleOrder,
    signIn,
    setView,
    setDashboardTab,
  } = useStore();

  const [resellerName, setResellerName] = useState('');
  const [resellerCnpj, setResellerCnpj] = useState('');
  const [cep, setCep] = useState('38010-120');
  const [city, setCity] = useState('Uberaba');
  const [region, setRegion] = useState(MG_REGIONS[0].name);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX (-5%)');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<WholesaleOrder | null>(null);

  useEffect(() => {
    if (userProfile) {
      setResellerName((prev) => prev || userProfile.companyName);
      setResellerCnpj((prev) => prev || userProfile.cnpj);
      setCep((prev) => (prev === '38010-120' && userProfile.cep ? userProfile.cep : prev));
      setCity((prev) => (prev === 'Uberaba' && userProfile.city ? userProfile.city : prev));
      setRegion((prev) => userProfile.region || prev);
    } else if (user?.displayName) {
      setResellerName((prev) => prev || user.displayName || '');
    }
  }, [userProfile, user]);

  const freight = useMemo(
    () =>
      calculateMgFreight({
        cep,
        regionName: region,
        weightKg: cartTotals.totalWeightKg,
        subtotal: cartTotals.subtotal,
      }),
    [cep, region, cartTotals.totalWeightKg, cartTotals.subtotal]
  );

  const discount =
    paymentMethod === 'PIX (-5%)' ? Number((cartTotals.subtotal * 0.05).toFixed(2)) : 0;
  const finalTotal = Number(
    Math.max(0, cartTotals.subtotal - discount + (freight.valid ? freight.freightCost : 0)).toFixed(2)
  );
  const meetsMinimum = cartTotals.subtotal >= MIN_WHOLESALE_ORDER;

  if (!cartDrawerOpen) return null;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      await signIn();
      return;
    }
    if (!meetsMinimum) {
      setErrorMsg(`O pedido mínimo em atacado é de ${formatCurrency(MIN_WHOLESALE_ORDER)}.`);
      return;
    }
    if (!freight.valid) {
      setErrorMsg(freight.errorMessage || 'CEP inválido para entrega em Minas Gerais.');
      return;
    }
    if (resellerName.trim().length < 2 || resellerCnpj.trim().length < 11) {
      setErrorMsg('Preencha a Razão Social e o CNPJ/CPF do revendedor para faturamento.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createWholesaleOrder({
        resellerName,
        resellerCnpj,
        cep,
        city,
        region: freight.regionName,
        paymentMethod,
      });
      setConfirmedOrder(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de Pedidos em Atacado"
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col border-l border-slate-200 shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#0077C8]" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Pedido em Atacado — HD Distribuidora
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {cartTotals.totalBoxes} caixas · {cartTotals.totalUnits} unidades ·{' '}
                {cartTotals.totalWeightKg} kg
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar carrinho"
            onClick={() => {
              setConfirmedOrder(null);
              setCartDrawerOpen(false);
            }}
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmedOrder ? (
            <div className="py-8 space-y-5 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Pedido {confirmedOrder.orderNumber} Registrado!
                </h3>
                <p className="text-sm text-slate-600">
                  Enviado para aprovação comercial e fila de faturamento do CD Uberaba.
                </p>
              </div>
              <div className="text-left bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Revendedor</span>
                  <span className="font-semibold text-slate-900">{confirmedOrder.resellerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Destino MG</span>
                  <span className="font-medium text-slate-900">
                    {confirmedOrder.city} · CEP {confirmedOrder.cep}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Representante</span>
                  <span className="font-medium text-slate-900">{confirmedOrder.sellerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Transporte</span>
                  <span className="font-medium text-slate-900">
                    {confirmedOrder.shippingCarrier} ({confirmedOrder.estimatedDays}d)
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                  <span className="font-semibold text-slate-900">Total do Pedido</span>
                  <span className="font-mono tabular-nums font-bold text-[#0077C8]">
                    {formatCurrency(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setCartDrawerOpen(false);
                    setDashboardTab('pedidos');
                    setView('dashboard');
                  }}
                  className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg cursor-pointer"
                >
                  Acompanhar no Painel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setCartDrawerOpen(false);
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Continuar comprando
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Seu pedido atacado está vazio
              </h3>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                Escolha as caixas fechadas no catálogo para calcular o frete automático para sua
                cidade em Minas Gerais.
              </p>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-[#0077C8] border border-[#0077C8] rounded-lg hover:bg-[#F0F7FC] cursor-pointer"
              >
                Voltar ao Catálogo
              </button>
            </div>
          ) : (
            <>
              {/* Itemized List */}
              <div className="space-y-3">
                {cart.map(({ product, boxes }) => {
                  const boxPrice = product.unitsPerBox * product.unitWholesalePrice;
                  return (
                    <div
                      key={product.id}
                      className="flex gap-3.5 p-3 border border-slate-200 rounded-xl bg-white"
                    >
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                        fallbackLabel={product.sku}
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                            {product.name}
                          </p>
                          <button
                            type="button"
                            aria-label={`Remover ${product.name}`}
                            onClick={() => removeFromCart(product.id)}
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {product.sku} · {product.unitsPerBox} un/cx · {formatCurrency(boxPrice)}/cx
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center border border-slate-200 rounded-md">
                            <button
                              type="button"
                              onClick={() => updateCartBoxes(product.id, boxes - 1)}
                              className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-mono tabular-nums text-xs font-semibold">
                              {boxes}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartBoxes(product.id, boxes + 1)}
                              className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                            {formatCurrency(boxPrice * boxes)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {!meetsMinimum && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Pedido mínimo atacado: <strong>{formatCurrency(MIN_WHOLESALE_ORDER)}</strong>.
                    Faltam{' '}
                    <strong className="font-mono tabular-nums">
                      {formatCurrency(MIN_WHOLESALE_ORDER - cartTotals.subtotal)}
                    </strong>{' '}
                    para liberar o envio.
                  </span>
                </div>
              )}

              {/* Checkout & Freight Form */}
              <form id="wholesale-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#0077C8]" />
                    Dados de Faturamento e Entrega em MG
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Razão Social / Loja
                      </label>
                      <input
                        type="text"
                        required
                        value={resellerName}
                        onChange={(e) => setResellerName(e.target.value)}
                        placeholder="Perfumaria Minas Ltda"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:border-[#0077C8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        CNPJ / CPF
                      </label>
                      <input
                        type="text"
                        required
                        value={resellerCnpj}
                        onChange={(e) => setResellerCnpj(e.target.value)}
                        placeholder="00.000.000/0001-00"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm focus:border-[#0077C8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        CEP em Minas Gerais
                      </label>
                      <input
                        type="text"
                        required
                        value={cep}
                        onChange={(e) => setCep(formatCep(e.target.value))}
                        placeholder="38010-120"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm focus:border-[#0077C8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Cidade (MG)
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Uberaba"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:border-[#0077C8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Condição Comercial
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['PIX (-5%)', 'Boleto 28/56 dias', 'Cartão Corporativo 3x'] as PaymentMethod[]).map(
                        (method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              paymentMethod === method
                                ? 'bg-[#F0F7FC] border-[#0077C8] text-[#0077C8]'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {method}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Freight summary inline */}
                  {freight.valid ? (
                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Região identificada</span>
                        <span className="font-semibold text-slate-900">{freight.regionName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Transporte</span>
                        <span className="text-slate-800">
                          {freight.carrier} · {freight.estimatedDays}d úteis
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-red-700">{freight.errorMessage}</p>
                  )}
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {!confirmedOrder && cart.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal produtos ({cartTotals.totalBoxes} cx)</span>
                <span className="font-mono tabular-nums">{formatCurrency(cartTotals.subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Desconto PIX (5%)</span>
                  <span className="font-mono tabular-nums">- {formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Frete automático MG</span>
                <span className="font-mono tabular-nums">
                  {freight.valid
                    ? freight.isFreeFreight
                      ? 'Grátis'
                      : formatCurrency(freight.freightCost)
                    : 'CEP inválido'}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Geral</span>
                <span className="font-mono tabular-nums text-[#0077C8]">
                  {formatCurrency(finalTotal)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              form="wholesale-checkout-form"
              disabled={submitting || (!meetsMinimum && Boolean(user))}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              {!user ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Entrar como Revendedor e Enviar Pedido</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>{submitting ? 'Registrando Pedido...' : 'Confirmar Pedido em Atacado'}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
