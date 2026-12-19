import { useEffect, useRef, useState } from 'react'
import Panneau from './Panneau.jsx'
import { api } from './lib/api.js'
import { marquerVerifie } from './lib/humain.js'

// Clé publique Cloudflare Turnstile. Par défaut : clé de test de Cloudflare (toujours valide),
// à remplacer par la vraie via la variable VITE_TURNSTILE_SITE_KEY sur Vercel.
const CLE_SITE = import.meta.env.VITE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA'

let chargement = null
function chargerTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!chargement) {
    chargement = new Promise((ok, ko) => {
      const s = document.createElement('script')
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      s.async = true
      s.onload = () => ok(window.turnstile)
      s.onerror = () => {
        chargement = null
        ko(new Error('script'))
      }
      document.head.appendChild(s)
    })
  }
  return chargement
}

export default function PanneauVerification({ theme, onOk, onFermer }) {
  const zone = useRef(null)
  const [etat, setEtat] = useState('chargement') // chargement | pret | envoi | erreur
  const [essai, setEssai] = useState(0)
  useEffect(() => {
    setEtat('chargement')
    let id = null
    let actif = true
    chargerTurnstile()
      .then((ts) => {
        if (!actif || !zone.current) return
        setEtat('pret')
        id = ts.render(zone.current, {
          sitekey: CLE_SITE,
          language: 'fr',
          theme: theme === 'clair' ? 'light' : 'dark',
          callback: async (token) => {
            setEtat('envoi')
            try {
              // Pas d'attente infinie : au-delà de 15 s, on affiche une erreur et on propose de réessayer
              await Promise.race([
                api.verifierHumain(token),
                new Promise((_, ko) => setTimeout(() => ko(new Error('delai')), 15000)),
              ])
              marquerVerifie()
              if (actif) onOk()
            } catch (e) {
              if (actif) {
                setEtat('erreur')
                try { ts.reset(id) } catch (x) { /* ignore */ }
              }
            }
          },
          'error-callback': () => actif && setEtat('erreur'),
        })
      })
      .catch(() => actif && setEtat('erreur'))
    return () => {
      actif = false
      try { if (id !== null) window.turnstile?.remove(id) } catch (e) { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [essai])
  return (
    <Panneau onFermer={onFermer}>
      <h3>Petite vérification</h3>
      <div className="mt petit" style={{ margin: '6px 0 14px' }}>
        Pour bloquer les robots et les arnaqueurs. Une seule fois toutes les 12 heures.
      </div>
      <div ref={zone} className="turnstile" />
      <div className="mt petit centre" style={{ marginTop: 10, minHeight: 18 }}>
        {etat === 'chargement' && 'Chargement…'}
        {etat === 'envoi' && 'Vérification…'}
        {etat === 'erreur' && (
          <>
            <span style={{ color: 'var(--err)' }}>La vérification n’a pas abouti (réseau ou serveur chargé).</span>
            <button className="sec petit-bt" style={{ width: '100%', marginTop: 10 }} onClick={() => setEssai((n) => n + 1)}>Réessayer</button>
          </>
        )}
      </div>
    </Panneau>
  )
}
