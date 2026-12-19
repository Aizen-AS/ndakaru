import { useEffect, useRef, useState } from 'react'
import { supabase, topicPerso, api } from '../lib/api.js'
import { EnTete } from './Accueil.jsx'
import { alerteTrouve } from '../lib/appareil.js'
import { oublierVerification } from '../lib/humain.js'
import BoutonInviter from '../Inviter.jsx'

const ATTENTE_AVANT_ELARGIR = 20 // secondes dans sa zone avant d'élargir à tout le monde (sans l'annoncer)
const ATTENTE_AVANT_AUTRE_GENRE = 15 // secondes avant de proposer l'autre genre si personne du genre voulu n'est dispo

// Temps d'attente estimé, en mots simples
function texteAttente(sec) {
  if (sec <= 10) return 'moins de 10 s'
  if (sec < 45) return 'moins d’une minute'
  if (sec < 90) return 'environ 1 min'
  if (sec >= 900) return 'plus de 15 min'
  return `environ ${Math.round(sec / 60)} min`
}

export default function Recherche({ prefs, theme, setTheme, onTrouve, onAnnuler, onExclu, onRobot }) {
  const [elargi, setElargi] = useState(true) // une seule file : pas d'élargissement
  const [secondes, setSecondes] = useState(0)
  const [erreur, setErreur] = useState('')
  // Genre voulu indisponible : on propose l'autre genre, la personne choisit
  const [relache, setRelache] = useState(false) // a accepté l'autre genre
  const [proposition, setProposition] = useState(false) // question affichée
  const [patiente, setPatiente] = useState(false) // a choisi de patienter
  const [infoFile, setInfoFile] = useState({ estime: null, estimeTous: null, ralenti: false }) // estimation renvoyée par le serveur
  const [nbVoulu, setNbVoulu] = useState(null) // nombre de personnes du genre voulu en ligne (toutes occupées)
  const debutRecherche = useRef(Date.now())
  const voulu = prefs.cherche
  const autre = voulu === 'femme' ? 'homme' : 'femme'
  const prefsEffectives = relache ? { ...prefs, cherche: 'tous' } : prefs
  const fini = useRef(false)
  const debutPortee = useRef(0)

  // Entrée dans la file (et de nouveau si on change de critère).
  // 1) on écoute son canal personnel (le serveur y annonce la mise en relation),
  // 2) un seul appel à rejoindre, 3) puis une vérification toutes les ~10 s en secours.
  useEffect(() => {
    fini.current = false
    debutPortee.current = Date.now()
    let poll
    let arret = false
    let canal = null
    const suivant = (delai = 10000 + (Math.random() * 4000 - 2000)) => {
      if (arret || fini.current) return
      clearTimeout(poll)
      poll = setTimeout(() => {
        api
          .etat()
          .then(traiter)
          .catch(() => {})
          .finally(() => suivant())
      }, delai)
    }
    const traiter = (r) => {
      if (fini.current || !r) return
      if (r.statut === 'attente') setInfoFile({ estime: r.estime ?? null, estimeTous: r.estime_tous ?? null, ralenti: Boolean(r.ralenti) })
      if (r.statut === 'trouve') {
        fini.current = true
        clearTimeout(poll)
        alerteTrouve()
        onTrouve(r)
      } else if (r.statut === 'robot') {
        fini.current = true
        clearTimeout(poll)
        oublierVerification()
        onRobot()
      } else if (r.statut === 'exclu') {
        fini.current = true
        clearTimeout(poll)
        onExclu(r.jusqu_a)
      } else if (r.statut === 'limite') {
        fini.current = true
        clearTimeout(poll)
        setErreur('Tu as lancé beaucoup de discussions en peu de temps. Réessaie dans un moment.')
      } else if (r.statut === 'aucun') {
        // la place a expiré (ex. connexion coupée) : on se remet dans la file, en gardant sa place si possible
        api.rejoindre(prefsEffectives, elargi).then(traiter).catch(() => {})
      }
    }
    // Annonce instantanée : on confirme auprès du serveur (qui libère la place), sinon on utilise l'annonce
    const surAnnonce = (payload) => {
      if (fini.current) return
      api
        .etat()
        .then((r) => traiter(r?.statut === 'trouve' ? r : payload))
        .catch(() => traiter(payload))
    }
    const lancer = () =>
      api
        .rejoindre(prefsEffectives, elargi)
        .then((r) => {
          traiter(r)
          if (!fini.current) suivant()
        })
        .catch(() => setErreur('Connexion impossible. Vérifie ton réseau puis réessaie.'))

    topicPerso()
      .then((topic) => {
        if (arret) return
        let parti = false
        const demarrer = () => {
          if (parti || arret) return
          parti = true
          lancer()
        }
        canal = supabase.channel(topic, { config: { broadcast: { self: false } } })
        canal
          .on('broadcast', { event: 'trouve' }, ({ payload }) => payload?.statut === 'trouve' && surAnnonce(payload))
          .subscribe((st) => {
            if (st === 'SUBSCRIBED') demarrer()
          })
        // si Realtime tarde, on lance quand même (le serveur sera interrogé toutes les 10 s)
        setTimeout(demarrer, 3000)
      })
      .catch(() => lancer())
    return () => {
      arret = true
      clearTimeout(poll)
      if (canal) supabase.removeChannel(canal)
    }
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

  // Quand on propose l'autre genre : combien de personnes du genre voulu sont en ligne (et occupées)
  useEffect(() => {
    if (!proposition && !patiente) return
    let actif = true
    const lire = () =>
      api
        .enLigne(prefs.zone)
        .then((r) => {
          if (!actif || !r) return
          let n = voulu === 'femme' ? r.femmes : r.hommes
          if (typeof n !== 'number') return
          if (prefs.genre === voulu) n -= 1 // ne pas se compter soi-même
          setNbVoulu(Math.max(0, n))
        })
        .catch(() => {})
    lire()
    const t = setInterval(() => { if (!document.hidden) lire() }, 30000)
    return () => {
      actif = false
      clearInterval(t)
    }
  }, [proposition, patiente, voulu, prefs.genre, prefs.zone])

  const fem = voulu === 'femme'
  const zoneTxt = prefs.cible === 'diaspora' ? ' de la diaspora' : prefs.cible === 'pays' ? ' au Sénégal' : ''
  const phraseOccupes = zoneTxt
    ? fem ? `Aucune femme${zoneTxt} n’est libre pour l’instant.` : `Aucun homme${zoneTxt} n’est libre pour l’instant.`
    : nbVoulu === null
      ? fem ? 'Toutes les femmes sont prises pour l’instant.' : 'Tous les hommes sont pris pour l’instant.'
      : nbVoulu === 0
        ? fem ? 'Aucune femme n’est libre pour l’instant.' : 'Aucun homme n’est libre pour l’instant.'
        : nbVoulu === 1
          ? fem ? 'La seule femme en ligne est déjà en discussion.' : 'Le seul homme en ligne est déjà en discussion.'
          : fem ? `Les ${nbVoulu} femmes en ligne sont toutes en discussion.` : `Les ${nbVoulu} hommes en ligne sont tous en discussion.`

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} />
      <div className="corps centre etroit">
        <div className="attente" aria-hidden="true"><i /><i /><i /></div>
        <h2 style={{ fontSize: 22, margin: '24px 0 6px' }}>{erreur ? 'Oups' : 'On te trouve quelqu\'un'}</h2>
        {erreur && <div className="message-info" style={{ marginTop: 24 }}>{erreur}</div>}
        {!erreur && !relache && prefs.cherche !== 'tous' && infoFile.estime !== null && (
          <div className="estimations">
            <div className="mt mini">Attente estimée</div>
            <div className="estim-ligne">
              <span>{prefs.cherche === 'femme' ? '👩 Une femme' : '👨 Un homme'}{zoneTxt}</span>
              <b>{texteAttente(infoFile.estime)}</b>
            </div>
            {infoFile.estimeTous !== null && (
              <div className="estim-ligne">
                <span>🎲 {zoneTxt ? "Homme ou femme" : "Peu importe"}</span>
                <b className="vert">{texteAttente(infoFile.estimeTous)}</b>
              </div>
            )}
          </div>
        )}
        {!erreur && infoFile.ralenti && (
          <div className="message-info" style={{ marginTop: 16 }}>
            Tu as passé plusieurs personnes très vite. Pendant quelques minutes, les autres passent avant toi 🙂 Prends le temps de dire bonjour !
          </div>
        )}
        {!erreur && proposition && !relache && !patiente && (
          <div className="carte-action choix-genre" style={{ marginTop: 24 }}>
            <b>{phraseOccupes}</b>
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
            On continue de chercher {fem ? 'une femme' : 'un homme'}
            {nbVoulu > 0 ? ` (${nbVoulu} en ligne, ${nbVoulu === 1 ? (fem ? 'occupée' : 'occupé') : fem ? 'toutes occupées' : 'tous occupés'} pour l’instant)` : ''}.{' '}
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
