import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { EnTete } from './Accueil.jsx'
import { alerteTrouve } from '../lib/appareil.js'
import { oublierVerification } from '../lib/humain.js'

const ATTENTE_AVANT_ANNONCE = 15 // secondes dans sa zone avant d'annoncer l'élargissement
const DELAI_ELARGISSEMENT = 10 // secondes d'annonce avant d'élargir

export default function Recherche({ prefs, theme, setTheme, onTrouve, onAnnuler, onExclu, onRobot }) {
  const [elargi, setElargi] = useState(prefs.zone === 'Monde')
  const [secondes, setSecondes] = useState(0)
  const [rester, setRester] = useState(false)
  const [erreur, setErreur] = useState('')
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
        api.rejoindre(prefs, elargi).then(traiter).catch(() => {})
      }
    }
    api
      .rejoindre(prefs, elargi)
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
  }, [elargi])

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

  const annonce = !elargi && !rester && secondes >= ATTENTE_AVANT_ANNONCE
  const restant = Math.max(0, ATTENTE_AVANT_ANNONCE + DELAI_ELARGISSEMENT - secondes)
  useEffect(() => {
    if (annonce && restant === 0) {
      setSecondes(0)
      setElargi(true)
    }
  }, [annonce, restant])

  const cible = prefs.cherche === 'homme' ? 'Un homme' : prefs.cherche === 'femme' ? 'Une femme' : 'Quelqu\'un'
  const lieu = elargi ? 'Monde' : prefs.zone

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} />
      <div className="corps centre etroit">
        <div className="attente" aria-hidden="true"><i /><i /><i /></div>
        <h2 style={{ fontSize: 22, margin: '24px 0 6px' }}>{erreur ? 'Oups' : 'On te trouve quelqu\'un'}</h2>
        <div className="mt">{cible} · {lieu}</div>
        {erreur && <div className="message-info" style={{ marginTop: 24 }}>{erreur}</div>}
        {!erreur && annonce && (
          <div className="message-info" style={{ marginTop: 28 }}>
            Personne de dispo {prefs.zone === 'Dakar' ? 'à Dakar' : 'en Afrique'} pour l'instant. On élargit au <b>monde entier</b> dans {restant} s.
          </div>
        )}
        {!erreur && elargi && prefs.zone !== 'Monde' && (
          <div className="message-info" style={{ marginTop: 28 }}>On cherche maintenant dans le monde entier.</div>
        )}
      </div>
      <div className="pied etroit">
        <div className="ligne">
          {annonce && (
            <button className="sec" style={{ flex: 1 }} onClick={() => setRester(true)}>Rester {prefs.zone === 'Dakar' ? 'sur Dakar' : 'en Afrique'}</button>
          )}
          <button className="sec" style={{ flex: 1 }} onClick={onAnnuler}>Annuler</button>
        </div>
      </div>
    </div>
  )
}
