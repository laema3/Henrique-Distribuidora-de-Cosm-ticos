import { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Target,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatCurrency, MG_REGIONS } from '../../data/minasGerais';
import { useStore } from '../../context/StoreContext';
import type { Seller, SellerStatus } from '../../types';

interface SellerFormState {
  repCode: string;
  name: string;
  region: string;
  cities: string;
  corporateDesk: string;
  monthlyGoal: number;
  currentSales: number;
  commissionRate: number;
  activeClients: number;
  status: SellerStatus;
  email: string;
  phone: string;
}

const EMPTY_FORM: SellerFormState = {
  repCode: 'REP-MG07',
  name: '',
  region: MG_REGIONS[0].name,
  cities: 'Uberaba, Uberlândia, Araxá',
  corporateDesk: 'Mesa Comercial Regional MG',
  monthlyGoal: 120000,
  currentSales: 0,
  commissionRate: 5.0,
  activeClients: 20,
  status: 'ativo',
  email: '',
  phone: '',
};

export function SellersView() {
  const { sellers, sellersLoading, isAdmin, saveSeller, deleteSeller } = useStore();
  const [regionFilter, setRegionFilter] = useState('Todas');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<SellerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sellers.filter((s) => {
      const rMatch = regionFilter === 'Todas' || s.region === regionFilter;
      const tMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.repCode.toLowerCase().includes(q) ||
        s.cities.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q);
      return rMatch && tMatch;
    });
  }, [sellers, regionFilter, search]);

  const totals = useMemo(() => {
    const active = sellers.filter((s) => s.status === 'ativo').length;
    const totalGoal = sellers.reduce((acc, s) => acc + s.monthlyGoal, 0);
    const totalSales = sellers.reduce((acc, s) => acc + s.currentSales, 0);
    const coveredRegions = new Set(sellers.filter((s) => s.status === 'ativo').map((s) => s.region)).size;
    return { active, totalGoal, totalSales, coveredRegions };
  }, [sellers]);

  const openCreateModal = () => {
    setEditingId(undefined);
    const nextIdx = String(sellers.length + 1).padStart(2, '0');
    setForm({ ...EMPTY_FORM, repCode: `REP-MG${nextIdx}` });
    setModalOpen(true);
  };

  const openEditModal = (seller: Seller) => {
    setEditingId(seller.id);
    setForm({
      repCode: seller.repCode,
      name: seller.name,
      region: seller.region,
      cities: seller.cities,
      corporateDesk: seller.corporateDesk,
      monthlyGoal: seller.monthlyGoal,
      currentSales: seller.currentSales,
      commissionRate: seller.commissionRate,
      activeClients: seller.activeClients,
      status: seller.status,
      email: seller.privateContact?.email || '',
      phone: seller.privateContact?.phone || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSeller(
        {
          repCode: form.repCode,
          name: form.name,
          region: form.region,
          cities: form.cities,
          corporateDesk: form.corporateDesk,
          monthlyGoal: form.monthlyGoal,
          currentSales: form.currentSales,
          commissionRate: form.commissionRate,
          activeClients: form.activeClients,
          status: form.status,
        },
        {
          email: form.email || 'comercial@hddistribuidora.com.br',
          phone: form.phone || '(34) 3314-8900',
        },
        editingId
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Territorial KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between">
            Representantes Ativos
            <Users className="w-4 h-4 text-[#0077C8]" />
          </span>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
            {totals.active}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between">
            Mesorregiões Cobertas
            <MapPin className="w-4 h-4 text-[#0077C8]" />
          </span>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
            {totals.coveredRegions} / 12
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between">
            Meta Comercial Mensal
            <Target className="w-4 h-4 text-[#0077C8]" />
          </span>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
            {formatCurrency(totals.totalGoal)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between">
            Realizado Equipe MG
            <Building2 className="w-4 h-4 text-[#0077C8]" />
          </span>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#0077C8]">
            {formatCurrency(totals.totalSales)}
          </p>
        </div>
      </div>

      {/* Filters + Add Seller Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar vendedor, código ou cidade polo..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:border-[#0077C8] focus:outline-none min-h-[40px]"
            />
          </div>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Filtrar vendedores por região de Minas Gerais"
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:border-[#0077C8] focus:outline-none min-h-[40px]"
          >
            <option value="Todas">Todas as regiões de MG</option>
            {MG_REGIONS.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <UserPlus className="w-4 h-4" />
            <span>Cadastrar Vendedor</span>
          </button>
        )}
      </div>

      {/* Sellers Territory Directory */}
      {sellersLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-display font-semibold text-slate-900">
            Nenhum representante cadastrado nesta seleção
          </p>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Cadastre um vendedor e vincule-o a uma das 12 mesorregiões de Minas Gerais.'
              : 'Consulte outra região ou fale com nossa central comercial em Uberaba.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Vendedor Regional</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((seller) => {
            const attainment =
              seller.monthlyGoal > 0
                ? Math.min(100, Math.round((seller.currentSales / seller.monthlyGoal) * 100))
                : 0;

            return (
              <article
                key={seller.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums font-semibold text-[#0077C8]">
                          {seller.repCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            seller.status === 'ativo'
                              ? 'text-emerald-700 font-medium'
                              : seller.status === 'ferias'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500 font-medium'
                          }
                        >
                          {seller.status === 'ativo'
                            ? 'Ativo'
                            : seller.status === 'ferias'
                            ? 'Em férias'
                            : 'Inativo'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                        {seller.name}
                      </h3>
                      <p className="text-xs text-slate-500">{seller.corporateDesk}</p>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Editar ${seller.name}`}
                          onClick={() => openEditModal(seller)}
                          className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-[#0077C8] hover:text-[#0077C8] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir ${seller.name}`}
                          onClick={() => deleteSeller(seller.id)}
                          className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-red-300 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Region & Cities */}
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200/80 space-y-1 text-xs">
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0077C8] shrink-0" />
                      <span>{seller.region}</span>
                    </p>
                    <p className="text-slate-600">Cidades atendidas: {seller.cities}</p>
                  </div>

                  {/* Private Contact (Admin Only) */}
                  {isAdmin && seller.privateContact && (
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {seller.privateContact.email}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {seller.privateContact.phone}
                      </span>
                    </div>
                  )}
                </div>

                {/* Goal Attainment Progress */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">
                      Realizado:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatCurrency(seller.currentSales)}
                      </strong>
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      Meta: {formatCurrency(seller.monthlyGoal)} ({attainment}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0077C8] rounded-full"
                      style={{ width: `${attainment}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>Carteira: {seller.activeClients} revendedores</span>
                    <span>Comissão: {seller.commissionRate}%</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Seller Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-xl w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                {editingId ? 'Editar Representante Regional' : 'Cadastrar Vendedor e Região MG'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Código REP
                  </label>
                  <input
                    type="text"
                    required
                    value={form.repCode}
                    onChange={(e) => setForm({ ...form, repCode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nome do Vendedor
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex: Fernanda Souza Lima"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mesorregião de Atuação (MG)
                  </label>
                  <select
                    value={form.region}
                    onChange={(e) => {
                      const reg = MG_REGIONS.find((r) => r.name === e.target.value);
                      setForm({
                        ...form,
                        region: e.target.value,
                        cities: reg ? reg.hubCities.join(', ') : form.cities,
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {MG_REGIONS.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as SellerStatus })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="ferias">Em férias</option>
                    <option value="inativo">Inativo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cidades Polo Atendidas
                </label>
                <input
                  type="text"
                  required
                  value={form.cities}
                  onChange={(e) => setForm({ ...form, cities: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unidade / Mesa Comercial
                </label>
                <input
                  type="text"
                  required
                  value={form.corporateDesk}
                  onChange={(e) => setForm({ ...form, corporateDesk: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    E-mail Corporativo (Restrito Admin)
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="vendedor@hddistribuidora.com.br"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Comercial (Restrito Admin)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="(34) 99999-0000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Meta Mensal (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={form.monthlyGoal}
                    onChange={(e) => setForm({ ...form, monthlyGoal: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vendas (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={form.currentSales}
                    onChange={(e) => setForm({ ...form, currentSales: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Comissão (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={form.commissionRate}
                    onChange={(e) => setForm({ ...form, commissionRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clientes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.activeClients}
                    onChange={(e) => setForm({ ...form, activeClients: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar Vendedor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
