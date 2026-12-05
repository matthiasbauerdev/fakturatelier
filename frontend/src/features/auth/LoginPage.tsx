import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLingui } from '@lingui/react/macro'
import { useAuth } from '@/shared/auth/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const { t } = useLingui()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t`Login fehlgeschlagen.`
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <img src="/logos/logo-3-wordmark.svg" alt="FAKTURatelier" className="mx-auto mb-2 h-12 w-auto" />
          <CardTitle>{t`Anmelden`}</CardTitle>
          <CardDescription>{t`Willkommen zurück bei FAKTURatelier`}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-2">
              <Label htmlFor="email">{t`E-Mail`}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t`Passwort`}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t`Anmelden...` : t`Anmelden`}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {t`Noch kein Konto?`}{' '}
              <Link to="/register" className="text-primary underline">
                {t`Registrieren`}
              </Link>
            </p>
          </form>
          <div className="mt-4 flex justify-center gap-4 text-xs text-muted-foreground">
            <Link to="/impressum" className="underline hover:text-foreground">
              {t`Impressum`}
            </Link>
            <Link to="/datenschutz" className="underline hover:text-foreground">
              {t`Datenschutz`}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
