import { useEffect, useState } from 'react'
import { supabase } from '../lib/api.js'
import { MOTIFS } from './Signaler.jsx'

const NOM_MOTIF = Object.fromEntries(MOTIFS)

export default function Moderation() {
  const [session, setSession] = useState(undefined)
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [msg, setMsg] = useState('')
  const [statut, setStatut] = useState('nouveau')
  const [liste, setListe] = useState(null)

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

  if (!session)
    return (
      <form
        className="mod"
        style={{ maxWidth: 380 }}
        onSubmit={async (e) => {
          e.preventDefault()
          const { error } = await supabase.auth.signInWithPassword({ email, password: mdp })
          if (error) setMsg('E-mail ou mot de passe incorrect.')
        }}
      >
        <div className="logo">Ndakaru<b>.</b> · Modération</div>
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Mot de passe" value={mdp} onChange={(e) => setMdp(e.target.value)} required />
        {msg && <p className="mt">{msg}</p>}
        <button className="cta" style={{ marginTop: 8 }}>Se connecter</button>
      </form>
    )

  return (
    <div className="mod">
      <div className="ligne" style={{ justifyContent: 'space-between' }}>
        <div className="logo">Ndakaru<b>.</b> · Modération</div>
        <button className="lien" onClick={() => supabase.auth.signOut()}>Déconnexion</button>
      </div>
      <div className="seg" style={{ marginTop: 14 }}>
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
    </div>
  )
}
