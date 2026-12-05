import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import { useAuth } from '@/shared/auth/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Upload, Save } from 'lucide-react'
import { ThemeSelector } from '@/shared/theme/ThemeSelector'
import { useTheme, type ColorTheme, type ThemeMode } from '@/shared/theme/ThemeContext'
import { WorkspaceAdmin } from './WorkspaceAdmin'
import { CatalogAdmin } from './CatalogAdmin'

const colorThemeLabels: Record<ColorTheme, string> = {
  default: 'Standard',
  blue: 'Blau',
  green: 'Grün',
  purple: 'Lila',
  orange: 'Orange',
}

const modeLabels: Record<ThemeMode, string> = {
  light: 'Hell',
  dark: 'Dunkel',
  system: 'System',
}

export function SettingsPage() {
  const { user, workspace, refreshUser } = useAuth()
  const { mode, colorTheme } = useTheme()
  const queryClient = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [workspaceForm, setWorkspaceForm] = useState({
    name: workspace?.name ?? '',
    address: workspace?.address ?? '',
    vat_id: workspace?.vat_id ?? '',
    phone: workspace?.phone ?? '',
    email: workspace?.email ?? '',
    youtrack_url: workspace?.youtrack_url ?? '',
    youtrack_token: workspace?.youtrack_token ?? '',
  })

  const importMutation = useMutation({
    mutationFn: async (selectedFile: File) => {
      const formData = new FormData()
      formData.append('file', selectedFile)
      return api.post('/import/excel', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: (res) => {
      setImportMessage(res.data.message)
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      queryClient.invalidateQueries({ queryKey: ['offers'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setFile(null)
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Import fehlgeschlagen.'
      setImportMessage(message)
    },
  })

  const updateWorkspaceMutation = useMutation({
    mutationFn: async (data: typeof workspaceForm) => api.put('/workspace', data),
    onSuccess: async () => {
      await refreshUser()
      queryClient.invalidateQueries({ queryKey: ['user'] })
    },
  })

  const uploadLogoMutation = useMutation({
    mutationFn: async (selectedFile: File) => {
      const formData = new FormData()
      formData.append('logo', selectedFile)
      return api.post('/workspace/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: async () => {
      await refreshUser()
      queryClient.invalidateQueries({ queryKey: ['user'] })
      setLogoFile(null)
    },
  })

  const handleImport = () => {
    if (!file) return
    importMutation.mutate(file)
  }

  const handleWorkspaceSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateWorkspaceMutation.mutate(workspaceForm)
  }

  const handleLogoUpload = () => {
    if (!logoFile) return
    uploadLogoMutation.mutate(logoFile)
  }

  const logoUrl = workspace?.logo_path ? `${import.meta.env.VITE_API_URL?.replace('/api', '')}/storage/${workspace.logo_path}` : null

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Einstellungen</h1>
      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><span className="font-medium">Name:</span> {user?.name}</p>
          <p><span className="font-medium">E-Mail:</span> {user?.email}</p>
        </CardContent>
      </Card>

      <WorkspaceAdmin />

      <CatalogAdmin />

      <Card>
        <CardHeader>
          <CardTitle>Darstellung</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            <p>Farbschema: {colorThemeLabels[colorTheme]}</p>
            <p>Helligkeit: {modeLabels[mode]}</p>
          </div>
          <ThemeSelector />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workspace-Firmendaten</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleWorkspaceSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ws-name">Name</Label>
                <Input id="ws-name" value={workspaceForm.name} onChange={(e) => setWorkspaceForm({ ...workspaceForm, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-vat">USt-IdNr.</Label>
                <Input id="ws-vat" value={workspaceForm.vat_id} onChange={(e) => setWorkspaceForm({ ...workspaceForm, vat_id: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-phone">Telefon</Label>
                <Input id="ws-phone" value={workspaceForm.phone} onChange={(e) => setWorkspaceForm({ ...workspaceForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-email">E-Mail</Label>
                <Input id="ws-email" type="email" value={workspaceForm.email} onChange={(e) => setWorkspaceForm({ ...workspaceForm, email: e.target.value })} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="ws-address">Anschrift</Label>
                <Textarea id="ws-address" value={workspaceForm.address} onChange={(e) => setWorkspaceForm({ ...workspaceForm, address: e.target.value })} rows={3} />
              </div>
            </div>
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-sm font-semibold">YouTrack</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="ws-youtrack-url">YouTrack-URL</Label>
                  <Input id="ws-youtrack-url" type="url" value={workspaceForm.youtrack_url} onChange={(e) => setWorkspaceForm({ ...workspaceForm, youtrack_url: e.target.value })} placeholder="https://ihre-firma.youtrack.cloud" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ws-youtrack-token">API-Token</Label>
                  <Input id="ws-youtrack-token" type="password" value={workspaceForm.youtrack_token} onChange={(e) => setWorkspaceForm({ ...workspaceForm, youtrack_token: e.target.value })} placeholder="perm:..." />
                </div>
              </div>
            </div>
            <Button type="submit" disabled={updateWorkspaceMutation.isPending}>
              <Save className="mr-2 h-4 w-4" />
              {updateWorkspaceMutation.isPending ? 'Speichern...' : 'Speichern'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {logoUrl && (
            <div className="rounded border p-4 inline-block">
              <img src={logoUrl} alt="Workspace Logo" className="max-h-24" />
            </div>
          )}
          <div className="flex items-end gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="logo-file">Logo auswählen</Label>
              <Input
                id="logo-file"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button onClick={handleLogoUpload} disabled={!logoFile || uploadLogoMutation.isPending}>
              <Upload className="mr-2 h-4 w-4" />
              {uploadLogoMutation.isPending ? 'Hochladen...' : 'Hochladen'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Excel-Import</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Importiere Kunden, Angebote und Rechnungen aus einer XLSX-Datei. Vorhandene Einträge werden anhand der Nummern aktualisiert.
          </p>
          <div className="flex items-end gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="excel-file">Datei auswählen</Label>
              <Input
                id="excel-file"
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button onClick={handleImport} disabled={!file || importMutation.isPending}>
              <Upload className="mr-2 h-4 w-4" />
              {importMutation.isPending ? 'Importiere...' : 'Importieren'}
            </Button>
          </div>
          {importMessage && <p className="text-sm text-muted-foreground">{importMessage}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
