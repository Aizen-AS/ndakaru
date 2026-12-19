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
  // Genre voulu indisponible : on propose l'autre genre, la personne choisit
  const [relache, setRelache] = useState(false) // a accepté l'autre genre
  const [proposition, setProposition] = useState(false) // question affichée
  const [patiente, setPatiente] = useState(false) // a choisi de patienter
  const debutRecherche = useRef(Date.now())
  const voulu = prefs.cherche
  const autre = voulu === 'femme' ? 'homme' : 'femme'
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
    if (!relache && !patiente && !proposition && prefs.cherche !== 'tous' && Date.now() - debutRecherche.current >= ATTENTE_AVANT_AUTRE_GENRE * 1000) setProposition(true)
    if (!elargi && secondes >= ATTENTE_AVANT_ELARGIR) setElargi(true)
  }, [elargi, secondes, relache, proposition, patiente, prefs.cherche])

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} />
      <div className="corps centre etroit">
        <div className="attente" aria-hidden="true"><i /><i /><i /></div>
        <h2 style={{ fontSize: 22, margin: '24px 0 6px' }}>{erreur ? 'Oups' : 'On te trouve quelqu\'un'}</h2>
        {erreur && <div className="message-info" style={{ marginTop: 24 }}>{erreur}</div>}
        {!erreur && proposition && !relache && !patiente && (
          <div className="carte-action choix-genre" style={{ marginTop: 24 }}>
            <b>{voulu === 'femme' ? 'Toutes les femmes sont prises pour l’instant.' : 'Tous les hommes sont pris pour l’instant.'}</b>
            <div className="mt petit" style={{ marginTop: 4 }}>
              Tu veux discuter avec {autre === 'femme' ? 'une femme' : 'un homme'} ou patienter ?
            </div>
            <div className="ligne" style={{ marginTop: 12 }}>
              <button className="sec petit-bt" style={{ flex: 1 }} onClick={() => setPatiente(true)}>Patienter</button>
              <button className="cta petit-bt" style={{ flex: 1 }} onClick={() => setRelache(true)}>
                Discuter avec {autre === 'femme' ? 'une femme' : 'un homme'}
              </button>
            </div>
          </div>
        )}
        {!erreur && patiente && !relache && (
          <div className="message-info" style={{ marginTop: 24 }}>
            On continue de chercher {voulu === 'femme' ? 'une femme' : 'un homme'}.{' '}
            <button className="lien" onClick={() => setRelache(true)}>
              Finalement, discuter avec {autre === 'femme' ? 'une femme' : 'un homme'}
            </button>
          </div>
        )}
        {!erreur && relache && (
          <div className="message-info" style={{ marginTop: 24 }}>
            C’est noté : on te met avec la première personne disponible.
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
