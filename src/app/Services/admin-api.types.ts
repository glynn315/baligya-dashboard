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

export type TenantStatus = 'pending' | 'verified' | 'suspended' | 'rejected';

export interface SubscriptionPlan {
  id: number;
  name: string;
  display_name: string;
  price: number;
  billing_cycle: 'monthly' | 'yearly';
  max_employees: number;
  max_products: number;
  features: string[] | null;
  is_active: boolean;
}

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
