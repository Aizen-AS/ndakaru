import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { lireDerniere } from './reprise.js'

// Demandes de reprise : reçues (20 min) et état de ma propre demande
export default function useReprises({ actif, onAcceptee }) {
  const [recues, setRecues] = useState([])
  const [envoyee, setEnvoyee] = useState(null)
  const [derniere, setDerniere] = useState(() => lireDerniere())
  // demandes acceptées déjà utilisées (gardé même après actualisation)
  const dejaRejointe = useRef(new Set((() => { try { return JSON.parse(localStorage.getItem('ndk-reprises-faites') || '[]') } catch { return [] } })()))
  const rappel = useRef(onAcceptee)
  rappel.current = onAcceptee

  const lire = useCallback(async () => {
    setDerniere(lireDerniere())
    try {
      const r = await api.mesReprises()
      setRecues(r?.recues || [])
      const e = r?.envoyee || null
      setEnvoyee(e)
      // Ma demande a été acceptée : on rejoint la discussion
      if (e?.statut === 'acceptee' && !dejaRejointe.current.has(e.id)) {
        dejaRejointe.current.add(e.id)
        try { localStorage.setItem('ndk-reprises-faites', JSON.stringify([...dejaRejointe.current].slice(-20))) } catch { /* rien */ }
        const d = lireDerniere()
        if (d?.salon?.salon === e.salon) {
          rappel.current({ salon: e.salon, role: e.role, partenaire: d.salon.partenaire, communs: [] })
        }
      }
    } catch {
      /* hors ligne : on réessaiera */
    }
  }, [])

  const enAttente = envoyee?.statut === 'attente'
  useEffect(() => {
    if (!actif) return
    lire()
    const t = setInterval(lire, enAttente ? 4000 : 12000)
    return () => clearInterval(t)
  }, [actif, enAttente, lire])

  return { recues, envoyee, derniere, recharger: lire }
}
