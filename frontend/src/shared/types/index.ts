export interface User {
  id: number
  name: string
  email: string
  workspaces?: Workspace[]
}

export interface Workspace {
  id: number
  name: string
  settings?: Record<string, unknown> | null
  address?: string | null
  vat_id?: string | null
  phone?: string | null
  email?: string | null
  logo_path?: string | null
  youtrack_url?: string | null
  youtrack_token?: string | null
  pivot?: { role?: string }
}

export interface WorkspaceMember extends User {
  pivot?: { role?: string }
}

export interface CustomerRate {
  label: string
  rate: string | number
}

export interface Customer {
  id: number
  workspace_id: number
  kundennummer: string
  name: string
  contact?: string | null
  notes?: string | null
  hourly_rate: string
  tiered_rates?: CustomerRate[] | null
}

export interface YouTrackTicket {
  id: string
  idReadable: string
  summary: string
  spentTimeHours: number
}

export type TemplateAppliesTo = 'offer' | 'invoice' | 'both'
export type TemplateFieldType = 'text' | 'textarea' | 'date' | 'number'

export interface TemplateField {
  key: string
  label: string
  type: TemplateFieldType
}

export interface TemplateLayoutBlock {
  id: string
  type: 'image' | 'company' | 'title' | 'meta' | 'customer' | 'items' | 'custom_fields' | 'text'
  x: number
  y: number
  w: number
  h: number
  source?: 'logo' | 'header' | 'footer'
  content?: string
}

export interface DocumentTemplate {
  id: number
  workspace_id: number
  name: string
  applies_to: TemplateAppliesTo
  is_default: boolean
  fields: TemplateField[] | null
  layout: TemplateLayoutBlock[] | null
  logo_path: string | null
  header_image_path: string | null
  footer_image_path: string | null
}

export interface DocumentItem {
  id: number
  workspace_id: number
  documentable_type: string
  documentable_id: number
  description: string
  quantity: string
  unit_price: string
  amount: string
}

export type OfferStatus = 'draft' | 'verschickt' | 'angenommen' | 'abgelehnt' | 'storniert'

export interface Offer {
  id: number
  workspace_id: number
  customer_id: number
  number: string
  date: string
  period?: string | null
  hourly_rate: string
  hours: string
  amount: string
  status: OfferStatus
  public_token?: string | null
  document_template_id?: number | null
  custom_fields?: Record<string, string> | null
  customer?: Customer
  items?: DocumentItem[]
  documentTemplate?: DocumentTemplate | null
}

export type InvoiceStatus = 'vorbereitet' | 'verschickt' | 'bezahlt' | 'storniert'

export interface InvoicePayment {
  id: number
  invoice_id: number
  date: string
  amount: string
  note?: string | null
}

export interface Invoice {
  id: number
  workspace_id: number
  customer_id: number
  offer_id?: number | null
  number: string
  date: string
  due_date?: string | null
  paid_at?: string | null
  hourly_rate: string
  hours: string
  amount: string
  status: InvoiceStatus
  storno_of_id?: number | null
  storno_reason?: string | null
  document_template_id?: number | null
  custom_fields?: Record<string, string> | null
  customer?: Customer
  offer?: Offer | null
  items?: DocumentItem[]
  payments?: InvoicePayment[]
  stornoOf?: Invoice | null
  documentTemplate?: DocumentTemplate | null
}

export interface CatalogItem {
  id: number
  workspace_id: number
  description: string
  unit?: string | null
  unit_price: string
}

export interface TextTemplate {
  id: number
  workspace_id: number
  name: string
  content: string
}

export interface ReceivableItem {
  id: number
  number: string
  date: string
  due_date: string
  amount: number
  paid_amount: number
  remaining: number
  overdue_days: number
  customer_name?: string | null
  customer_kundennummer?: string | null
}

export interface DashboardSummary {
  offers: Record<string, { count: number; total: string }>
  invoices: Record<string, { count: number; total: string }>
  receivables: {
    total: number
    count: number
    items: ReceivableItem[]
  }
}

export interface StatusAggregate {
  count: number
  total: number | string
}

export interface MonthlyStat {
  month: string
  offersCount: number
  offersAmount: number | string
  invoicesCount: number
  invoicesAmount: number | string
  paidCount: number
  paidAmount: number | string
}

export interface TopCustomerStat {
  id: number
  kundennummer: string
  name: string
  offersCount: number
  offersAmount: number | string
  invoicesCount: number
  invoicesAmount: number | string
  paidAmount: number | string
  hours: number | string
}

export interface StatisticsSummary {
  customers: number
  offers: { count: number; amount: number | string }
  invoices: {
    count: number
    amount: number | string
    paidAmount: number | string
    outstandingAmount: number | string
    hours: number | string
  }
  activeCustomers: number
  conversion: { accepted: number; total: number; rate: number | string }
  receivables: { openCount: number; openAmount: number | string }
  offerStatuses: Record<string, StatusAggregate>
  invoiceStatuses: Record<string, StatusAggregate>
}

export interface StatisticsResponse {
  range: { months: number; from: string; to: string }
  summary: StatisticsSummary
  monthly: MonthlyStat[]
  topCustomers: TopCustomerStat[]
}
