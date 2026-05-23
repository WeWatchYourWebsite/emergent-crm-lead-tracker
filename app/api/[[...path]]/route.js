import { NextResponse } from 'next/server'
import { getAdminClient, getUserFromRequest } from '@/lib/supabase'

function cors(res) {
  res.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.headers.set('Access-Control-Allow-Credentials', 'true')
  return res
}
function json(data, status = 200) { return cors(NextResponse.json(data, { status })) }

export async function OPTIONS() { return cors(new NextResponse(null, { status: 200 })) }

async function handler(request, { params }) {
  const { path = [] } = params || {}
  const route = '/' + path.join('/')
  const method = request.method
  const admin = getAdminClient()

  try {
    // ===== AUTH =====
    // POST /api/auth/signup { email, password, full_name, role? }
    if (route === '/auth/signup' && method === 'POST') {
      const body = await request.json()
      const { email, password, full_name, role } = body
      if (!email || !password) return json({ error: 'Email and password required' }, 400)
      // Create user (auto-confirmed)
      const { data: created, error: cErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: full_name || '' },
      })
      if (cErr) return json({ error: cErr.message }, 400)
      const userId = created.user.id
      const profileRole = role === 'manager' ? 'manager' : 'rep'
      const { error: pErr } = await admin.from('profiles').insert({
        id: userId,
        email,
        full_name: full_name || '',
        role: profileRole,
      })
      if (pErr) return json({ error: pErr.message }, 400)
      // Sign in to return session
      const { data: session, error: sErr } = await admin.auth.signInWithPassword({ email, password })
      if (sErr) return json({ error: sErr.message }, 400)
      return json({
        session: session.session,
        user: session.user,
        profile: { id: userId, email, full_name: full_name || '', role: profileRole },
      })
    }

    // POST /api/auth/signin { email, password }
    if (route === '/auth/signin' && method === 'POST') {
      const body = await request.json()
      const { email, password } = body
      if (!email || !password) return json({ error: 'Email and password required' }, 400)
      const { data, error } = await admin.auth.signInWithPassword({ email, password })
      if (error) return json({ error: error.message }, 401)
      const { data: profile } = await admin
        .from('profiles')
        .select('id, email, role, full_name')
        .eq('id', data.user.id)
        .single()
      return json({ session: data.session, user: data.user, profile })
    }

    // GET /api/me  (uses Authorization header)
    if (route === '/me' && method === 'GET') {
      const ctx = await getUserFromRequest(request)
      if (!ctx) return json({ error: 'Unauthorized' }, 401)
      return json({ user: ctx.user, profile: ctx.profile })
    }

    // All other routes require auth
    const ctx = await getUserFromRequest(request)
    if (!ctx) return json({ error: 'Unauthorized' }, 401)
    const { user, profile } = ctx
    const isManager = profile?.role === 'manager'

    // ===== LEADS =====
    // GET /api/leads?search=...&owner_id=...
    if (route === '/leads' && method === 'GET') {
      const { searchParams } = new URL(request.url)
      const search = (searchParams.get('search') || '').trim()
      const ownerFilter = searchParams.get('owner_id')
      let q = admin.from('leads').select('*').order('created_at', { ascending: false })
      if (!isManager) {
        q = q.eq('owner_id', user.id)
      } else if (ownerFilter) {
        q = q.eq('owner_id', ownerFilter)
      }
      if (search) {
        const s = search.replace(/[%,]/g, '')
        q = q.or(`name.ilike.%${s}%,email.ilike.%${s}%,company.ilike.%${s}%`)
      }
      const { data, error } = await q
      if (error) return json({ error: error.message }, 500)
      // Attach owner email/name for manager view
      if (isManager && data?.length) {
        const ownerIds = [...new Set(data.map((l) => l.owner_id))]
        const { data: profs } = await admin
          .from('profiles')
          .select('id, email, full_name')
          .in('id', ownerIds)
        const map = Object.fromEntries((profs || []).map((p) => [p.id, p]))
        for (const l of data) l.owner = map[l.owner_id] || null
      }
      return json({ leads: data || [] })
    }

    // POST /api/leads { name, email, phone, company, follow_up_date }
    if (route === '/leads' && method === 'POST') {
      const body = await request.json()
      const { name, email, phone, company, follow_up_date } = body
      if (!name) return json({ error: 'Name required' }, 400)
      const { data, error } = await admin
        .from('leads')
        .insert({
          owner_id: user.id,
          name,
          email: email || null,
          phone: phone || null,
          company: company || null,
          follow_up_date: follow_up_date || null,
        })
        .select()
        .single()
      if (error) return json({ error: error.message }, 500)
      return json({ lead: data })
    }

    // /leads/:id
    const leadMatch = route.match(/^\/leads\/([^/]+)$/)
    if (leadMatch) {
      const id = leadMatch[1]
      // Get lead and check ownership
      const { data: lead } = await admin.from('leads').select('*').eq('id', id).single()
      if (!lead) return json({ error: 'Not found' }, 404)
      if (!isManager && lead.owner_id !== user.id) return json({ error: 'Forbidden' }, 403)
      if (method === 'GET') return json({ lead })
      if (method === 'PUT' || method === 'PATCH') {
        const body = await request.json()
        const upd = {}
        ;['name', 'email', 'phone', 'company', 'follow_up_date'].forEach((k) => {
          if (k in body) upd[k] = body[k] || null
        })
        const { data, error } = await admin.from('leads').update(upd).eq('id', id).select().single()
        if (error) return json({ error: error.message }, 500)
        return json({ lead: data })
      }
      if (method === 'DELETE') {
        await admin.from('leads').delete().eq('id', id)
        return json({ ok: true })
      }
    }

    // /leads/:id/notes
    const notesMatch = route.match(/^\/leads\/([^/]+)\/notes$/)
    if (notesMatch) {
      const leadId = notesMatch[1]
      const { data: lead } = await admin.from('leads').select('owner_id').eq('id', leadId).single()
      if (!lead) return json({ error: 'Lead not found' }, 404)
      if (!isManager && lead.owner_id !== user.id) return json({ error: 'Forbidden' }, 403)
      if (method === 'GET') {
        const { data, error } = await admin
          .from('notes')
          .select('*')
          .eq('lead_id', leadId)
          .order('created_at', { ascending: false })
        if (error) return json({ error: error.message }, 500)
        // attach author email
        if (data?.length) {
          const ids = [...new Set(data.map((n) => n.owner_id))]
          const { data: profs } = await admin.from('profiles').select('id, email, full_name').in('id', ids)
          const map = Object.fromEntries((profs || []).map((p) => [p.id, p]))
          for (const n of data) n.author = map[n.owner_id] || null
        }
        return json({ notes: data || [] })
      }
      if (method === 'POST') {
        const body = await request.json()
        if (!body.body) return json({ error: 'Body required' }, 400)
        const { data, error } = await admin
          .from('notes')
          .insert({ lead_id: leadId, owner_id: user.id, body: body.body })
          .select()
          .single()
        if (error) return json({ error: error.message }, 500)
        return json({ note: data })
      }
    }

    // ===== MANAGER ONLY =====
    // GET /api/admin/export -> CSV of all leads
    if (route === '/admin/export' && method === 'GET') {
      if (!isManager) return json({ error: 'Forbidden - manager only' }, 403)
      const { data: leads, error } = await admin
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) return json({ error: error.message }, 500)
      const ownerIds = [...new Set((leads || []).map((l) => l.owner_id))]
      const { data: profs } = await admin.from('profiles').select('id, email, full_name').in('id', ownerIds)
      const map = Object.fromEntries((profs || []).map((p) => [p.id, p]))
      const header = ['id', 'name', 'email', 'phone', 'company', 'follow_up_date', 'owner_email', 'owner_name', 'created_at']
      const escape = (v) => {
        if (v === null || v === undefined) return ''
        const s = String(v).replace(/"/g, '""')
        return /[,"\n]/.test(s) ? `"${s}"` : s
      }
      const lines = [header.join(',')]
      for (const l of leads || []) {
        const o = map[l.owner_id] || {}
        lines.push([l.id, l.name, l.email, l.phone, l.company, l.follow_up_date, o.email, o.full_name, l.created_at].map(escape).join(','))
      }
      const csv = lines.join('\n')
      const res = new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      })
      return cors(res)
    }

    // GET /api/admin/reps -> list of profiles (manager only)
    if (route === '/admin/reps' && method === 'GET') {
      if (!isManager) return json({ error: 'Forbidden' }, 403)
      const { data, error } = await admin.from('profiles').select('id, email, full_name, role').order('created_at')
      if (error) return json({ error: error.message }, 500)
      return json({ reps: data || [] })
    }

    return json({ error: `Route ${route} not found` }, 404)
  } catch (e) {
    console.error('API error:', e)
    return json({ error: e.message || 'Internal server error' }, 500)
  }
}

export const GET = handler
export const POST = handler
export const PUT = handler
export const PATCH = handler
export const DELETE = handler
