import type { Timestamp } from 'firebase/firestore';

export type ProductCategory =
  | 'Cuidados Infantis & Lenços'
  | 'Higiene Pessoal & Banho'
  | 'Cuidados Capilares'
  | 'Perfumaria & Desodorantes'
  | 'Skincare & Facial'
  | 'Cuidados Bucais & Toucador';

export type OrderStatus =
  | 'aguardando_aprovacao'
  | 'faturado'
  | 'em_transporte'
  | 'entregue'
  | 'cancelado';

export type PaymentMethod =
  | 'PIX (-5%)'
  | 'Boleto 28/56 dias'
  | 'Cartão Corporativo 3x';

export type SellerStatus = 'ativo' | 'ferias' | 'inativo';

export type ErpProvider =
  | 'TOTVS WinThor'
  | 'Sankhya'
  | 'Bling'
  | 'Tiny ERP'
  | 'Omie'
  | 'API REST Local';

export type ErpAuthMode = 'bearer' | 'apikey' | 'basic';
export type ErpSyncInterval = 'realtime' | '15min' | '60min' | 'manual';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  companyName: string;
  cnpj: string;
  phone: string;
  cep: string;
  city: string;
  region: string;
  role: 'reseller' | 'admin';
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface Product {
  id: string;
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
  updatedAt?: Timestamp | Date;
}

export interface Seller {
  id: string;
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
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
  // Populated only for admins from subcollection /sellers/{id}/private/contact
  privateContact?: {
    email: string;
    phone: string;
  };
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  category: ProductCategory;
  boxes: number;
  unitsPerBox: number;
  unitWholesalePrice: number;
  boxPrice: number;
  lineTotal: number;
  boxWeightKg: number;
}

export interface WholesaleOrder {
  id: string;
  orderNumber: string;
  resellerUid: string;
  resellerName: string;
  resellerCnpj: string;
  region: string;
  city: string;
  cep: string;
  sellerId: string;
  sellerName: string;
  items: OrderItem[];
  totalBoxes: number;
  subtotal: number;
  freightCost: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  shippingCarrier: string;
  estimatedDays: number;
  status: OrderStatus;
  erpSynced: boolean;
  erpOrderRef: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface ErpConfig {
  provider: ErpProvider;
  endpointUrl: string;
  localPort: string;
  authMode: ErpAuthMode;
  integrationKeyRef: string;
  syncInterval: ErpSyncInterval;
  syncStock: boolean;
  syncOrders: boolean;
  syncPricing: boolean;
  syncNfe: boolean;
  syncClients: boolean;
  active: boolean;
  lastSyncAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface ErpSyncLog {
  id: string;
  provider: string;
  direction: 'envio' | 'retorno' | 'bidirecional';
  module: 'pedidos' | 'estoque' | 'nfe' | 'clientes' | 'completo';
  recordsProcessed: number;
  status: 'sucesso' | 'parcial' | 'erro';
  summary: string;
  triggeredByUid: string;
  createdAt?: Timestamp | Date;
}

export interface CartItem {
  product: Product;
  boxes: number;
}

export interface MgRegionInfo {
  id: string;
  name: string;
  shortName: string;
  hubCities: string[];
  cepPrefixes: string[];
  distanceFromUberabaKm: number;
  baseFreight: number;
  ratePerKg: number;
  estimatedDays: number;
  carrier: string;
  freeFreightThreshold: number;
}

export interface FreightQuote {
  valid: boolean;
  errorMessage?: string;
  cepFormatted: string;
  regionName: string;
  hubCity: string;
  distanceKm: number;
  estimatedDays: number;
  carrier: string;
  weightKg: number;
  freightCost: number;
  isFreeFreight: boolean;
  freeFreightThreshold: number;
  remainingForFreeFreight: number;
}

export interface CatalogPdfMeta {
  enabled: boolean;
  title: string;
  fileName: string;
  mode: 'upload' | 'url';
  pdfUrl: string;
  chunkCount: number;
  fileSizeBytes: number;
  updatedAt?: Timestamp | Date;
}
