import { useEffect, useState } from 'react'
import { lire, ecrire } from './lib/api.js'
import Accueil from './ecrans/Accueil.jsx'
import Recherche from './ecrans/Recherche.jsx'
import Discussion from './ecrans/Discussion.jsx'
import Fin from './ecrans/Fin.jsx'
import Landing from './ecrans/Landing.jsx'

const PREFS_DEFAUT = { genre: null, cherche: 'tous', ville: 'Dakar', portee: 'ville', interets: [] }

export default function App() {
  const [prefs, setPrefs] = useState(() => ({ ...PREFS_DEFAUT, ...lire('ndk-prefs', {}) }))
  const [theme, setTheme] = useState(() => lire('ndk-theme', 'sombre'))
  // Nouveaux visiteurs : landing d'abord. Habitués (choix déjà faits) : directement l'accueil.
  const [vue, setVue] = useState(() => ({ nom: prefs.genre && !window.location.hash.startsWith('#/bienvenue') ? 'accueil' : 'landing' }))

  useEffect(() => {
    ecrire('ndk-prefs', prefs)
  }, [prefs])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'clair' ? '#f7f7f5' : '#121212')
    ecrire('ndk-theme', theme)
  }, [theme])

  const commun = { prefs, setPrefs, theme, setTheme }

  switch (vue.nom) {
    case 'recherche':
      return (
        <Recherche
          {...commun}
          onTrouve={(salon) => setVue({ nom: 'discussion', salon })}
          onAnnuler={() => setVue({ nom: 'accueil' })}
          onExclu={(jusqua) => setVue({ nom: 'accueil', exclu: jusqua })}
        />
      )
    case 'discussion':
      return (
        <Discussion
          key={vue.salon.salon}
          {...commun}
          salon={vue.salon}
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
          onRelancer={() => setVue({ nom: 'recherche' })}
          onAccueil={() => setVue({ nom: 'accueil' })}
        />
      )
    case 'landing':
      return <Landing onCommencer={() => setVue({ nom: 'accueil' })} />
    default:
      return <Accueil {...commun} exclu={vue.exclu} onCommencer={() => setVue({ nom: 'recherche' })} />
  }
}
