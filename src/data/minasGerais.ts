import type { FreightQuote, MgRegionInfo } from '../types';

export const MG_REGIONS: MgRegionInfo[] = [
  {
    id: 'triangulo-mineiro',
    name: 'Triângulo Mineiro e Alto Paranaíba',
    shortName: 'Triângulo Mineiro',
    hubCities: ['Uberaba', 'Uberlândia', 'Araguari', 'Araxá', 'Patos de Minas', 'Ituiutaba', 'Frutal'],
    cepPrefixes: ['380', '381', '382', '383', '384', '385', '387', '388'],
    distanceFromUberabaKm: 45,
    baseFreight: 34,
    ratePerKg: 0.95,
    estimatedDays: 1,
    carrier: 'Frota Própria HD — Saída Uberaba',
    freeFreightThreshold: 1500,
  },
  {
    id: 'rmbh',
    name: 'Região Metropolitana de Belo Horizonte',
    shortName: 'Grande BH',
    hubCities: ['Belo Horizonte', 'Contagem', 'Betim', 'Nova Lima', 'Sete Lagoas', 'Ribeirão das Neves'],
    cepPrefixes: ['30', '31', '32', '33', '34', '357'],
    distanceFromUberabaKm: 481,
    baseFreight: 68,
    ratePerKg: 1.65,
    estimatedDays: 2,
    carrier: 'Frota Dedicada HD — Rota BR-262',
    freeFreightThreshold: 2200,
  },
  {
    id: 'sul-minas',
    name: 'Sul e Sudoeste de Minas',
    shortName: 'Sul de Minas',
    hubCities: ['Poços de Caldas', 'Pouso Alegre', 'Varginha', 'Passos', 'Lavras', 'Itajubá', 'Alfenas'],
    cepPrefixes: ['370', '371', '372', '374', '375', '376', '377', '378', '379'],
    distanceFromUberabaKm: 340,
    baseFreight: 56,
    ratePerKg: 1.45,
    estimatedDays: 2,
    carrier: 'Frota Dedicada HD — Corredor Sul',
    freeFreightThreshold: 2000,
  },
  {
    id: 'oeste-minas',
    name: 'Oeste de Minas',
    shortName: 'Oeste de Minas',
    hubCities: ['Divinópolis', 'Itaúna', 'Formiga', 'Oliveira', 'Nova Serrana', 'Arcos'],
    cepPrefixes: ['355', '356'],
    distanceFromUberabaKm: 365,
    baseFreight: 58,
    ratePerKg: 1.5,
    estimatedDays: 2,
    carrier: 'Frota Própria HD — Rota Centro-Oeste',
    freeFreightThreshold: 2000,
  },
  {
    id: 'zona-da-mata',
    name: 'Zona da Mata',
    shortName: 'Zona da Mata',
    hubCities: ['Juiz de Fora', 'Ubá', 'Muriaé', 'Viçosa', 'Manhuaçu', 'Cataguases'],
    cepPrefixes: ['360', '361', '362', '365', '366', '367', '368', '369'],
    distanceFromUberabaKm: 675,
    baseFreight: 86,
    ratePerKg: 1.95,
    estimatedDays: 3,
    carrier: 'MG Express Parceira — Carga Climatizada',
    freeFreightThreshold: 2600,
  },
  {
    id: 'campo-vertentes',
    name: 'Campo das Vertentes',
    shortName: 'Campo das Vertentes',
    hubCities: ['Barbacena', 'São João del-Rei', 'Lavras', 'Tiradentes'],
    cepPrefixes: ['362', '363', '364'],
    distanceFromUberabaKm: 545,
    baseFreight: 74,
    ratePerKg: 1.75,
    estimatedDays: 2,
    carrier: 'MG Express Parceira — Rota Vertentes',
    freeFreightThreshold: 2400,
  },
  {
    id: 'central-mineira',
    name: 'Central Mineira',
    shortName: 'Central Mineira',
    hubCities: ['Curvelo', 'Bom Despacho', 'Três Marias', 'Abaeté'],
    cepPrefixes: ['357', '356', '392'],
    distanceFromUberabaKm: 430,
    baseFreight: 64,
    ratePerKg: 1.6,
    estimatedDays: 2,
    carrier: 'Frota Dedicada HD — Eixo Central',
    freeFreightThreshold: 2200,
  },
  {
    id: 'noroeste-minas',
    name: 'Noroeste de Minas',
    shortName: 'Noroeste de Minas',
    hubCities: ['Paracatu', 'Unaí', 'João Pinheiro', 'Vazante'],
    cepPrefixes: ['386', '387'],
    distanceFromUberabaKm: 410,
    baseFreight: 62,
    ratePerKg: 1.55,
    estimatedDays: 2,
    carrier: 'Frota Própria HD — Rota BR-040/365',
    freeFreightThreshold: 2200,
  },
  {
    id: 'norte-minas',
    name: 'Norte de Minas',
    shortName: 'Norte de Minas',
    hubCities: ['Montes Claros', 'Pirapora', 'Janaúba', 'Januária', 'Salinas'],
    cepPrefixes: ['393', '394', '395'],
    distanceFromUberabaKm: 740,
    baseFreight: 94,
    ratePerKg: 2.15,
    estimatedDays: 3,
    carrier: 'MG Express Parceira — Corredor Norte',
    freeFreightThreshold: 2800,
  },
  {
    id: 'vale-rio-doce',
    name: 'Vale do Rio Doce',
    shortName: 'Vale do Rio Doce',
    hubCities: ['Governador Valadares', 'Ipatinga', 'Coronel Fabriciano', 'Timóteo', 'Caratinga'],
    cepPrefixes: ['350', '351', '352', '353'],
    distanceFromUberabaKm: 760,
    baseFreight: 92,
    ratePerKg: 2.1,
    estimatedDays: 3,
    carrier: 'MG Express Parceira — Rota Aço/Leste',
    freeFreightThreshold: 2800,
  },
  {
    id: 'vale-mucuri',
    name: 'Vale do Mucuri',
    shortName: 'Vale do Mucuri',
    hubCities: ['Teófilo Otoni', 'Nanuque', 'Águas Formosas', 'Malacacheta'],
    cepPrefixes: ['398'],
    distanceFromUberabaKm: 885,
    baseFreight: 108,
    ratePerKg: 2.35,
    estimatedDays: 4,
    carrier: 'MG Express Parceira — Carga Seca/Climatizada',
    freeFreightThreshold: 3000,
  },
  {
    id: 'jequitinhonha',
    name: 'Jequitinhonha',
    shortName: 'Jequitinhonha',
    hubCities: ['Diamantina', 'Almenara', 'Araçuaí', 'Capelinha'],
    cepPrefixes: ['391', '396', '399'],
    distanceFromUberabaKm: 790,
    baseFreight: 98,
    ratePerKg: 2.25,
    estimatedDays: 4,
    carrier: 'MG Express Parceira — Rota Jequitinhonha',
    freeFreightThreshold: 3000,
  },
];

export function formatCep(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function detectMgRegionByCep(rawCep: string): MgRegionInfo | null {
  const digits = rawCep.replace(/\D/g, '');
  if (digits.length < 2) return null;
  const prefix2 = Number(digits.slice(0, 2));
  if (prefix2 < 30 || prefix2 > 39) return null;

  const prefix3 = digits.slice(0, 3);
  const byThree = MG_REGIONS.find((r) => r.cepPrefixes.includes(prefix3));
  if (byThree) return byThree;

  const byTwo = MG_REGIONS.find((r) => r.cepPrefixes.includes(digits.slice(0, 2)));
  if (byTwo) return byTwo;

  // Fallback mapping across MG ranges 30000-39999
  if (prefix2 >= 30 && prefix2 <= 34) return MG_REGIONS[1]; // Grande BH
  if (prefix2 === 35) return MG_REGIONS[9]; // Vale do Rio Doce / Oeste
  if (prefix2 === 36) return MG_REGIONS[4]; // Zona da Mata
  if (prefix2 === 37) return MG_REGIONS[2]; // Sul de Minas
  if (prefix2 === 38) return MG_REGIONS[0]; // Triângulo Mineiro
  return MG_REGIONS[8]; // Norte de Minas
}

export function calculateMgFreight(params: {
  cep?: string;
  regionName?: string;
  weightKg: number;
  subtotal: number;
}): FreightQuote {
  const cleanDigits = (params.cep || '').replace(/\D/g, '');
  let region: MgRegionInfo | undefined;

  if (cleanDigits.length >= 5) {
    const prefix2 = Number(cleanDigits.slice(0, 2));
    if (prefix2 < 30 || prefix2 > 39) {
      return {
        valid: false,
        errorMessage: 'CEP fora da faixa de Minas Gerais (30000-000 a 39999-999). Atendemos todo o território mineiro.',
        cepFormatted: formatCep(cleanDigits),
        regionName: '',
        hubCity: '',
        distanceKm: 0,
        estimatedDays: 0,
        carrier: '',
        weightKg: params.weightKg,
        freightCost: 0,
        isFreeFreight: false,
        freeFreightThreshold: 2200,
        remainingForFreeFreight: 2200,
      };
    }
    region = detectMgRegionByCep(cleanDigits) ?? MG_REGIONS[0];
  } else if (params.regionName) {
    region = MG_REGIONS.find((r) => r.name === params.regionName || r.shortName === params.regionName);
  }

  if (!region) {
    region = MG_REGIONS[0];
  }

  const effectiveWeight = Math.max(1, params.weightKg);
  const rawCost = Number((region.baseFreight + effectiveWeight * region.ratePerKg).toFixed(2));
  const isFreeFreight = params.subtotal >= region.freeFreightThreshold;
  const freightCost = isFreeFreight ? 0 : rawCost;
  const remainingForFreeFreight = Math.max(0, Number((region.freeFreightThreshold - params.subtotal).toFixed(2)));

  // Uberaba exact CEP gets same-day/24h local dispatch
  const isUberabaCep = cleanDigits.startsWith('380');
  const hubCity = isUberabaCep ? 'Uberaba (Sede CD)' : region.hubCities[0];
  const estimatedDays = isUberabaCep ? 1 : region.estimatedDays;

  return {
    valid: true,
    cepFormatted: cleanDigits.length === 8 ? formatCep(cleanDigits) : `${region.cepPrefixes[0].padEnd(5, '0')}-000`,
    regionName: region.name,
    hubCity,
    distanceKm: isUberabaCep ? 0 : region.distanceFromUberabaKm,
    estimatedDays,
    carrier: isUberabaCep ? 'Entrega Expressa Uberaba — Frota Própria HD' : region.carrier,
    weightKg: Number(effectiveWeight.toFixed(1)),
    freightCost,
    isFreeFreight,
    freeFreightThreshold: region.freeFreightThreshold,
    remainingForFreeFreight,
  };
}
