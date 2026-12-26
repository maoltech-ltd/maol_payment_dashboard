export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }

export interface StaffUser {
  id: number; email: string; name: string; status: "active" | "disabled"; roleId: number; roleKey: string; roleName: string;
  mustChangePassword: boolean; lastLoginAt: string | null; createdBy: string; createdAt: string; editable?: boolean;
}
export interface Session { user: StaffUser; permissions: string[]; isSuperAdmin: boolean }

export interface Totals {
  count: number; completed: number; failed: number; pending: number; moneyIn: number; moneyOut: number; fees: number;
  failedAmount: number; pendingAmount: number; successRate: number | null;
}
export interface Breakdown { key: string; count: number; completed: number; failed: number; amount: number; successRate: number | null }
export interface Range { from: string; to: string; bucket: "hour" | "day" }
export interface Overview {
  range: Range; currency: string; currencies: { currency: string; count: number }[] | null; totals: Totals; previous: Totals;
  series: { bucket: string; moneyIn: number; moneyOut: number; completed: number; failed: number }[];
  byProvider: Breakdown[]; byType: Breakdown[]; byService: Breakdown[]; byStatus: Breakdown[];
  stalePending: { count: number; amount: number; oldest: string | null }; recentFailures?: Transaction[];
}
export interface Transaction {
  id: number; reference: string; userId: string; amount: number; fee: number; totalAmount: number; currency: string; description: string;
  status: string; type: string; direction: string; metadata: Record<string, unknown> | null; paymentMethod: string; paymentProvider: string;
  serviceClientId: string; ipAddress: string; recipientName: string; recipientAccount: string; recipientBank: string;
  preBalance: string; postBalance: string; createdAt: string; updatedAt: string;
}
export interface Webhook {
  id: number; provider: string; event: string; reference: string; status: string; amount: number; currency: string; createdAt: string;
  payload?: Record<string, unknown>;
}
export interface App {
  clientId: string; name: string; registered: boolean; status: string; partner: boolean; currency: string; mainBalance: number; publicKey: string;
  defaultProvider: string; effectiveProvider: string; customers: number; payments: number; failed: number; volume: number;
  lastPaymentAt: string | null; messages: number; createdAt: string | null;
}
export interface MessagingApp { app: string; hasKey: boolean; messages: number; failed: number; requests: number; lastAt: string | null }
export interface Credentials { clientId: string; publicKey: string; secretKey: string }
export interface Role {
  id: number; key: string; name: string; description: string; permissions: string[]; system: boolean; staffCount: number; assignable: boolean;
}
export interface Permission { key: string; group: string; label: string; description: string }
