import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { EnTete } from './Accueil.jsx'
import { alerteTrouve } from '../lib/appareil.js'
import { oublierVerification } from '../lib/humain.js'
import BoutonInviter from '../Inviter.jsx'

const ATTENTE_AVANT_ELARGIR = 20 // secondes dans sa zone avant d'élargir à tout le monde (sans l'annoncer)
const ATTENTE_AVANT_AUTRE_GENRE = 15 // secondes avant de proposer l'autre genre si personne du genre voulu n'est dispo

export default function Recherche({ prefs, theme, setTheme, onTrouve, onAnnuler, onExclu, onRobot }) {
  const [elargi, setElargi] = useState(true) // une seule file : pas d'élargissement
  const [secondes, setSecondes] = useState(0)
  const [erreur, setErreur] = useState('')
  // Genre voulu indisponible : on l'annonce et on accepte tout le monde
  const [relache, setRelache] = useState(false)
  const debutRecherche = useRef(Date.now())
  const prefsEffectives = relache ? { ...prefs, cherche: 'tous' } : prefs
  const fini = useRef(false)
  const debutPortee = useRef(0)

  // Entrée dans la file (et de nouveau si on élargit)
  useEffect(() => {
    fini.current = false
    debutPortee.current = Date.now()
    let poll
    const traiter = (r) => {
      if (fini.current || !r) return
      if (r.statut === 'trouve') {
        fini.current = true
        clearInterval(poll)
        alerteTrouve()
        onTrouve(r)
      } else if (r.statut === 'robot') {
        fini.current = true
        clearInterval(poll)
        oublierVerification()
        onRobot()
      } else if (r.statut === 'exclu') {
        fini.current = true
        clearInterval(poll)
        onExclu(r.jusqu_a)
      } else if (r.statut === 'limite') {
        fini.current = true
        clearInterval(poll)
        setErreur('Tu as lancé beaucoup de discussions en peu de temps. Réessaie dans un moment.')
      } else if (r.statut === 'aucun') {
        api.rejoindre(prefsEffectives, elargi).then(traiter).catch(() => {})
      }
    }
    api
      .rejoindre(prefsEffectives, elargi)
      .then((r) => {
        traiter(r)
        if (!fini.current) {
          poll = setInterval(() => {
            api.etat().then(traiter).catch(() => {})
          }, 1500)
        }
      })
      .catch(() => setErreur('Connexion impossible. Vérifie ton réseau puis réessaie.'))
    return () => clearInterval(poll)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elargi, relache])

  // Quitter la file si on quitte l'écran sans avoir trouvé
  useEffect(
    () => () => {
      if (!fini.current) api.quitterFile()
    },
    [],
  )

  // Chronomètre et élargissement automatique
  useEffect(() => {
    const t = setInterval(() => setSecondes(Math.floor((Date.now() - debutPortee.current) / 1000)), 500)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!relache && prefs.cherche !== 'tous' && Date.now() - debutRecherche.current >= ATTENTE_AVANT_AUTRE_GENRE * 1000) setRelache(true)
    if (!elargi && secondes >= ATTENTE_AVANT_ELARGIR) setElargi(true)
  }, [elargi, secondes, relache, prefs.cherche])

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} />
      <div className="corps centre etroit">
        <div className="attente" aria-hidden="true"><i /><i /><i /></div>
        <h2 style={{ fontSize: 22, margin: '24px 0 6px' }}>{erreur ? 'Oups' : 'On te trouve quelqu\'un'}</h2>
        {erreur && <div className="message-info" style={{ marginTop: 24 }}>{erreur}</div>}
        {!erreur && relache && (
          <div className="message-info" style={{ marginTop: 24 }}>
            {prefs.cherche === 'femme'
              ? 'Pas de femme disponible pour l’instant. On te met avec un homme.'
              : 'Pas d’homme disponible pour l’instant. On te met avec une femme.'}
          </div>
        )}
        {!erreur && (
          <div style={{ marginTop: 28, width: '100%' }}>
            <BoutonInviter style={{ width: '100%' }} />
            <div className="mt petit centre" style={{ marginTop: 8 }}>Envoie un lien à un ami pour discuter et jouer avec lui.</div>
          </div>
        )}
      </div>
      <div className="pied etroit">
        <div className="ligne">
          <button className="sec" style={{ flex: 1 }} onClick={onAnnuler}>Annuler</button>
        </div>
      </div>
    </div>
  )
}
