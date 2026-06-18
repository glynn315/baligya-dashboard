// Response envelope types matching Laravel ApiResponse trait

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
  links?: PaginationLinks;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
  path: string;
}

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

// Domain types from Laravel resources

export type UserRole = 'super_admin' | 'owner' | 'manager' | 'cashier';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active?: boolean;
}

/** Shape of data inside the /auth/login success envelope. */
export interface LoginData {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: AdminUser;
}

export type TenantStatus = 'pending' | 'verified' | 'suspended' | 'rejected';

export interface SubscriptionPlan {
  id: number;
  name: string;
  display_name: string;
  price: number;
  billing_cycle: 'monthly' | 'yearly';
  max_employees: number;
  max_products: number;
  // Historically stored either as a list of feature strings or as a
  // {feature: enabled} flag map (seeded plans use the latter).
  features: string[] | Record<string, boolean> | null;
  is_active: boolean;
}

/** Payload to create a new subscription plan (POST /admin/plans). */
export interface CreatePlanPayload {
  name: string;
  display_name: string;
  price: number;
  billing_cycle: 'monthly' | 'yearly';
  max_employees: number;
  max_products: number;
  features?: string[] | null;
}

/** Partial update for an existing plan (PUT /admin/plans/{id}). `name` is immutable. */
export type UpdatePlanPayload = Partial<Omit<CreatePlanPayload, 'name'>> & {
  is_active?: boolean;
};

/** A module in the global registry (GET /admin/modules). */
export interface Module {
  module_id: number;
  name: string;
  display_name: string;
  description: string | null;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateModulePayload {
  name: string;
  display_name: string;
  description?: string | null;
  icon?: string | null;
  is_active?: boolean;
  sort_order?: number;
}

export type UpdateModulePayload = Partial<Omit<CreateModulePayload, 'name'>>;

export interface Tenant {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  status: TenantStatus;
  is_verified: boolean;
  modules: string[];
  subscription_plan: SubscriptionPlan | null;
  subscription_ends_at: string | null;
  has_active_subscription: boolean;
  created_at: string;
}

export type InvoiceStatus = 'pending' | 'submitted' | 'paid' | 'cancelled' | 'expired';

export interface Invoice {
  id: number;
  invoice_number: string;
  amount: number;
  billing_cycle: 'monthly' | 'yearly';
  status: InvoiceStatus;
  payment_method: string | null;
  gcash_number: string | null;
  reference_number: string | null;
  due_at: string | null;
  paid_at: string | null;
  notes: string | null;
  subscription_plan: SubscriptionPlan | null;
  created_at: string;
  updated_at: string;
}
