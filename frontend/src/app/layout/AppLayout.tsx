import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ChartColumn, Users, FileText, Receipt, Settings, LogOut, Menu, LayoutTemplate } from 'lucide-react'
import { useAuth } from '@/shared/auth/AuthContext'
import { useLingui } from '@lingui/react/macro'
import { LanguageSwitcher } from '@/shared/i18n/LanguageSwitcher'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { ThemeSelector } from '@/shared/theme/ThemeSelector'
import { cn } from '@/lib/utils'

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const { workspace, logout } = useAuth()
  const navigate = useNavigate()
  const { t } = useLingui()

  const navItems = [
    { to: '/dashboard', label: t`Dashboard`, icon: LayoutDashboard },
    { to: '/statistics', label: t`Statistik`, icon: ChartColumn },
    { to: '/customers', label: t`Kunden`, icon: Users },
    { to: '/offers', label: t`Angebote`, icon: FileText },
    { to: '/invoices', label: t`Rechnungen`, icon: Receipt },
    { to: '/templates', label: t`Vorlagen`, icon: LayoutTemplate },
    { to: '/settings', label: t`Einstellungen`, icon: Settings },
  ]

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-3 border-b px-4">
        <img src="/logos/logo-4-atelier.svg" alt="FAKTURatelier" className="h-10 w-10 m-2 shrink-0" />
        <h1 className="truncate text-lg font-semibold">{workspace?.name ?? 'FAKTURatelier'}</h1>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t p-4">
        <Button variant="ghost" className="w-full justify-start gap-3" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          {t`Abmelden`}
        </Button>
        <div className="mt-3 flex justify-center gap-3 text-xs text-muted-foreground">
          <Link to="/impressum" onClick={onNavigate} className="underline hover:text-foreground">
            {t`Impressum`}
          </Link>
          <Link to="/datenschutz" onClick={onNavigate} className="underline hover:text-foreground">
            {t`Datenschutz`}
          </Link>
        </div>
      </div>
    </div>
  )
}

export function AppLayout() {
  return (
    <div className="flex h-screen bg-background">
      <aside className="hidden w-64 border-r bg-card md:block">
        <NavContent />
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b px-4">
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger render={<Button variant="ghost" size="icon" />}>
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <NavContent onNavigate={() => {}} />
              </SheetContent>
            </Sheet>
          </div>
          <div className="hidden md:block" />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSelector />
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
