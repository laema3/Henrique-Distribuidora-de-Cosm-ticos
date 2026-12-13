import { useEffect, useState } from 'react';
import { Building2, MapPin, Save, UserCheck } from 'lucide-react';
import { detectMgRegionByCep, formatCep, MG_REGIONS } from '../../data/minasGerais';
import { useStore } from '../../context/StoreContext';

export function AccountView() {
  const { user, userProfile, sellers, saveUserProfile } = useStore();
  const [displayName, setDisplayName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [phone, setPhone] = useState('');
  const [cep, setCep] = useState('38010-120');
  const [city, setCity] = useState('Uberaba');
  const [region, setRegion] = useState(MG_REGIONS[0].name);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName);
      setCompanyName(userProfile.companyName);
      setCnpj(userProfile.cnpj);
      setPhone(userProfile.phone);
      setCep(userProfile.cep);
      setCity(userProfile.city);
      setRegion(userProfile.region);
    } else if (user) {
      setDisplayName(user.displayName || '');
    }
  }, [userProfile, user]);

  const assignedSeller =
    sellers.find((s) => s.status === 'ativo' && s.region === region) ||
    sellers.find((s) => s.status === 'ativo');

  const handleCepChange = (val: string) => {
    const formatted = formatCep(val);
    setCep(formatted);
    const detected = detectMgRegionByCep(formatted);
    if (detected) {
      setRegion(detected.name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveUserProfile({
        displayName,
        companyName,
        cnpj,
        phone,
        cep,
        city,
        region,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
          <Building2 className="w-5 h-5 text-[#0077C8]" />
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Dados Cadastrais do Revendedor (CNPJ)
            </h2>
            <p className="text-xs text-slate-500">
              Utilizados para agilizar seus pedidos atacado e o cálculo automático de frete em MG.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Responsável Compras
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Razão Social / Nome da Loja
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ex: Perfumaria Triângulo Ltda"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">CNPJ</label>
            <input
              type="text"
              required
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              placeholder="00.000.000/0001-00"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp / Telefone
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(34) 99999-0000"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">CEP (MG)</label>
            <input
              type="text"
              required
              value={cep}
              onChange={(e) => handleCepChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mesorregião MG
            </label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {MG_REGIONS.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg cursor-pointer min-h-[42px]"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : 'Salvar Cadastro'}</span>
          </button>
        </div>
      </form>

      {/* Regional Representative Card */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-[#0077C8]" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Representante da sua Região
            </h3>
          </div>

          {assignedSeller ? (
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900 text-base">{assignedSeller.name}</p>
                <p className="text-xs text-slate-500">
                  {assignedSeller.corporateDesk} · Código{' '}
                  <span className="font-mono">{assignedSeller.repCode}</span>
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs space-y-1">
                <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0077C8]" />
                  {assignedSeller.region}
                </p>
                <p className="text-slate-600">Polos: {assignedSeller.cities}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              Seu atendimento está vinculado diretamente à Central Comercial da HD Distribuidora em
              Uberaba — MG.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
