import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/shared/auth/AuthContext'
import { ThemeProvider } from '@/shared/theme/ThemeContext'
import { ProtectedRoute } from '@/app/components/ProtectedRoute'
import { AppLayout } from '@/app/layout/AppLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { CustomersPage } from '@/features/customers/CustomersPage'
import { OffersPage } from '@/features/offers/OffersPage'
import { PublicOfferPage } from '@/features/offers/PublicOfferPage'
import { InvoicesPage } from '@/features/invoices/InvoicesPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { StatisticsPage } from '@/features/statistics/StatisticsPage'
import { TemplatesPage } from '@/features/templates/TemplatesPage'
import { ImpressumPage } from '@/features/legal/ImpressumPage'
import { DatenschutzPage } from '@/features/legal/DatenschutzPage'

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/impressum" element={<ImpressumPage />} />
        <Route path="/datenschutz" element={<DatenschutzPage />} />
        <Route path="/angebot/:token" element={<PublicOfferPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/statistics" element={<StatisticsPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ThemeProvider>
    </AuthProvider>
  )
}
