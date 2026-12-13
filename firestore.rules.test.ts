/**
 * Phase 0 Security Test Specification for HD Distribuidora Firestore Rules.
 * Verifies all "Dirty Dozen" adversarial payloads must resolve to PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: { uid: string; email: string; emailVerified: boolean; isAdmin?: boolean };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation on User Create',
    collectionPath: '/users/reseller_1',
    operation: 'create',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { uid: 'reseller_1', email: 'loja@exemplo.com.br', displayName: 'Loja', companyName: 'Loja Ltda', cnpj: '12.345.678/0001-90', phone: '34999990000', cep: '38010-000', city: 'Uberaba', region: 'Triângulo Mineiro e Alto Paranaíba', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Role Mutation on User Update',
    collectionPath: '/users/reseller_1',
    operation: 'update',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Order Create',
    collectionPath: '/orders/ord_shadow_1',
    operation: 'create',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { resellerUid: 'reseller_1', isApprovedBypass: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    collectionPath: '/users/reseller_a',
    operation: 'get',
    actor: { uid: 'reseller_b', email: 'outro@exemplo.com.br', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Seller Private PII Leak',
    collectionPath: '/sellers/seller_01/private/contact',
    operation: 'get',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified Admin Email Spoof',
    collectionPath: '/erp_configs/default',
    operation: 'get',
    actor: { uid: 'spoof_uid', email: 'camillasites@gmail.com', emailVerified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Identity Spoofing on Order Create',
    collectionPath: '/orders/ord_spoof_1',
    operation: 'create',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { resellerUid: 'victim_uid', status: 'aguardando_aprovacao', erpSynced: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Order Status Shortcutting',
    collectionPath: '/orders/ord_shortcut_1',
    operation: 'create',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { resellerUid: 'reseller_1', status: 'faturado', erpSynced: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Violation',
    collectionPath: '/orders/ord_delivered_1',
    operation: 'update',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { status: 'cancelado' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value Poisoning on Order Status Update',
    collectionPath: '/orders/ord_pending_1',
    operation: 'update',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { status: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'ID Poisoning with Invalid Chars',
    collectionPath: '/orders/invalid$id!with*badchars',
    operation: 'create',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { resellerUid: 'reseller_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp',
    collectionPath: '/orders/ord_time_1',
    operation: 'create',
    actor: { uid: 'reseller_1', email: 'loja@exemplo.com.br', emailVerified: true },
    payload: { resellerUid: 'reseller_1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
