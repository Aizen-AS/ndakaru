import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL || 'https://poilvyhsilgbnhusjgtm.supabase.co'
const CLE = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_id_a_G6llSh_2PLofpLn_w_S1ynO1gE'

export const supabase = createClient(URL, CLE, {
  auth: { persistSession: true, storageKey: 'ndk-mod-session' },
  realtime: { params: { eventsPerSecond: 10 } },
})

// Jeton anonyme de l'appareil : jamais envoyé en clair à un autre utilisateur,
// la base n'en garde qu'une empreinte.
export function jeton() {
  let t = null
  try {
    t = localStorage.getItem('ndk-jeton')
  } catch (e) {
    /* stockage indisponible */
  }
  if (!t) {
    const a = new Uint8Array(32)
    crypto.getRandomValues(a)
    t = Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
    try {
      localStorage.setItem('ndk-jeton', t)
    } catch (e) {
      /* ignore */
    }
  }
  return t
}

// Canal Realtime personnel : 'u:' + sha256('rt:' + sha256(jeton)), calculé comme sur le serveur.
// Le serveur y envoie « trouve » dès qu'une mise en relation est faite.
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
const sha256 = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))
let topicCache = null
export async function topicPerso() {
  if (!topicCache) topicCache = 'u:' + (await sha256('rt:' + (await sha256(jeton()))))
  return topicCache
}

async function rpc(nom, args) {
  const { data, error } = await supabase.rpc(nom, args)
  if (error) throw error
  return data
}

export const api = {
  // Une seule file pour tout le Sénégal
  rejoindre: (p, elargi = false) =>
    rpc('rejoindre', {
      p_token: jeton(),
      p_genre: p.genre,
      p_cherche: p.cherche,
      p_ville: p.zone === 'Diaspora' ? 'Diaspora' : 'Sénégal',
      p_portee: ['pays', 'diaspora'].includes(p.cible) ? p.cible : 'tous',
      p_interets: p.interets || [],
    }),
  etat: () => rpc('etat', { p_token: jeton() }),
  quitterFile: () => rpc('quitter_file', { p_token: jeton() }).catch(() => {}),
  ping: (ville, etat = 'discussion', salon = null, genre = null) =>
    rpc('ping3', { p_token: jeton(), p_ville: ville, p_etat: etat, p_salon: salon, p_genre: genre }).catch(() => {}),
  enLigne: (ville) => rpc('en_ligne', { p_ville: ville }),
  // Reprendre la dernière discussion
  demanderReprise: (salon, note) => rpc('demander_reprise', { p_token: jeton(), p_salon: salon, p_note: note }),
  mesReprises: () => rpc('mes_reprises', { p_token: jeton() }),
  repondreReprise: (id, accepte) => rpc('repondre_reprise', { p_token: jeton(), p_id: id, p_accepte: accepte }),
  avis: (salon, valeur) => rpc('donner_avis', { p_token: jeton(), p_salon: salon, p_valeur: valeur }),
  // Invitation d'un ami pendant l'attente
  creerInvitation: () => rpc('creer_invitation', { p_token: jeton() }),
  rejoindreInvitation: (code, genre) => rpc('rejoindre_invitation', { p_token: jeton(), p_code: code, p_genre: genre }),
  // Statistiques anonymes (jamais bloquant)
  compter: (type, valeur = 0) => rpc('compter', { p_token: jeton(), p_type: type, p_valeur: Math.round(valeur) }).catch(() => {}),
  // Anti-robot : envoie le jeton Cloudflare Turnstile à la fonction serveur
  verifierHumain: async (token) => {
    const { data, error } = await supabase.functions.invoke('verifier-humain', { body: { token, jeton: jeton() } })
    if (error || !data?.ok) throw error || new Error('vérification refusée')
    return true
  },
  signaler: (salon, motif, transcription) =>
    rpc('signaler', { p_token: jeton(), p_salon: salon, p_motif: motif, p_transcription: transcription }),
}

export function lire(cle, defaut) {
  try {
    const v = localStorage.getItem(cle)
    return v ? JSON.parse(v) : defaut
  } catch (e) {
    return defaut
  }
}

export function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur))
  } catch (e) {
    /* ignore */
  }
}
