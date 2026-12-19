// Vérifie le jeton Cloudflare Turnstile puis marque l'appareil comme « humain » pour 12 h.
// Secret : TURNSTILE_SECRET (sinon clé de test Cloudflare, qui accepte tout).
import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const repondre = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return repondre({ ok: false }, 405)

  let token = ''
  let jeton = ''
  try {
    const corps = await req.json()
    token = String(corps?.token || '')
    jeton = String(corps?.jeton || '')
  } catch {
    return repondre({ ok: false, erreur: 'requête invalide' }, 400)
  }
  if (!token || jeton.length < 32 || jeton.length > 128) return repondre({ ok: false, erreur: 'requête invalide' }, 400)

  const secret = Deno.env.get('TURNSTILE_SECRET') || '1x0000000000000000000000000000000AA'
  const form = new FormData()
  form.append('secret', secret)
  form.append('response', token)
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (ip) form.append('remoteip', ip)

  const verif = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form })
    .then((r) => r.json())
    .catch(() => ({ success: false }))
  if (!verif.success) return repondre({ ok: false, erreur: 'vérification refusée' }, 403)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
  const { error } = await admin.rpc('_marquer_humain', { p_token: jeton })
  if (error) return repondre({ ok: false, erreur: 'base indisponible' }, 500)
  // Statistique en arrière-plan : on ne fait pas attendre la personne
  const stat = admin.rpc('compter', { p_token: jeton, p_type: 'robot_ok', p_valeur: 0 }).then(() => {}, () => {})
  // @ts-ignore EdgeRuntime existe sur Supabase
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(stat)
  return repondre({ ok: true })
})
