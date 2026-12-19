import { useEffect, useState } from 'react'
import { supabase } from '../lib/api.js'

const date = (t) =>
  new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })

const restant = (t) => {
  const ms = new Date(t) - Date.now()
  if (ms <= 0) return 'terminée'
  const h = Math.round(ms / 3600000)
  return h >= 48 ? `encore ${Math.round(h / 24)} jours` : h >= 1 ? `encore ${h} h` : 'moins d’une heure'
}

export default function Exclusions() {
  const [liste, setListe] = useState(null)
  const [erreur, setErreur] = useState('')
  const [occupe, setOccupe] = useState(false)

  const charger = async () => {
    const { data, error } = await supabase.rpc('mod_exclusions')
    if (error) setErreur(error.message === 'accès refusé' ? 'Ce compte n’est pas modérateur.' : error.message)
    else {
      setErreur('')
      setListe(data || [])
    }
  }
  useEffect(() => {
    charger()
  }, [])

  const lever = async (id) => {
    setOccupe(true)
    await supabase.rpc('mod_lever', { p_id: id })
    await charger()
    setOccupe(false)
  }
  const toutLever = async () => {
    const n = (liste || []).filter((e) => e.active).length
    if (!n || !window.confirm(`Rétablir les ${n} personne(s) exclue(s) ?`)) return
    setOccupe(true)
    await supabase.rpc('mod_lever_tout')
    await charger()
    setOccupe(false)
  }

  if (erreur) return <p className="mt">{erreur}</p>
  if (!liste) return <p className="mt">Chargement…</p>
  const actives = liste.filter((e) => e.active)
  const passees = liste.filter((e) => !e.active)

  return (
    <>
      <div className="lab tb-direct">
        EXCLUSIONS EN COURS · {actives.length}
        {actives.length > 0 && (
          <button className="sec petit-bt" style={{ marginLeft: 'auto' }} disabled={occupe} onClick={toutLever}>
            Tout rétablir
          </button>
        )}
      </div>
      {actives.length === 0 && <div className="carte mt">Personne n’est exclu en ce moment.</div>}
      {actives.map((e) => (
        <div key={e.id} className="carte excl">
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{e.motif}</b>
            <div className="mt petit">
              Depuis le {date(e.cree)} · jusqu’au {date(e.jusqu_a)} ({restant(e.jusqu_a)})
            </div>
            <div className="mt petit">
              {e.signalements} signalement(s) reçu(s)
              {e.autres_appareils > 0 && (
                <span className="alerte-ip"> · bloque aussi {e.autres_appareils} autre(s) appareil(s) sur le même réseau</span>
              )}
            </div>
          </div>
          <button className="cta petit-bt" disabled={occupe} onClick={() => lever(e.id)}>Rétablir</button>
        </div>
      ))}

      {passees.length > 0 && (
        <>
          <div className="lab">TERMINÉES OU LEVÉES (14 DERNIERS JOURS)</div>
          <div className="carte" style={{ overflowX: 'auto' }}>
            <table className="stats-table">
              <thead><tr><th>Motif</th><th>Début</th><th>Fin</th></tr></thead>
              <tbody>
                {passees.map((e) => (
                  <tr key={e.id}><td>{e.motif}</td><td>{date(e.cree)}</td><td>{date(e.jusqu_a)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
