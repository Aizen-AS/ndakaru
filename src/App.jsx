import { useEffect, useState } from 'react'
import { lire, ecrire, api } from './lib/api.js'
import Accueil from './ecrans/Accueil.jsx'
import Recherche from './ecrans/Recherche.jsx'
import Discussion from './ecrans/Discussion.jsx'
import Fin from './ecrans/Fin.jsx'
import Landing from './ecrans/Landing.jsx'
import { ZONE_UNIQUE, zoneValide, cibleValide } from './lib/zones.js'
import Invitation from './ecrans/Invitation.jsx'
import { lireEnCours, lireDerniere, oublierDerniere } from './lib/reprise.js'
import useReprises from './lib/useReprises.js'

const PREFS_DEFAUT = { genre: null, cherche: 'tous', zone: ZONE_UNIQUE, cible: 'tous', interets: [] }

export default function App() {
  const [prefs, setPrefs] = useState(() => {
    const p = { ...PREFS_DEFAUT, ...lire('ndk-prefs', {}) }
    delete p.ville
    delete p.portee
    return { ...p, zone: zoneValide(p.zone), cible: cibleValide(p.cible) }
  })
  const [theme, setTheme] = useState(() => lire('ndk-theme-v2', 'clair'))
  // Nouveaux visiteurs : landing d'abord. Habitués (choix déjà faits) : directement l'accueil.
  const [vue, setVue] = useState(() => {
    // Lien d'invitation : ?i=CODE
    const code = new URLSearchParams(window.location.search).get('i')
    // Actualisation pendant une discussion : on y retourne directement
    const enCours = lireEnCours()
    if (enCours) return { nom: 'discussion', salon: enCours.salon, restaurer: { messages: enCours.messages, debut: enCours.debut } }
    if (code && /^[A-Z0-9]{4,12}$/i.test(code)) {
      window.history.replaceState(null, '', window.location.pathname)
      return { nom: 'invitation', code }
    }
    return { nom: prefs.genre && !window.location.hash.startsWith('#/bienvenue') ? 'accueil' : 'landing' }
  })

  useEffect(() => {
    ecrire('ndk-prefs', prefs)
  }, [prefs])

  // Statistiques : un visiteur unique par jour
  useEffect(() => {
    api.compter('visite')
  }, [])

  // Présence (pour le tableau de bord modérateur) : sur le site ou en recherche.
  // En discussion, c'est l'écran Discussion qui signale la présence.
  useEffect(() => {
    if (vue.nom === 'discussion') return
    const etat = vue.nom === 'recherche' ? 'recherche' : 'site'
    const signaler = () => { if (!document.hidden) api.ping(prefs.zone, etat, null, etat === 'recherche' ? prefs.genre : null) }
    signaler()
    const t = setInterval(signaler, 45000)
    return () => clearInterval(t)
  }, [vue.nom, prefs.genre, prefs.zone])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'clair' ? '#f7f7f5' : '#121212')
    ecrire('ndk-theme-v2', theme)
  }, [theme])

  const commun = { prefs, setPrefs, theme, setTheme }

  // Reprendre la dernière discussion sur demande (accueil uniquement pour l'affichage)
  const rejoindre = (salon, demande) => {
    const d = lireDerniere()
    const messages = d?.salon?.salon === salon.salon ? d.messages : []
    oublierDerniere()
    setVue({ nom: 'discussion', salon, restaurer: { messages, demande: true } })
  }
  const reprises = useReprises({ actif: ['accueil', 'recherche', 'fin'].includes(vue.nom), onAcceptee: rejoindre })

  switch (vue.nom) {
    case 'invitation':
      return (
        <Invitation
          {...commun}
          code={vue.code}
          onTrouve={(salon) => setVue({ nom: 'discussion', salon })}
          onIgnorer={() => setVue({ nom: 'accueil' })}
        />
      )
    case 'recherche':
      return (
        <Recherche
          {...commun}
          onTrouve={(salon) => setVue({ nom: 'discussion', salon })}
          onAnnuler={() => setVue({ nom: 'accueil' })}
          onExclu={(jusqua) => setVue({ nom: 'accueil', exclu: jusqua })}
          onRobot={() => setVue({ nom: 'accueil', verifier: true })}
        />
      )
    case 'discussion':
      return (
        <Discussion
          key={vue.salon.salon}
          {...commun}
          salon={vue.salon}
          restaurer={vue.restaurer}
          onFin={(fin) => setVue({ nom: 'fin', ...fin, salon: vue.salon })}
          onSuivant={() => setVue({ nom: 'recherche' })}
          onQuitter={() => setVue({ nom: 'accueil' })}
        />
      )
    case 'fin':
      return (
        <Fin
          {...commun}
          fin={vue}
          reprises={reprises}
          onRejoindre={rejoindre}
          onRelancer={() => setVue({ nom: 'recherche' })}
          onAccueil={() => setVue({ nom: 'accueil' })}
        />
      )
    case 'landing':
      return <Landing onCommencer={() => setVue({ nom: 'accueil' })} />
    default:
      return <Accueil key={vue.verifier ? 'v' : 'a'} {...commun} reprises={reprises} onRejoindre={rejoindre} exclu={vue.exclu} verifier={vue.verifier} onCommencer={() => setVue({ nom: 'recherche' })} />
  }
}
