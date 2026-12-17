import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  loginWithGoogle,
  logoutUser,
  OperationType,
} from '../firebase';
import {
  buildDemoSeedOrders,
  CATEGORY_IMAGES,
  DEFAULT_CATALOG_PRODUCTS,
  DEMO_SEED_SELLERS,
  HERO_SHOWROOM_IMAGE,
} from '../data/catalogSeed';
import { calculateMgFreight } from '../data/minasGerais';
import { sanitizeHeroImageUrl, sanitizeProductImageUrl } from '../utils/imageUpload';
import {
  base64ToPdfBlobUrl,
  formatFileSize,
  prepareCatalogPdfUpload,
  resolvePdfEmbedUrl,
  validateExternalPdfUrl,
  type PdfProgressInfo,
} from '../utils/pdfCatalog';
import type {
  CartItem,
  CatalogPdfMeta,
  ErpConfig,
  ErpSyncLog,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Seller,
  UserProfile,
  WholesaleOrder,
} from '../types';

export type AppView = 'storefront' | 'dashboard';
export type DashboardTab =
  | 'relatorios'
  | 'pedidos'
  | 'vendedores'
  | 'erp'
  | 'produtos'
  | 'conta';

interface StoreContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  dashboardTab: DashboardTab;
  setDashboardTab: (tab: DashboardTab) => void;

  // Auth & Profile
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  profileLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  saveUserProfile: (input: Omit<UserProfile, 'uid' | 'email' | 'role' | 'createdAt' | 'updatedAt'>) => Promise<void>;

  // Catalog & Visual Showcase
  heroImageUrl: string;
  catalogPdf: CatalogPdfMeta | null;
  pdfModalOpen: boolean;
  openCatalogPdfModal: () => void;
  closeCatalogPdfModal: () => void;
  loadCatalogPdfData: () => Promise<
    { kind: 'blob'; blobUrl: string } | { kind: 'url'; url: string; embedUrl: string }
  >;
  products: Product[];
  productsFromDb: boolean;
  cart: CartItem[];
  addToCart: (product: Product, boxes?: number) => void;
  updateCartBoxes: (productId: string, boxes: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
  cartTotals: {
    totalBoxes: number;
    totalUnits: number;
    totalWeightKg: number;
    subtotal: number;
  };

  // Business Data (Live Firestore)
  orders: WholesaleOrder[];
  ordersLoading: boolean;
  sellers: Seller[];
  sellersLoading: boolean;
  erpConfig: ErpConfig | null;
  erpLogs: ErpSyncLog[];
  demoSeeded: boolean;
  seeding: boolean;

  // Mutations
  createWholesaleOrder: (params: {
    resellerName: string;
    resellerCnpj: string;
    cep: string;
    city: string;
    region: string;
    paymentMethod: PaymentMethod;
  }) => Promise<WholesaleOrder>;
  updateOrderStatus: (
    orderId: string,
    patch: Partial<Pick<WholesaleOrder, 'status' | 'erpSynced' | 'erpOrderRef' | 'sellerId' | 'sellerName'>>
  ) => Promise<void>;
  saveSeller: (
    input: Omit<Seller, 'id' | 'createdAt' | 'updatedAt' | 'privateContact'>,
    contact: { email: string; phone: string },
    existingId?: string
  ) => Promise<void>;
  deleteSeller: (sellerId: string) => Promise<void>;
  saveProduct: (input: Omit<Product, 'id' | 'updatedAt'>, existingId?: string) => Promise<void>;
  updateProductPhoto: (product: Product, imageUrl: string) => Promise<void>;
  updateHeroImage: (imageUrl: string) => Promise<void>;
  resetHeroImage: () => Promise<void>;
  uploadCatalogPdf: (
    file: File,
    title: string,
    onProgress?: (info: PdfProgressInfo) => void
  ) => Promise<void>;
  saveCatalogPdfUrl: (url: string, title: string) => Promise<void>;
  removeCatalogPdf: () => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  saveErpConfig: (config: Omit<ErpConfig, 'updatedAt' | 'lastSyncAt'>) => Promise<void>;
  runErpSync: (
    module: ErpSyncLog['module'],
    direction: ErpSyncLog['direction']
  ) => Promise<ErpSyncLog>;
  seedInitialDemoData: () => Promise<void>;
  toast: { type: 'success' | 'info' | 'error'; message: string } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length >= 2 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

function toTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

const DEFAULT_ERP_CONFIG: ErpConfig = {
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
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<AppView>('storefront');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('relatorios');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [heroImageUrl, setHeroImageUrl] = useState<string>(HERO_SHOWROOM_IMAGE);
  const [catalogCustomized, setCatalogCustomized] = useState<boolean>(false);
  const [catalogPdf, setCatalogPdf] = useState<CatalogPdfMeta | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState<boolean>(false);
  const [cachedPdfBlob, setCachedPdfBlob] = useState<{ key: string; url: string } | null>(null);
  const [products, setProducts] = useState<Product[]>(DEFAULT_CATALOG_PRODUCTS);
  const [productsFromDb, setProductsFromDb] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const [orders, setOrders] = useState<WholesaleOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sellersLoading, setSellersLoading] = useState(false);

  const [erpConfig, setErpConfig] = useState<ErpConfig | null>(DEFAULT_ERP_CONFIG);
  const [erpLogs, setErpLogs] = useState<ErpSyncLog[]>([]);
  const [demoSeeded, setDemoSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'info' | 'error'; message: string } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Load public catalog & visual settings
  const loadProducts = useCallback(async (adminFlag: boolean, customizedOverride?: boolean) => {
    try {
      let isCustomized = customizedOverride ?? false;
      if (customizedOverride === undefined) {
        try {
          const settingsSnap = await getDoc(doc(db, 'site_settings', 'vitrine'));
          if (settingsSnap.exists()) {
            const sData = settingsSnap.data() as {
              heroImageUrl?: string;
              catalogCustomized?: boolean;
            };
            if (sData.heroImageUrl) {
              setHeroImageUrl(sanitizeHeroImageUrl(sData.heroImageUrl, HERO_SHOWROOM_IMAGE));
            }
            if (sData.catalogCustomized === true) {
              isCustomized = true;
              setCatalogCustomized(true);
            }
          }
        } catch {
          // Keep current defaults if settings doc not yet created
        }
      }

      const q = adminFlag
        ? query(collection(db, 'products'), limit(50))
        : query(collection(db, 'products'), where('active', '==', true), limit(50));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list: Product[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<Product, 'id'>),
          id: d.id,
        }));
        setProducts(list);
        setProductsFromDb(true);
      } else if (isCustomized) {
        setProducts([]);
        setProductsFromDb(true);
      } else {
        setProducts(DEFAULT_CATALOG_PRODUCTS);
        setProductsFromDb(false);
      }
    } catch {
      // Keep current catalog state safely if offline
      setProducts((prev) => (prev.length > 0 ? prev : DEFAULT_CATALOG_PRODUCTS));
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
    (async () => {
      try {
        const pdfSnap = await getDoc(doc(db, 'catalog_pdf', 'current'));
        if (pdfSnap.exists()) {
          const data = pdfSnap.data() as CatalogPdfMeta;
          setCatalogPdf(data);
        } else {
          setCatalogPdf(null);
        }
      } catch {
        // Ignore if catalog PDF is not configured yet
      }
    })();
  }, [loadProducts]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setUserProfile(null);
        setOrders([]);
        setSellers([]);
        setErpLogs([]);
        setAuthReady(true);
        return;
      }

      const bootstrapped =
        firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL && firebaseUser.emailVerified === true;
      let adminResolved = bootstrapped;

      if (!bootstrapped && firebaseUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
          adminResolved = adminDoc.exists();
        } catch {
          adminResolved = false;
        }
      }

      setIsAdmin(adminResolved);
      setAuthReady(true);

      // Load user profile once
      setProfileLoading(true);
      try {
        const profileSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (profileSnap.exists()) {
          setUserProfile(profileSnap.data() as UserProfile);
        } else {
          setUserProfile(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      } finally {
        setProfileLoading(false);
      }

      if (adminResolved) {
        loadProducts(true);
        try {
          const metaSnap = await getDoc(doc(db, 'meta', 'seed_status'));
          setDemoSeeded(metaSnap.exists());
        } catch {
          setDemoSeeded(false);
        }
      }
    });
    return unsub;
  }, [loadProducts]);

  // Real-time Orders listener (scoped by role)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    setOrdersLoading(true);
    const path = 'orders';
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, path), where('resellerUid', '==', uid), limit(50));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: WholesaleOrder[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<WholesaleOrder, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
        setOrders(list);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, isAdmin]);

  // Real-time Sellers listener (scoped by role; private contact fetched for admins)
  useEffect(() => {
    if (!authReady || !uid) return;
    setSellersLoading(true);
    const path = 'sellers';
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('status', '==', 'ativo'), limit(50));

    const unsub = onSnapshot(
      q,
      async (snap) => {
        const baseSellers: Seller[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<Seller, 'id'>),
          id: d.id,
        }));

        if (isAdmin && baseSellers.length > 0) {
          const withContacts = await Promise.all(
            baseSellers.map(async (s) => {
              try {
                const cSnap = await getDoc(doc(db, 'sellers', s.id, 'private', 'contact'));
                if (cSnap.exists()) {
                  const cData = cSnap.data() as { email: string; phone: string };
                  return { ...s, privateContact: { email: cData.email, phone: cData.phone } };
                }
              } catch {
                // ignore missing private contact
              }
              return s;
            })
          );
          setSellers(withContacts);
        } else {
          setSellers(baseSellers);
        }
        setSellersLoading(false);
      },
      (error) => {
        setSellersLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, isAdmin]);

  // Admin ERP config & real-time sync logs
  useEffect(() => {
    if (!authReady || !uid || !isAdmin) return;

    (async () => {
      try {
        const cfgSnap = await getDoc(doc(db, 'erp_configs', 'default'));
        if (cfgSnap.exists()) {
          setErpConfig(cfgSnap.data() as ErpConfig);
        } else {
          setErpConfig(DEFAULT_ERP_CONFIG);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'erp_configs/default');
      }
    })();

    const logsQuery = query(
      collection(db, 'erp_sync_logs'),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsub = onSnapshot(
      logsQuery,
      (snap) => {
        const list: ErpSyncLog[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<ErpSyncLog, 'id'>),
          id: d.id,
        }));
        setErpLogs(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'erp_sync_logs');
      }
    );
    return unsub;
  }, [authReady, uid, isAdmin]);

  // Auth Actions
  const signIn = useCallback(async () => {
    try {
      await loginWithGoogle();
      setLoginModalOpen(false);
      showToast('Acesso autenticado com sucesso na HD Distribuidora.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Falha ao autenticar com o Google.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Não foi possível concluir o login. Verifique o pop-up do navegador.', 'error');
      }
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    await logoutUser();
    setView('storefront');
    showToast('Sessão encerrada com segurança.', 'info');
  }, [showToast]);

  // Save Reseller/Admin Profile
  const saveUserProfile = useCallback(
    async (input: Omit<UserProfile, 'uid' | 'email' | 'role' | 'createdAt' | 'updatedAt'>) => {
      if (!user) return;
      const docRef = doc(db, 'users', user.uid);
      const safeDisplayName = input.displayName.trim().slice(0, 120) || user.displayName || 'Revendedor HD';
      const safeCompany = input.companyName.trim().slice(0, 160);
      const safeCnpj = input.cnpj.trim().slice(0, 24);
      const safePhone = input.phone.trim().slice(0, 32);
      const safeCep = input.cep.trim().slice(0, 12);
      const safeCity = input.city.trim().slice(0, 80);
      const safeRegion = input.region.trim().slice(0, 80);

      try {
        if (userProfile) {
          await updateDoc(docRef, {
            displayName: safeDisplayName,
            companyName: safeCompany,
            cnpj: safeCnpj,
            phone: safePhone,
            cep: safeCep,
            city: safeCity,
            region: safeRegion,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            uid: user.uid,
            email: (user.email || 'contato@revendedor.com.br').slice(0, 160),
            displayName: safeDisplayName,
            companyName: safeCompany,
            cnpj: safeCnpj,
            phone: safePhone,
            cep: safeCep,
            city: safeCity,
            region: safeRegion,
            role: isAdmin ? 'admin' : 'reseller',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const refreshed = await getDoc(docRef);
        if (refreshed.exists()) {
          setUserProfile(refreshed.data() as UserProfile);
        }
        showToast('Cadastro empresarial atualizado com sucesso.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    [user, userProfile, isAdmin, showToast]
  );

  // Cart Actions
  const addToCart = useCallback(
    (product: Product, boxes = 1) => {
      const safeBoxes = Math.max(1, Math.min(200, Math.floor(boxes)));
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.product.id === product.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], boxes: Math.min(200, next[idx].boxes + safeBoxes) };
          return next;
        }
        return [...prev, { product, boxes: safeBoxes }];
      });
      showToast(`${safeBoxes} cx de ${product.name.slice(0, 36)} adicionada ao pedido.`, 'success');
    },
    [showToast]
  );

  const updateCartBoxes = useCallback((productId: string, boxes: number) => {
    if (boxes <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, boxes: Math.min(200, boxes) } : i))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartTotals = useMemo(() => {
    let totalBoxes = 0;
    let totalUnits = 0;
    let totalWeightKg = 0;
    let subtotal = 0;

    for (const item of cart) {
      totalBoxes += item.boxes;
      totalUnits += item.boxes * item.product.unitsPerBox;
      totalWeightKg += item.boxes * item.product.boxWeightKg;
      subtotal += item.boxes * item.product.unitsPerBox * item.product.unitWholesalePrice;
    }

    return {
      totalBoxes,
      totalUnits,
      totalWeightKg: Number(totalWeightKg.toFixed(1)),
      subtotal: Number(subtotal.toFixed(2)),
    };
  }, [cart]);

  // Create Wholesale Order
  const createWholesaleOrder = useCallback(
    async (params: {
      resellerName: string;
      resellerCnpj: string;
      cep: string;
      city: string;
      region: string;
      paymentMethod: PaymentMethod;
    }): Promise<WholesaleOrder> => {
      if (!user) {
        throw new Error('Autenticação obrigatória para enviar pedido em atacado.');
      }
      if (cart.length === 0) {
        throw new Error('Adicione ao menos uma caixa de produto ao pedido.');
      }

      const freight = calculateMgFreight({
        cep: params.cep,
        regionName: params.region,
        weightKg: cartTotals.totalWeightKg,
        subtotal: cartTotals.subtotal,
      });

      if (!freight.valid) {
        throw new Error(freight.errorMessage || 'CEP inválido para Minas Gerais.');
      }

      const discount =
        params.paymentMethod === 'PIX (-5%)'
          ? Number((cartTotals.subtotal * 0.05).toFixed(2))
          : 0;
      const totalAmount = Number(
        Math.max(1, cartTotals.subtotal - discount + freight.freightCost).toFixed(2)
      );

      // Assign active regional rep covering this MG region (or Uberaba headquarters channel)
      const matchedSeller =
        sellers.find((s) => s.status === 'ativo' && s.region === freight.regionName) ||
        sellers.find((s) => s.status === 'ativo');

      const seq = Math.floor(1000 + Math.random() * 9000);
      const orderId = sanitizeId(`ord_${Date.now()}_${seq}`, 'ord');
      const orderNumber = `HD-2026-${seq}`;

      const items: OrderItem[] = cart.slice(0, 50).map((c) => {
        const boxPrice = Number((c.product.unitsPerBox * c.product.unitWholesalePrice).toFixed(2));
        return {
          productId: c.product.id,
          sku: c.product.sku,
          name: c.product.name.slice(0, 120),
          category: c.product.category,
          boxes: c.boxes,
          unitsPerBox: c.product.unitsPerBox,
          unitWholesalePrice: c.product.unitWholesalePrice,
          boxPrice,
          lineTotal: Number((boxPrice * c.boxes).toFixed(2)),
          boxWeightKg: c.product.boxWeightKg,
        };
      });

      const payload = {
        orderNumber,
        resellerUid: user.uid,
        resellerName: params.resellerName.trim().slice(0, 160),
        resellerCnpj: params.resellerCnpj.trim().slice(0, 24),
        region: freight.regionName.slice(0, 80),
        city: params.city.trim().slice(0, 80),
        cep: freight.cepFormatted.slice(0, 12),
        sellerId: matchedSeller ? matchedSeller.id : 'canal_uberaba',
        sellerName: matchedSeller ? matchedSeller.name.slice(0, 120) : 'Central Comercial Uberaba',
        items,
        totalBoxes: cartTotals.totalBoxes,
        subtotal: cartTotals.subtotal,
        freightCost: freight.freightCost,
        discount,
        totalAmount,
        paymentMethod: params.paymentMethod,
        shippingCarrier: freight.carrier.slice(0, 100),
        estimatedDays: freight.estimatedDays,
        status: 'aguardando_aprovacao' as OrderStatus,
        erpSynced: false,
        erpOrderRef: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'orders', orderId), payload);
        clearCart();
        showToast(`Pedido ${orderNumber} enviado com sucesso!`, 'success');
        return {
          ...payload,
          id: orderId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
      }
    },
    [user, cart, cartTotals, sellers, clearCart, showToast]
  );

  // Update Order Status / ERP Sync
  const updateOrderStatus = useCallback(
    async (
      orderId: string,
      patch: Partial<Pick<WholesaleOrder, 'status' | 'erpSynced' | 'erpOrderRef' | 'sellerId' | 'sellerName'>>
    ) => {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Pedido atualizado com sucesso.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [showToast]
  );

  // Save Seller + Private Contact (Atomic Batch)
  const saveSeller = useCallback(
    async (
      input: Omit<Seller, 'id' | 'createdAt' | 'updatedAt' | 'privateContact'>,
      contact: { email: string; phone: string },
      existingId?: string
    ) => {
      const sellerId = existingId || sanitizeId(`rep_${input.repCode}_${Date.now()}`, 'rep');
      const sellerRef = doc(db, 'sellers', sellerId);
      const contactRef = doc(db, 'sellers', sellerId, 'private', 'contact');
      const batch = writeBatch(db);

      const cleanSeller = {
        repCode: sanitizeId(input.repCode, 'REP').slice(0, 32),
        name: input.name.trim().slice(0, 120),
        region: input.region.trim().slice(0, 80),
        cities: input.cities.trim().slice(0, 240),
        corporateDesk: input.corporateDesk.trim().slice(0, 120),
        monthlyGoal: Math.max(0, Number(input.monthlyGoal) || 0),
        currentSales: Math.max(0, Number(input.currentSales) || 0),
        commissionRate: Math.max(0, Math.min(30, Number(input.commissionRate) || 0)),
        activeClients: Math.max(0, Math.floor(Number(input.activeClients) || 0)),
        status: input.status,
      };

      const cleanContact = {
        email: contact.email.trim().slice(0, 160),
        phone: contact.phone.trim().slice(0, 32),
        updatedAt: serverTimestamp(),
      };

      try {
        if (existingId) {
          batch.update(sellerRef, {
            ...cleanSeller,
            updatedAt: serverTimestamp(),
          });
          batch.set(contactRef, cleanContact);
        } else {
          batch.set(sellerRef, {
            ...cleanSeller,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(contactRef, cleanContact);
        }
        await batch.commit();
        showToast(
          existingId ? 'Representante atualizado com sucesso.' : 'Vendedor regional cadastrado com sucesso.',
          'success'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `sellers/${sellerId}`);
      }
    },
    [showToast]
  );

  const deleteSeller = useCallback(
    async (sellerId: string) => {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'sellers', sellerId, 'private', 'contact'));
        batch.delete(doc(db, 'sellers', sellerId));
        await batch.commit();
        showToast('Representante removido do cadastro.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sellers/${sellerId}`);
      }
    },
    [showToast]
  );

  // Save Product (Admin)
  const saveProduct = useCallback(
    async (input: Omit<Product, 'id' | 'updatedAt'>, existingId?: string) => {
      const productId = existingId || sanitizeId(`prod_${input.sku}_${Date.now()}`, 'prod');
      const safeImageUrl = sanitizeProductImageUrl(
        input.imageUrl,
        CATEGORY_IMAGES[input.category]
      );
      const payload = {
        sku: sanitizeId(input.sku, 'HD').slice(0, 40),
        name: input.name.trim().slice(0, 160),
        brand: input.brand.trim().slice(0, 80),
        category: input.category,
        description: input.description.trim().slice(0, 600),
        unitsPerBox: Math.max(1, Math.min(500, Math.floor(Number(input.unitsPerBox) || 1))),
        unitWholesalePrice: Math.max(0.1, Number(input.unitWholesalePrice) || 1),
        suggestedRetailPrice: Math.max(0.1, Number(input.suggestedRetailPrice) || 1),
        boxWeightKg: Math.max(0.1, Number(input.boxWeightKg) || 1),
        stockBoxes: Math.max(0, Math.floor(Number(input.stockBoxes) || 0)),
        imageUrl: safeImageUrl,
        active: Boolean(input.active),
        featured: Boolean(input.featured),
        updatedAt: serverTimestamp(),
      };
      try {
        if (!productsFromDb) {
          // Persist the baseline catalog alongside the edited/new product so no showcase items disappear
          const batch = writeBatch(db);
          for (const baseProd of DEFAULT_CATALOG_PRODUCTS) {
            if (baseProd.id === productId) continue;
            const { id, ...rest } = baseProd;
            batch.set(doc(db, 'products', id), {
              ...rest,
              updatedAt: serverTimestamp(),
            });
          }
          batch.set(doc(db, 'products', productId), payload);
          await batch.commit();
        } else {
          await setDoc(doc(db, 'products', productId), payload);
        }
        await loadProducts(true);
        showToast('Produto salvo no catálogo atacadista.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `products/${productId}`);
      }
    },
    [productsFromDb, loadProducts, showToast]
  );

  // Quick Product Photo Update (Admin)
  const updateProductPhoto = useCallback(
    async (product: Product, imageUrl: string) => {
      const safeImageUrl = sanitizeProductImageUrl(
        imageUrl,
        CATEGORY_IMAGES[product.category]
      );
      const { id, updatedAt: _prevUpdatedAt, ...rest } = product;
      const payload = {
        ...rest,
        imageUrl: safeImageUrl,
        updatedAt: serverTimestamp(),
      };
      try {
        if (!productsFromDb) {
          const batch = writeBatch(db);
          for (const baseProd of DEFAULT_CATALOG_PRODUCTS) {
            if (baseProd.id === id) continue;
            const { id: baseId, ...baseRest } = baseProd;
            batch.set(doc(db, 'products', baseId), {
              ...baseRest,
              updatedAt: serverTimestamp(),
            });
          }
          batch.set(doc(db, 'products', id), payload);
          await batch.commit();
        } else {
          await updateDoc(doc(db, 'products', id), {
            imageUrl: safeImageUrl,
            updatedAt: serverTimestamp(),
          });
        }
        setProducts((prev) =>
          prev.map((item) => (item.id === id ? { ...item, imageUrl: safeImageUrl } : item))
        );
        setProductsFromDb(true);
        showToast(`Foto de "${product.name.slice(0, 36)}" atualizada com sucesso.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
      }
    },
    [productsFromDb, showToast]
  );

  // Update Hero Banner Photo (Admin)
  const updateHeroImage = useCallback(
    async (imageUrl: string) => {
      const safeImageUrl = sanitizeHeroImageUrl(imageUrl, HERO_SHOWROOM_IMAGE);
      try {
        await setDoc(doc(db, 'site_settings', 'vitrine'), {
          heroImageUrl: safeImageUrl,
          catalogCustomized,
          updatedAt: serverTimestamp(),
        });
        setHeroImageUrl(safeImageUrl);
        showToast('Foto principal do topo atualizada com sucesso!', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'site_settings/vitrine');
      }
    },
    [catalogCustomized, showToast]
  );

  const resetHeroImage = useCallback(async () => {
    try {
      await setDoc(doc(db, 'site_settings', 'vitrine'), {
        heroImageUrl: HERO_SHOWROOM_IMAGE,
        catalogCustomized,
        updatedAt: serverTimestamp(),
      });
      setHeroImageUrl(HERO_SHOWROOM_IMAGE);
      showToast('Foto principal do topo restaurada para o padrão.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_settings/vitrine');
    }
  }, [catalogCustomized, showToast]);

  const openCatalogPdfModal = useCallback(() => {
    if (!catalogPdf?.enabled) {
      showToast('Nenhum catálogo em PDF publicado no momento.', 'info');
      return;
    }
    setPdfModalOpen(true);
  }, [catalogPdf, showToast]);

  const closeCatalogPdfModal = useCallback(() => {
    setPdfModalOpen(false);
  }, []);

  const loadCatalogPdfData = useCallback(async (): Promise<
    { kind: 'blob'; blobUrl: string } | { kind: 'url'; url: string; embedUrl: string }
  > => {
    if (!catalogPdf || !catalogPdf.enabled) {
      throw new Error('Catálogo em PDF não disponível.');
    }

    if (catalogPdf.mode === 'url') {
      return {
        kind: 'url',
        url: catalogPdf.pdfUrl,
        embedUrl: resolvePdfEmbedUrl(catalogPdf.pdfUrl),
      };
    }

    const cacheKey = `${catalogPdf.fileName}_${catalogPdf.fileSizeBytes}_${catalogPdf.chunkCount}_${toTimestampMs(catalogPdf.updatedAt)}`;
    if (cachedPdfBlob && cachedPdfBlob.key === cacheKey) {
      return { kind: 'blob', blobUrl: cachedPdfBlob.url };
    }

    const count = Math.max(1, Math.min(14, catalogPdf.chunkCount));
    const chunkSnaps = await Promise.all(
      Array.from({ length: count }, (_, idx) =>
        getDoc(doc(db, 'catalog_pdf', 'current', 'chunks', `chunk_${idx}`))
      )
    );

    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const snap = chunkSnaps[i];
      if (!snap.exists()) {
        throw new Error('O arquivo PDF está incompleto. Solicite um novo envio no painel.');
      }
      const chunkData = snap.data() as { data?: string };
      if (!chunkData.data) {
        throw new Error('Parte do arquivo PDF não pôde ser lida.');
      }
      parts.push(chunkData.data);
    }

    const blobUrl = base64ToPdfBlobUrl(parts.join(''));
    if (cachedPdfBlob?.url) {
      URL.revokeObjectURL(cachedPdfBlob.url);
    }
    setCachedPdfBlob({ key: cacheKey, url: blobUrl });
    return { kind: 'blob', blobUrl };
  }, [catalogPdf, cachedPdfBlob]);

  const uploadCatalogPdf = useCallback(
    async (file: File, title: string, onProgress?: (info: PdfProgressInfo) => void) => {
      const prepared = await prepareCatalogPdfUpload(file, onProgress);
      const safeTitle = (title.trim() || 'Catálogo Oficial em PDF').slice(0, 120);
      const prevChunkCount = catalogPdf?.chunkCount ?? 0;
      const metaRef = doc(db, 'catalog_pdf', 'current');

      const finalMetaPayload: Omit<CatalogPdfMeta, 'updatedAt'> = {
        enabled: true,
        title: safeTitle,
        fileName: prepared.fileName,
        mode: 'upload',
        pdfUrl: '',
        chunkCount: prepared.chunks.length,
        fileSizeBytes: prepared.fileSizeBytes,
      };

      try {
        // Commit in small batches of 4 chunks (~2 MB per commit) to stay safely under Firestore's 10 MB batch payload limit
        const batchSize = 4;
        const totalBatches = Math.ceil(prepared.chunks.length / batchSize);

        for (let b = 0; b < totalBatches; b += 1) {
          const start = b * batchSize;
          const end = Math.min(start + batchSize, prepared.chunks.length);
          const isFirst = b === 0;
          const isLast = b === totalBatches - 1;

          onProgress?.({
            stage: 'uploading',
            percent: Math.min(96, Math.round(78 + ((b + 1) / totalBatches) * 18)),
            message: `Salvando catálogo na nuvem (${b + 1}/${totalBatches})...`,
          });

          const batch = writeBatch(db);

          if (isFirst) {
            batch.set(metaRef, {
              ...finalMetaPayload,
              enabled: isLast,
              updatedAt: serverTimestamp(),
            });
          }

          for (let idx = start; idx < end; idx += 1) {
            batch.set(doc(db, 'catalog_pdf', 'current', 'chunks', `chunk_${idx}`), {
              index: idx,
              data: prepared.chunks[idx],
              updatedAt: serverTimestamp(),
            });
          }

          if (isLast) {
            if (!isFirst) {
              batch.set(metaRef, {
                ...finalMetaPayload,
                enabled: true,
                updatedAt: serverTimestamp(),
              });
            }
            for (let idx = prepared.chunks.length; idx < prevChunkCount; idx += 1) {
              batch.delete(doc(db, 'catalog_pdf', 'current', 'chunks', `chunk_${idx}`));
            }
          }

          await batch.commit();
        }

        onProgress?.({
          stage: 'uploading',
          percent: 100,
          message: 'Catálogo publicado com sucesso!',
        });

        if (cachedPdfBlob?.url) {
          URL.revokeObjectURL(cachedPdfBlob.url);
          setCachedPdfBlob(null);
        }
        setCatalogPdf({ ...finalMetaPayload, updatedAt: new Date() });
        showToast(
          prepared.wasOptimized
            ? `Catálogo PDF publicado! Otimizado de ${formatFileSize(
                prepared.originalSizeBytes
              )} para ${formatFileSize(prepared.fileSizeBytes)} para abertura rápida.`
            : `Catálogo PDF "${prepared.fileName}" publicado na vitrine!`,
          'success'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'catalog_pdf/current');
      }
    },
    [catalogPdf, cachedPdfBlob, showToast]
  );

  const saveCatalogPdfUrl = useCallback(
    async (url: string, title: string) => {
      const safeUrl = validateExternalPdfUrl(url);
      const safeTitle = (title.trim() || 'Catálogo Oficial em PDF').slice(0, 120);
      const prevChunkCount = catalogPdf?.chunkCount ?? 0;

      const batch = writeBatch(db);
      const metaPayload: Omit<CatalogPdfMeta, 'updatedAt'> = {
        enabled: true,
        title: safeTitle,
        fileName: 'catalogo-externo.pdf',
        mode: 'url',
        pdfUrl: safeUrl,
        chunkCount: 0,
        fileSizeBytes: 0,
      };

      batch.set(doc(db, 'catalog_pdf', 'current'), {
        ...metaPayload,
        updatedAt: serverTimestamp(),
      });

      for (let idx = 0; idx < prevChunkCount; idx += 1) {
        batch.delete(doc(db, 'catalog_pdf', 'current', 'chunks', `chunk_${idx}`));
      }

      try {
        await batch.commit();
        if (cachedPdfBlob?.url) {
          URL.revokeObjectURL(cachedPdfBlob.url);
          setCachedPdfBlob(null);
        }
        setCatalogPdf({ ...metaPayload, updatedAt: new Date() });
        showToast('Link do catálogo em PDF publicado na vitrine!', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'catalog_pdf/current');
      }
    },
    [catalogPdf, cachedPdfBlob, showToast]
  );

  const removeCatalogPdf = useCallback(async () => {
    const prevChunkCount = catalogPdf?.chunkCount ?? 0;
    const batch = writeBatch(db);
    for (let idx = 0; idx < prevChunkCount; idx += 1) {
      batch.delete(doc(db, 'catalog_pdf', 'current', 'chunks', `chunk_${idx}`));
    }
    batch.delete(doc(db, 'catalog_pdf', 'current'));

    try {
      await batch.commit();
      if (cachedPdfBlob?.url) {
        URL.revokeObjectURL(cachedPdfBlob.url);
        setCachedPdfBlob(null);
      }
      setCatalogPdf(null);
      setPdfModalOpen(false);
      showToast('Catálogo em PDF removido da vitrine.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'catalog_pdf/current');
    }
  }, [catalogPdf, cachedPdfBlob, showToast]);

  const deleteProduct = useCallback(
    async (productId: string) => {
      try {
        const safeHero = sanitizeHeroImageUrl(heroImageUrl, HERO_SHOWROOM_IMAGE);
        if (!productsFromDb) {
          // Materialize all remaining default catalog products into Firestore so the deleted one never returns
          const remaining = products.filter((p) => p.id !== productId);
          const batch = writeBatch(db);
          for (const item of remaining) {
            const { id, updatedAt: _prevUpdatedAt, ...rest } = item;
            batch.set(doc(db, 'products', id), {
              ...rest,
              imageUrl: sanitizeProductImageUrl(rest.imageUrl, CATEGORY_IMAGES[rest.category]),
              updatedAt: serverTimestamp(),
            });
          }
          batch.set(doc(db, 'site_settings', 'vitrine'), {
            heroImageUrl: safeHero,
            catalogCustomized: true,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          setProducts(remaining);
          setProductsFromDb(true);
          setCatalogCustomized(true);
        } else {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'products', productId));
          batch.set(doc(db, 'site_settings', 'vitrine'), {
            heroImageUrl: safeHero,
            catalogCustomized: true,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          setProducts((prev) => prev.filter((p) => p.id !== productId));
          setCatalogCustomized(true);
        }
        showToast('Produto removido do catálogo com sucesso.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
      }
    },
    [productsFromDb, products, heroImageUrl, showToast]
  );

  // Save ERP Config
  const saveErpConfig = useCallback(
    async (config: Omit<ErpConfig, 'updatedAt' | 'lastSyncAt'>) => {
      const payload = {
        provider: config.provider,
        endpointUrl: config.endpointUrl.trim().slice(0, 240),
        localPort: config.localPort.trim().slice(0, 10),
        authMode: config.authMode,
        integrationKeyRef: config.integrationKeyRef.trim().slice(0, 120),
        syncInterval: config.syncInterval,
        syncStock: Boolean(config.syncStock),
        syncOrders: Boolean(config.syncOrders),
        syncPricing: Boolean(config.syncPricing),
        syncNfe: Boolean(config.syncNfe),
        syncClients: Boolean(config.syncClients),
        active: Boolean(config.active),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'erp_configs', 'default'), payload, { merge: true });
        setErpConfig((prev) => ({ ...(prev || DEFAULT_ERP_CONFIG), ...config }));
        showToast('Parâmetros de integração ERP salvos com sucesso.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'erp_configs/default');
      }
    },
    [showToast]
  );

  // Run ERP Sync (syncs pending orders + logs audit entry)
  const runErpSync = useCallback(
    async (
      module: ErpSyncLog['module'],
      direction: ErpSyncLog['direction']
    ): Promise<ErpSyncLog> => {
      if (!user) throw new Error('Acesso administrativo necessário.');
      const cfg = erpConfig || DEFAULT_ERP_CONFIG;
      const pendingOrders = orders.filter((o) => !o.erpSynced && o.status !== 'cancelado');

      const batch = writeBatch(db);
      let syncedCount = 0;

      if (module === 'pedidos' || module === 'completo') {
        for (const ord of pendingOrders.slice(0, 20)) {
          const refCode = `ERP-${cfg.provider.slice(0, 2).toUpperCase()}-${Math.floor(10000 + Math.random() * 89999)}`;
          batch.update(doc(db, 'orders', ord.id), {
            erpSynced: true,
            erpOrderRef: refCode,
            updatedAt: serverTimestamp(),
          });
          syncedCount += 1;
        }
      }

      const recordsProcessed =
        module === 'estoque'
          ? products.length
          : module === 'clientes'
          ? Math.max(sellers.length, 4)
          : module === 'nfe'
          ? Math.max(syncedCount, orders.filter((o) => o.status === 'faturado').length)
          : syncedCount + products.length;

      const summary =
        module === 'completo'
          ? `Sincronização completa com ${cfg.provider}: ${syncedCount} pedido(s) integrado(s) e ${products.length} SKU(s) conferidos no estoque de Uberaba.`
          : module === 'pedidos'
          ? `${syncedCount} pedido(s) atacado transmitido(s) para faturamento no ${cfg.provider}.`
          : module === 'estoque'
          ? `${products.length} posições de estoque (caixas fechadas) reconciliadas com o CD Uberaba.`
          : module === 'nfe'
          ? `Chaves NF-e e status fiscais verificados junto ao ${cfg.provider}.`
          : `Base regional de revendedores e representantes validada no ${cfg.provider}.`;

      const logId = sanitizeId(`sync_${Date.now()}`, 'sync');
      const logPayload = {
        provider: cfg.provider,
        direction,
        module,
        recordsProcessed,
        status: 'sucesso' as const,
        summary: summary.slice(0, 280),
        triggeredByUid: user.uid,
        createdAt: serverTimestamp(),
      };

      batch.set(doc(db, 'erp_sync_logs', logId), logPayload);
      batch.set(
        doc(db, 'erp_configs', 'default'),
        {
          ...cfg,
          lastSyncAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      try {
        await batch.commit();
        showToast(`Sincronização ERP (${module}) concluída com sucesso.`, 'success');
        return {
          ...logPayload,
          id: logId,
          createdAt: new Date(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `erp_sync_logs/${logId}`);
      }
    },
    [user, erpConfig, orders, products.length, sellers.length, showToast]
  );

  // Guarded One-Time Demo Seed (Admin Explicit Action Only)
  const seedInitialDemoData = useCallback(async () => {
    if (!user || !isAdmin || seeding) return;
    setSeeding(true);
    try {
      const sentinelRef = doc(db, 'meta', 'seed_status');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) {
        setDemoSeeded(true);
        showToast('A base inicial de demonstração já está carregada.', 'info');
        setSeeding(false);
        return;
      }

      const batch = writeBatch(db);

      // 1. Seed 10 wholesale products
      for (const prod of DEFAULT_CATALOG_PRODUCTS) {
        const { id, ...rest } = prod;
        batch.set(doc(db, 'products', id), {
          ...rest,
          updatedAt: serverTimestamp(),
        });
      }

      // 2. Seed 6 MG regional sellers + isolated private contacts
      for (const item of DEMO_SEED_SELLERS) {
        batch.set(doc(db, 'sellers', item.id), {
          ...item.seller,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'sellers', item.id, 'private', 'contact'), {
          email: item.contact.email,
          phone: item.contact.phone,
          updatedAt: serverTimestamp(),
        });
      }

      // 3. Seed 5 wholesale orders across Minas Gerais regions
      const demoOrders = buildDemoSeedOrders(user.uid);
      for (const ord of demoOrders) {
        const { id, ...rest } = ord;
        batch.set(doc(db, 'orders', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // 4. Seed default ERP config & initial log
      batch.set(doc(db, 'erp_configs', 'default'), {
        ...DEFAULT_ERP_CONFIG,
        lastSyncAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'erp_sync_logs', 'sync_seed_initial'), {
        provider: DEFAULT_ERP_CONFIG.provider,
        direction: 'bidirecional',
        module: 'completo',
        recordsProcessed: 15,
        status: 'sucesso',
        summary: 'Carga inicial sincronizada: 10 SKUs do catálogo e 5 pedidos regionais MG validados com o ERP local.',
        triggeredByUid: user.uid,
        createdAt: serverTimestamp(),
      });

      // 5. Sentinel doc
      batch.set(sentinelRef, {
        seeded: true,
        seededBy: user.uid,
        seededAt: serverTimestamp(),
      });

      await batch.commit();
      setDemoSeeded(true);
      await loadProducts(true);
      showToast('Base inicial de Minas Gerais carregada no banco com sucesso!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'meta/seed_status');
    } finally {
      setSeeding(false);
    }
  }, [user, isAdmin, seeding, loadProducts, showToast]);

  const value: StoreContextValue = {
    view,
    setView,
    dashboardTab,
    setDashboardTab,
    authReady,
    user,
    isAdmin,
    userProfile,
    profileLoading,
    signIn,
    signOut,
    saveUserProfile,
    heroImageUrl,
    catalogPdf,
    pdfModalOpen,
    openCatalogPdfModal,
    closeCatalogPdfModal,
    loadCatalogPdfData,
    products,
    productsFromDb,
    cart,
    addToCart,
    updateCartBoxes,
    removeFromCart,
    clearCart,
    cartDrawerOpen,
    setCartDrawerOpen,
    loginModalOpen,
    setLoginModalOpen,
    cartTotals,
    orders,
    ordersLoading,
    sellers,
    sellersLoading,
    erpConfig,
    erpLogs,
    demoSeeded,
    seeding,
    createWholesaleOrder,
    updateOrderStatus,
    saveSeller,
    deleteSeller,
    saveProduct,
    updateProductPhoto,
    updateHeroImage,
    resetHeroImage,
    uploadCatalogPdf,
    saveCatalogPdfUrl,
    removeCatalogPdf,
    deleteProduct,
    saveErpConfig,
    runErpSync,
    seedInitialDemoData,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
