'use client'

import { useEffect, useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { Search, Plus, LogOut, Download, Building2, Mail, Phone, Calendar, StickyNote, Users, User as UserIcon, Trash2, Pencil, Briefcase } from 'lucide-react'

const TOKEN_KEY = 'crm_session'

function loadSession() {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null') } catch { return null }
}
function saveSession(s) { localStorage.setItem(TOKEN_KEY, JSON.stringify(s)) }
function clearSession() { localStorage.removeItem(TOKEN_KEY) }

async function api(path, opts = {}, token) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`/api${path}`, { ...opts, headers })
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) {
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Request failed')
    return data
  }
  if (!res.ok) throw new Error('Request failed')
  return res
}

// ============ AUTH SCREEN ============
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('rep')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const path = mode === 'signup' ? '/auth/signup' : '/auth/signin'
      const body = mode === 'signup' ? { email, password, full_name: fullName, role } : { email, password }
      const data = await api(path, { method: 'POST', body: JSON.stringify(body) })
      const sess = { token: data.session.access_token, user: data.user, profile: data.profile }
      saveSession(sess)
      onAuth(sess)
      toast.success(mode === 'signup' ? 'Account created!' : 'Welcome back!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 shadow-lg shadow-indigo-200 mb-4">
            <Briefcase className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">SalesHub CRM</h1>
          <p className="text-sm text-slate-500 mt-1">Manage leads. Close deals. Grow together.</p>
        </div>
        <Card className="border-slate-200 shadow-xl shadow-slate-200/40">
          <CardHeader className="pb-4">
            <CardTitle>{mode === 'signup' ? 'Create your account' : 'Sign in'}</CardTitle>
            <CardDescription>{mode === 'signup' ? 'Join your sales team' : 'Welcome back to SalesHub'}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="role">Role</Label>
                    <Select value={role} onValueChange={setRole}>
                      <SelectTrigger id="role"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rep">Sales Rep</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" minLength={6} required />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
                {loading ? 'Please wait...' : mode === 'signup' ? 'Create account' : 'Sign in'}
              </Button>
            </form>
            <div className="text-center mt-4 text-sm text-slate-600">
              {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}
              <button type="button" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')} className="ml-2 text-indigo-600 hover:text-indigo-800 font-medium">
                {mode === 'signup' ? 'Sign in' : 'Sign up'}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ============ LEAD FORM ============
function LeadForm({ initial, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name || '')
  const [email, setEmail] = useState(initial?.email || '')
  const [phone, setPhone] = useState(initial?.phone || '')
  const [company, setCompany] = useState(initial?.company || '')
  const [followUp, setFollowUp] = useState(initial?.follow_up_date || '')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await onSave({ name, email, phone, company, follow_up_date: followUp || null })
    } finally {
      setLoading(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label>Name *</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Phone</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Company</Label>
        <Input value={company} onChange={(e) => setCompany(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Follow-up date</Label>
        <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700">
          {loading ? 'Saving...' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  )
}

// ============ NOTES PANEL ============
function NotesPanel({ lead, token }) {
  const [notes, setNotes] = useState([])
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await api(`/leads/${lead.id}/notes`, {}, token)
      setNotes(d.notes)
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }, [lead.id, token])

  useEffect(() => { load() }, [load])

  const add = async (e) => {
    e.preventDefault()
    if (!body.trim()) return
    setPosting(true)
    try {
      await api(`/leads/${lead.id}/notes`, { method: 'POST', body: JSON.stringify({ body }) }, token)
      setBody('')
      await load()
      toast.success('Note added')
    } catch (e) { toast.error(e.message) } finally { setPosting(false) }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={add} className="space-y-2">
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a note about this contact..." rows={3} />
        <Button type="submit" size="sm" disabled={posting || !body.trim()} className="bg-indigo-600 hover:bg-indigo-700">
          <StickyNote className="w-4 h-4 mr-1" /> {posting ? 'Adding...' : 'Add note'}
        </Button>
      </form>
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {loading ? (
          <p className="text-sm text-slate-400">Loading...</p>
        ) : notes.length === 0 ? (
          <p className="text-sm text-slate-400 italic">No notes yet.</p>
        ) : notes.map((n) => (
          <div key={n.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{n.body}</p>
            <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
              <span>{n.author?.email || 'You'}</span>
              <span>{new Date(n.created_at).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============ LEAD CARD ============
function LeadCard({ lead, isManager, onEdit, onDelete, onOpenNotes }) {
  const due = lead.follow_up_date ? new Date(lead.follow_up_date) : null
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const overdue = due && due < today
  const upcoming = due && !overdue && (due - today) / 86400000 <= 7

  return (
    <Card className="hover:shadow-md transition-shadow border-slate-200">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-slate-900 truncate">{lead.name}</h3>
              {lead.company && (
                <Badge variant="secondary" className="font-normal">
                  <Building2 className="w-3 h-3 mr-1" />{lead.company}
                </Badge>
              )}
              {isManager && lead.owner && (
                <Badge variant="outline" className="font-normal text-xs">
                  <UserIcon className="w-3 h-3 mr-1" />{lead.owner.full_name || lead.owner.email}
                </Badge>
              )}
            </div>
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              {lead.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-400" />{lead.email}</div>}
              {lead.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400" />{lead.phone}</div>}
              {due && (
                <div className={`flex items-center gap-2 ${overdue ? 'text-red-600' : upcoming ? 'text-amber-600' : ''}`}>
                  <Calendar className="w-3.5 h-3.5" />
                  Follow up: {due.toLocaleDateString()}
                  {overdue && <Badge variant="destructive" className="ml-1 text-[10px] py-0">Overdue</Badge>}
                  {upcoming && <Badge className="ml-1 text-[10px] py-0 bg-amber-500">Soon</Badge>}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Button size="icon" variant="ghost" onClick={() => onOpenNotes(lead)} title="Notes"><StickyNote className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => onEdit(lead)} title="Edit"><Pencil className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => onDelete(lead)} title="Delete" className="text-red-600 hover:text-red-700 hover:bg-red-50"><Trash2 className="w-4 h-4" /></Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============ DASHBOARD ============
function Dashboard({ session, onSignOut }) {
  const { token, profile } = session
  const isManager = profile?.role === 'manager'
  const [leads, setLeads] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [notesLead, setNotesLead] = useState(null)

  const loadLeads = useCallback(async () => {
    setLoading(true)
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : ''
      const d = await api(`/leads${qs}`, {}, token)
      setLeads(d.leads)
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }, [search, token])

  useEffect(() => {
    const t = setTimeout(loadLeads, 250)
    return () => clearTimeout(t)
  }, [loadLeads])

  const create = async (data) => {
    try {
      await api('/leads', { method: 'POST', body: JSON.stringify(data) }, token)
      toast.success('Lead added')
      setAddOpen(false)
      loadLeads()
    } catch (e) { toast.error(e.message) }
  }
  const update = async (data) => {
    try {
      await api(`/leads/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) }, token)
      toast.success('Lead updated')
      setEditing(null)
      loadLeads()
    } catch (e) { toast.error(e.message) }
  }
  const remove = async (lead) => {
    if (!confirm(`Delete "${lead.name}"?`)) return
    try {
      await api(`/leads/${lead.id}`, { method: 'DELETE' }, token)
      toast.success('Deleted')
      loadLeads()
    } catch (e) { toast.error(e.message) }
  }
  const exportCsv = async () => {
    try {
      const res = await fetch('/api/admin/export', { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
      toast.success('CSV exported')
    } catch (e) { toast.error(e.message) }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center shadow-md shadow-indigo-200">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900">SalesHub</h1>
              <p className="text-xs text-slate-500">{isManager ? 'Manager Console' : 'Sales Dashboard'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-700">{profile?.full_name || profile?.email}</p>
              <Badge variant={isManager ? 'default' : 'secondary'} className={isManager ? 'bg-indigo-600' : ''}>
                {isManager ? 'Manager' : 'Sales Rep'}
              </Badge>
            </div>
            <Button variant="ghost" size="icon" onClick={onSignOut} title="Sign out">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Total leads</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{leads.length}</p>
                </div>
                <Users className="w-8 h-8 text-indigo-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Follow-ups due</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">
                    {leads.filter((l) => {
                      if (!l.follow_up_date) return false
                      const t = new Date(); t.setHours(0,0,0,0)
                      const d = new Date(l.follow_up_date)
                      return (d - t) / 86400000 <= 7
                    }).length}
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Overdue</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {leads.filter((l) => {
                      if (!l.follow_up_date) return false
                      const t = new Date(); t.setHours(0,0,0,0)
                      return new Date(l.follow_up_date) < t
                    }).length}
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or company..." className="pl-9 bg-white" />
          </div>
          {isManager && (
            <Button onClick={exportCsv} variant="outline">
              <Download className="w-4 h-4 mr-2" /> Export CSV
            </Button>
          )}
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-indigo-600 hover:bg-indigo-700">
                <Plus className="w-4 h-4 mr-2" /> Add lead
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add new lead</DialogTitle>
                <DialogDescription>Enter contact details for your new lead.</DialogDescription>
              </DialogHeader>
              <LeadForm onSave={create} onCancel={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Lead list */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Loading...</div>
        ) : leads.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 mb-4">{search ? 'No leads match your search.' : 'No leads yet. Add your first one!'}</p>
              {!search && (
                <Button onClick={() => setAddOpen(true)} className="bg-indigo-600 hover:bg-indigo-700">
                  <Plus className="w-4 h-4 mr-2" /> Add lead
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                isManager={isManager}
                onEdit={setEditing}
                onDelete={remove}
                onOpenNotes={setNotesLead}
              />
            ))}
          </div>
        )}
      </main>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit lead</DialogTitle>
          </DialogHeader>
          {editing && <LeadForm initial={editing} onSave={update} onCancel={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>

      {/* Notes dialog */}
      <Dialog open={!!notesLead} onOpenChange={(o) => !o && setNotesLead(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{notesLead?.name}</DialogTitle>
            <DialogDescription>
              {[notesLead?.company, notesLead?.email].filter(Boolean).join(' · ')}
            </DialogDescription>
          </DialogHeader>
          {notesLead && <NotesPanel lead={notesLead} token={token} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============ ROOT ============
function App() {
  const [session, setSession] = useState(null)
  const [booted, setBooted] = useState(false)

  useEffect(() => {
    const s = loadSession()
    if (s?.token) {
      // verify token still valid
      api('/me', {}, s.token).then((d) => {
        setSession({ ...s, profile: d.profile, user: d.user })
      }).catch(() => clearSession()).finally(() => setBooted(true))
    } else setBooted(true)
  }, [])

  const signOut = () => { clearSession(); setSession(null); toast.success('Signed out') }

  if (!booted) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>
  if (!session) return <AuthScreen onAuth={setSession} />
  return <Dashboard session={session} onSignOut={signOut} />
}

export default App
