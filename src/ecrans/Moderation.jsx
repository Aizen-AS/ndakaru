import { useEffect, useState } from 'react'
import { supabase } from '../lib/api.js'
import { MOTIFS } from './Signaler.jsx'

const NOM_MOTIF = Object.fromEntries(MOTIFS)

export default function Moderation() {
  const [session, setSession] = useState(undefined)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [statut, setStatut] = useState('nouveau')
  const [liste, setListe] = useState(null)
  const [onglet, setOnglet] = useState('signalements')

  useEffect(() => {
    document.documentElement.dataset.theme = 'sombre'
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const charger = async () => {
    setListe(null)
    const { data, error } = await supabase.rpc('mod_liste', { p_statut: statut })
    if (error) {
      setMsg(error.message === 'accès refusé' ? 'Ce compte n\'est pas modérateur.' : error.message)
      setListe([])
    } else {
      setMsg('')
      setListe(data || [])
    }
  }

  useEffect(() => {
    if (session) charger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, statut])

  const agir = async (id, action, jours) => {
    const { error } = await supabase.rpc('mod_traiter', { p_id: id, p_action: action, p_jours: jours || 7 })
    if (error) setMsg(error.message)
    charger()
  }

  if (session === undefined) return <div className="mod">Chargement…</div>

  // Connexion sans mot de passe : un lien est envoyé à l'adresse e-mail (seul le titulaire de la boîte peut l'ouvrir)
  if (!session)
    return (
      <form
        className="mod"
        style={{ maxWidth: 380 }}
        onSubmit={async (e) => {
          e.preventDefault()
          setMsg('Envoi…')
          const { error } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: { emailRedirectTo: `${window.location.origin}/?mod=1` },
          })
          setMsg(error ? 'Envoi impossible. Réessaie dans quelques minutes.' : 'Lien envoyé ! Ouvre l’e-mail reçu et touche le lien, sur cet appareil.')
        }}
      >
        <div className="logo">Ndakaru<b>.</b> · Modération</div>
        <p className="mt">Entre ton e-mail : tu reçois un lien de connexion, sans mot de passe.</p>
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {msg && <p className="mt">{msg}</p>}
        <button className="cta" style={{ marginTop: 8 }}>Recevoir le lien de connexion</button>
      </form>
    )

  return (
    <div className="mod">
      <div className="ligne" style={{ justifyContent: 'space-between' }}>
        <div className="logo">Ndakaru<b>.</b> · Modération</div>
        <button className="lien" onClick={() => supabase.auth.signOut()}>Déconnexion</button>
      </div>
      <div className="seg" style={{ marginTop: 14 }}>
        {[['signalements', 'Signalements'], ['stats', 'Statistiques']].map(([v, l]) => (
          <button key={v} className={onglet === v ? 'on' : ''} onClick={() => setOnglet(v)}>{l}</button>
        ))}
      </div>
      {onglet === 'stats' && <Statistiques />}
      {onglet === 'signalements' && <>
      <div className="seg" style={{ marginTop: 10 }}>
        {[['nouveau', 'À traiter'], ['exclu', 'Exclus'], ['classe', 'Classés']].map(([v, l]) => (
          <button key={v} className={statut === v ? 'on' : ''} onClick={() => setStatut(v)}>{l}</button>
        ))}
      </div>
      {msg && <p className="mt">{msg}</p>}
      {liste === null && <p className="mt">Chargement…</p>}
      {liste && liste.length === 0 && !msg && <p className="mt">Aucun signalement.</p>}
      {liste?.map((s) => (
        <div key={s.id} className="carte">
          <div className="ligne" style={{ justifyContent: 'space-between' }}>
            <b>{NOM_MOTIF[s.motif] || s.motif}</b>
            <span className="mt petit">{new Date(s.cree).toLocaleString('fr-FR')}</span>
          </div>
          <div className="mt petit">
            {s.nb_contre_cible} signalement(s) contre cet appareil
            {s.exclu_jusqu_a ? ` · exclu jusqu'au ${new Date(s.exclu_jusqu_a).toLocaleString('fr-FR')}` : ''}
          </div>
          <div className="tr">
            {(s.transcription || []).length === 0 && <div className="mt">Aucun message.</div>}
            {(s.transcription || []).map((m, i) => (
              <div key={i}>
                <b style={{ color: m.de === 'autre' ? 'var(--ac)' : 'var(--mt)' }}>{m.de === 'autre' ? 'Signalé' : 'Auteur'} :</b> {m.texte}
              </div>
            ))}
          </div>
          {statut === 'nouveau' && (
            <div>
              <button className="bt rouge" onClick={() => agir(s.id, 'exclure', 7)}>Exclure 7 jours</button>
              <button className="bt rouge" onClick={() => agir(s.id, 'exclure', 30)}>Exclure 30 jours</button>
              <button className="bt" onClick={() => agir(s.id, 'classer')}>Classer</button>
              {s.exclu_jusqu_a && <button className="bt" onClick={() => agir(s.id, 'lever')}>Lever l'exclusion</button>}
            </div>
          )}
        </div>
      ))}
      </>}
    </div>
  )
}

const dureeTexte = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s` : `${Math.round(s)} s`)

function Statistiques() {
  const [jours, setJours] = useState(null)
  const [erreur, setErreur] = useState('')
  useEffect(() => {
    supabase.rpc('mod_stats', { p_jours: 14 }).then(({ data, error }) => {
      if (error) setErreur(error.message === 'accès refusé' ? 'Ce compte n\'est pas modérateur.' : error.message)
      else setJours(data || [])
    })
  }, [])
  if (erreur) return <p className="mt">{erreur}</p>
  if (!jours) return <p className="mt">Chargement…</p>

  const v = (j, t, k = 'n') => j.stats?.[t]?.[k] || 0
  const total = (t, k = 'n', n = 7) => jours.slice(0, n).reduce((a, j) => a + v(j, t, k), 0)
  const dureeMoy = total('fin') ? total('fin', 'somme') / total('fin') : 0
  const msgMoy = total('discussion') ? total('messages', 'somme') / total('discussion') : 0
  const cartes = [
    ['Visiteurs uniques', total('visiteur')],
    ['Discussions', total('discussion')],
    ['Durée moyenne', dureeTexte(dureeMoy)],
    ['Messages par discussion', msgMoy.toFixed(1)],
    ['Contacts demandés', total('contact_demande')],
    ['Contacts envoyés', total('contact_envoye')],
    ['Parties de jeux', total('jeu')],
  ]
  return (
    <>
      <div className="lab">7 DERNIERS JOURS</div>
      <div className="stats-cartes">
        {cartes.map(([l, n]) => (
          <div key={l} className="carte"><div className="mt petit">{l}</div><div className="stat-chiffre">{n}</div></div>
        ))}
      </div>
      <div className="lab">PAR JOUR</div>
      <div className="carte" style={{ overflowX: 'auto' }}>
        <table className="stats-table">
          <thead><tr><th>Jour</th><th>Visiteurs</th><th>Discussions</th><th>Durée moy.</th><th>Contacts</th><th>Jeux</th></tr></thead>
          <tbody>
            {jours.map((j) => (
              <tr key={j.jour}>
                <td>{new Date(j.jour).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                <td>{v(j, 'visiteur')}</td>
                <td>{v(j, 'discussion')}</td>
                <td>{v(j, 'fin') ? dureeTexte(v(j, 'fin', 'somme') / v(j, 'fin')) : '–'}</td>
                <td>{v(j, 'contact_envoye')}</td>
                <td>{v(j, 'jeu')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt petit">Aucune donnée personnelle : seulement des compteurs par jour.</p>
    </>
  )
}
