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

  const enCours = useRef(false)
  const lire = useCallback(async () => {
    setDerniere(lireDerniere())
    if (enCours.current || document.hidden) return
    enCours.current = true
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
    } finally {
      enCours.current = false
    }
  }, [])

  const enAttente = envoyee?.statut === 'attente'
  useEffect(() => {
    if (!actif) return
    lire()
    const t = setInterval(lire, enAttente ? 5000 : 25000)
    return () => clearInterval(t)
  }, [actif, enAttente, lire])

  return { recues, envoyee, derniere, recharger: lire }
}
