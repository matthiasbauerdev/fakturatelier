import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLingui } from '@lingui/react/macro'
import { useAuth } from '@/shared/auth/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const { t } = useLingui()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    workspace_name: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t`Registrierung fehlgeschlagen.`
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
          <CardTitle>{t`Registrieren`}</CardTitle>
          <CardDescription>{t`Erstelle dein FAKTURatelier-Konto`}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-2">
              <Label htmlFor="workspace_name">{t`Workspace-Name`}</Label>
              <Input id="workspace_name" name="workspace_name" value={form.workspace_name} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">{t`Dein Name`}</Label>
              <Input id="name" name="name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t`E-Mail`}</Label>
              <Input id="email" name="email" type="email" value={form.email} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t`Passwort`}</Label>
              <Input id="password" name="password" type="password" value={form.password} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password_confirmation">{t`Passwort bestätigen`}</Label>
              <Input id="password_confirmation" name="password_confirmation" type="password" value={form.password_confirmation} onChange={handleChange} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t`Registrieren...` : t`Registrieren`}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {t`Bereits ein Konto?`}{' '}
              <Link to="/login" className="text-primary underline">
                {t`Anmelden`}
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
