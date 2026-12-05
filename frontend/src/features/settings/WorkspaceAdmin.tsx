import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import { useAuth } from '@/shared/auth/AuthContext'
import type { WorkspaceMember } from '@/shared/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'

type MemberRole = 'owner' | 'member'

function apiError(err: unknown, fallback: string) {
  const error = err as {
    response?: { data?: { message?: string; errors?: Record<string, string[]> } }
    message?: string
  }
  const firstError = error.response?.data?.errors
    ? Object.values(error.response.data.errors).flat()[0]
    : undefined
  return firstError ?? error.response?.data?.message ?? error.message ?? fallback
}

export function WorkspaceAdmin() {
  const { user, workspace, refreshUser, switchWorkspace } = useAuth()
  const queryClient = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [workspaceName, setWorkspaceName] = useState('')
  const [memberEmail, setMemberEmail] = useState('')
  const [memberRole, setMemberRole] = useState<MemberRole>('member')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const role = user?.workspaces?.find((item) => item.id === workspace?.id)?.pivot?.role ?? null
  const isOwner = role === 'owner'
  const workspaces = user?.workspaces ?? []

  const { data: members } = useQuery<WorkspaceMember[]>({
    queryKey: ['workspace-members'],
    queryFn: async () => (await api.get('/workspace/members')).data,
  })

  const createWorkspace = useMutation({
    mutationFn: async () => api.post('/workspaces', { name: workspaceName }),
    onSuccess: async () => {
      setCreateOpen(false)
      setWorkspaceName('')
      await refreshUser()
      queryClient.clear()
    },
    onError: (err) => setError(apiError(err, 'Workspace konnte nicht erstellt werden.')),
  })

  const addMember = useMutation({
    mutationFn: async () => api.post('/workspace/members', { email: memberEmail, role: memberRole }),
    onSuccess: async () => {
      setMemberEmail('')
      setMemberRole('member')
      setMessage('Benutzer hinzugefügt.')
      setError('')
      await queryClient.invalidateQueries({ queryKey: ['workspace-members'] })
    },
    onError: (err) => {
      setMessage('')
      setError(apiError(err, 'Benutzer konnte nicht hinzugefügt werden.'))
    },
  })

  const updateRole = useMutation({
    mutationFn: async ({ id, role: nextRole }: { id: number; role: MemberRole }) =>
      api.patch(`/workspace/members/${id}`, { role: nextRole }),
    onSuccess: async () => {
      setError('')
      await queryClient.invalidateQueries({ queryKey: ['workspace-members'] })
    },
    onError: (err) => setError(apiError(err, 'Rolle konnte nicht geändert werden.')),
  })

  const removeMember = useMutation({
    mutationFn: async (id: number) => api.delete(`/workspace/members/${id}`),
    onSuccess: async () => {
      setMessage('Benutzer entfernt.')
      setError('')
      await queryClient.invalidateQueries({ queryKey: ['workspace-members'] })
    },
    onError: (err) => {
      setMessage('')
      setError(apiError(err, 'Benutzer konnte nicht entfernt werden.'))
    },
  })

  const handleSwitch = async (workspaceId: number) => {
    setError('')
    try {
      await switchWorkspace(workspaceId)
    } catch (err) {
      setError(apiError(err, 'Workspacewechsel fehlgeschlagen.'))
    }
  }

  const handleCreateWorkspace = (event: React.FormEvent) => {
    event.preventDefault()
    createWorkspace.mutate()
  }

  const handleAddMember = (event: React.FormEvent) => {
    event.preventDefault()
    addMember.mutate()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Workspaces</CardTitle>
          <CardDescription>Lege weitere Arbeitsbereiche an und wechsle zwischen ihnen.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {message && <p className="text-sm text-muted-foreground">{message}</p>}
          <div className="space-y-2">
            {workspaces.map((item) => {
              const isCurrent = item.id === workspace?.id
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.pivot?.role === 'owner' ? 'Owner' : 'Member'}</p>
                  </div>
                  {isCurrent ? (
                    <Badge>Aktuell</Badge>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => handleSwitch(item.id)}>
                      Wechseln
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger render={<Button />}>
              <Plus className="mr-2 h-4 w-4" />
              Neuer Workspace
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Neuer Workspace</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateWorkspace} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="workspace-name">Name</Label>
                  <Input
                    id="workspace-name"
                    value={workspaceName}
                    onChange={(event) => setWorkspaceName(event.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={createWorkspace.isPending}>
                  {createWorkspace.isPending ? 'Erstellen...' : 'Erstellen'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Benutzerverwaltung</CardTitle>
          <CardDescription>Verwalte die Mitglieder des aktuellen Workspaces.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isOwner && (
            <p className="text-sm text-muted-foreground">Nur Owner können Mitglieder hinzufügen, Rollen ändern oder entfernen.</p>
          )}

          {isOwner && (
            <form onSubmit={handleAddMember} className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
              <div className="space-y-2">
                <Label htmlFor="member-email">E-Mail</Label>
                <Input
                  id="member-email"
                  type="email"
                  value={memberEmail}
                  onChange={(event) => setMemberEmail(event.target.value)}
                  placeholder="benutzer@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Rolle</Label>
                <Select value={memberRole} onValueChange={(value) => setMemberRole((value ?? 'member') as MemberRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="owner">Owner</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={addMember.isPending}>
                  <Plus className="mr-2 h-4 w-4" />
                  Hinzufügen
                </Button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {members?.map((member) => {
              const memberRoleValue = (member.pivot?.role ?? 'member') as MemberRole
              const isSelf = member.id === user?.id
              return (
                <div key={member.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{member.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isOwner && !isSelf ? (
                      <Select
                        value={memberRoleValue}
                        onValueChange={(value) => updateRole.mutate({ id: member.id, role: (value ?? 'member') as MemberRole })}
                      >
                        <SelectTrigger className="h-8 w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="owner">Owner</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="secondary">{memberRoleValue === 'owner' ? 'Owner' : 'Member'}</Badge>
                    )}
                    {isOwner && !isSelf && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeMember.mutate(member.id)}
                        disabled={removeMember.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
            {members?.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine Mitglieder gefunden.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
