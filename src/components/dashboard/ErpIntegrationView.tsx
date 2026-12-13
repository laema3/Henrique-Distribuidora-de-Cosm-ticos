import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Database,
  FileCode2,
  Lock,
  RefreshCw,
  Save,
  Server,
  ShieldAlert,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { ErpAuthMode, ErpConfig, ErpProvider, ErpSyncInterval, ErpSyncLog } from '../../types';

const ERP_PROVIDERS: ErpProvider[] = [
  'TOTVS WinThor',
  'Sankhya',
  'Bling',
  'Tiny ERP',
  'Omie',
  'API REST Local',
];

function formatDate(val: unknown): string {
  if (!val) return 'Agora';
  const d =
    val instanceof Date
      ? val
      : typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function'
      ? (val as { toDate: () => Date }).toDate()
      : null;
  if (!d) return 'Sincronizado';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function ErpIntegrationView() {
  const { isAdmin, erpConfig, erpLogs, orders, saveErpConfig, runErpSync } = useStore();
  const [form, setForm] = useState<Omit<ErpConfig, 'updatedAt' | 'lastSyncAt'>>({
    provider: 'TOTVS WinThor',
    endpointUrl: 'https://erp-uberaba.hddistribuidora.local/api/v2',
    localPort: '8443',
    authMode: 'bearer',
    integrationKeyRef: 'ERP-HD-UBERABA-PROD-01',
    syncInterval: 'realtime',
    syncStock: true,
    syncOrders: true,
    syncPricing: true,
    syncNfe: true,
    syncClients: true,
    active: true,
  });
  const [saving, setSaving] = useState(false);
  const [syncingModule, setSyncingModule] = useState<ErpSyncLog['module'] | null>(null);

  useEffect(() => {
    if (erpConfig) {
      setForm({
        provider: erpConfig.provider,
        endpointUrl: erpConfig.endpointUrl,
        localPort: erpConfig.localPort,
        authMode: erpConfig.authMode,
        integrationKeyRef: erpConfig.integrationKeyRef,
        syncInterval: erpConfig.syncInterval,
        syncStock: erpConfig.syncStock,
        syncOrders: erpConfig.syncOrders,
        syncPricing: erpConfig.syncPricing,
        syncNfe: erpConfig.syncNfe,
        syncClients: erpConfig.syncClients,
        active: erpConfig.active,
      });
    }
  }, [erpConfig]);

  const pendingOrdersCount = orders.filter((o) => !o.erpSynced && o.status !== 'cancelado').length;

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl space-y-4">
        <div className="flex items-center gap-3 text-slate-900">
          <Lock className="w-6 h-6 text-[#0077C8]" />
          <h2 className="font-display text-lg font-bold">
            Integração ERP Local — Acesso Administrativo
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Os parâmetros de conexão com o ERP local do Centro de Distribuição em Uberaba (NF-e,
          estoque e fila de faturamento) são restritos à equipe administrativa da HD Distribuidora.
          Seus pedidos atacado são enfileirados automaticamente para faturamento assim que aprovados.
        </p>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveErpConfig(form);
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerSync = async (
    module: ErpSyncLog['module'],
    direction: ErpSyncLog['direction']
  ) => {
    setSyncingModule(module);
    try {
      await runErpSync(module, direction);
    } finally {
      setSyncingModule(null);
    }
  };

  const samplePayload = JSON.stringify(
    {
      origem: 'HD_DISTRIBUIDORA_UBERABA_MG',
      erp_destino: form.provider,
      modo_sincronizacao: form.syncInterval,
      modulos: {
        pedidos_atacado: form.syncOrders,
        estoque_caixas: form.syncStock,
        emissao_nfe: form.syncNfe,
        tabela_precos: form.syncPricing,
      },
      pedidos_pendentes: pendingOrdersCount,
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      {/* Quick Sync Action Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-lg bg-[#F0F7FC] text-[#0077C8] flex items-center justify-center shrink-0">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900">{form.provider}</span>
              <span aria-hidden="true">·</span>
              <span className={form.active ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {form.active ? 'Ponte ERP Ativa' : 'Ponte ERP Pausada'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-500">
                {pendingOrdersCount} pedido(s) aguardando envio
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              {form.endpointUrl}:{form.localPort}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(syncingModule)}
            onClick={() => handleTriggerSync('pedidos', 'envio')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-[#0077C8] hover:text-[#0077C8] rounded-lg cursor-pointer min-h-[38px]"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>
              {syncingModule === 'pedidos' ? 'Enviando...' : `Enviar Pedidos (${pendingOrdersCount})`}
            </span>
          </button>

          <button
            type="button"
            disabled={Boolean(syncingModule)}
            onClick={() => handleTriggerSync('estoque', 'retorno')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-[#0077C8] hover:text-[#0077C8] rounded-lg cursor-pointer min-h-[38px]"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{syncingModule === 'estoque' ? 'Reconciliando...' : 'Atualizar Estoque'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(syncingModule)}
            onClick={() => handleTriggerSync('completo', 'bidirecional')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg cursor-pointer min-h-[38px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingModule === 'completo' ? 'animate-spin' : ''}`} />
            <span>{syncingModule === 'completo' ? 'Sincronizando...' : 'Sincronização Completa'}</span>
          </button>
        </div>
      </div>

      {/* Config Form + JSON Contract Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              Parâmetros do Conector ERP Local
            </h2>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-[#0077C8]"
              />
              <span>Integração habilitada</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sistema ERP Local
              </label>
              <select
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value as ErpProvider })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {ERP_PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Frequência de Sincronização
              </label>
              <select
                value={form.syncInterval}
                onChange={(e) =>
                  setForm({ ...form, syncInterval: e.target.value as ErpSyncInterval })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="realtime">Tempo Real (Webhook)</option>
                <option value="15min">A cada 15 minutos</option>
                <option value="60min">A cada 1 hora</option>
                <option value="manual">Disparo Manual</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                URL do Servidor / Bridge Local (Uberaba)
              </label>
              <input
                type="text"
                required
                value={form.endpointUrl}
                onChange={(e) => setForm({ ...form, endpointUrl: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Porta</label>
              <input
                type="text"
                required
                value={form.localPort}
                onChange={(e) => setForm({ ...form, localPort: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Modo de Autenticação
              </label>
              <select
                value={form.authMode}
                onChange={(e) => setForm({ ...form, authMode: e.target.value as ErpAuthMode })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="bearer">Bearer Token (OAuth2 / JWT)</option>
                <option value="apikey">Header X-API-Key</option>
                <option value="basic">Basic Auth Corporativo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Identificador da Credencial (Cofre TI)
              </label>
              <input
                type="text"
                required
                value={form.integrationKeyRef}
                onChange={(e) => setForm({ ...form, integrationKeyRef: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Módulos Sincronizados</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
              {(
                [
                  ['syncOrders', 'Enviar pedidos atacado para faturamento'],
                  ['syncStock', 'Baixar saldo de estoque (caixas fechadas)'],
                  ['syncPricing', 'Importar tabelas de preço e margens'],
                  ['syncNfe', 'Retorno automático de chaves NF-e e XML'],
                  ['syncClients', 'Sincronizar cadastro de revendedores (CNPJ)'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                    className="w-4 h-4 accent-[#0077C8]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#005FA3] rounded-lg cursor-pointer min-h-[42px]"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Salvando...' : 'Salvar Configuração ERP'}</span>
            </button>
          </div>
        </form>

        {/* Right Contract Preview + Security Note */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileCode2 className="w-4 h-4 text-[#0077C8]" />
              <span>Contrato JSON da Ponte ERP</span>
            </div>
            <pre className="p-4 rounded-lg bg-slate-900 text-sky-100 font-mono text-xs overflow-x-auto leading-relaxed">
              {samplePayload}
            </pre>
            <p className="text-xs text-slate-500 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-[#0077C8] shrink-0 mt-0.5" />
              <span>
                Por segurança, apenas o identificador de referência da chave é mantido no painel; o
                segredo real permanece no cofre do servidor local em Uberaba.
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Live Sync History Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            Histórico de Sincronizações ERP
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {erpLogs.length} registro(s)
          </span>
        </div>

        {erpLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhuma sincronização executada ainda. Utilize os botões acima para testar e registrar a
            primeira transmissão com o ERP local.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">Data / Hora</th>
                  <th className="py-3 px-4 font-semibold">ERP</th>
                  <th className="py-3 px-4 font-semibold">Módulo</th>
                  <th className="py-3 px-4 font-semibold text-right">Registros</th>
                  <th className="py-3 px-4 font-semibold">Resumo da Execução</th>
                  <th className="py-3 px-4 font-semibold">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {erpLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {log.provider}
                    </td>
                    <td className="py-3 px-4 text-slate-700 capitalize whitespace-nowrap">
                      {log.module} ({log.direction})
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-900 font-semibold">
                      {log.recordsProcessed}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-md">{log.summary}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Concluído
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
