import { useEffect, useRef, useState } from 'react'
import { supabase, api } from '../lib/api.js'
import { analyser } from '../lib/filtre.js'
import PanneauSignaler from './Signaler.jsx'
import { alerteMessage } from '../lib/appareil.js'
import Panneau from '../Panneau.jsx'
import { JEUX, CATEGORIES, CarteInvitation, PartieEnCours } from './Jeux.jsx'
import { PanneauContact, FicheContact } from './Contact.jsx'

const ABSENCE_MAX = 10000 // ms avant de considérer que l'autre est parti

function qui(salon) {
  const g = salon.partenaire?.genre
  const debut = g === 'homme' ? 'Un homme' : g === 'femme' ? 'Une femme' : 'Quelqu\'un'
  const z = salon.partenaire?.ville
  if (z === 'Invitation') return 'Ton ami(e) 👥'
  return debut
}

export default function Discussion({ prefs, salon, onFin, onSuivant, onQuitter }) {
  const [messages, setMessages] = useState([])
  const [texte, setTexte] = useState('')
  const [ecrit, setEcrit] = useState(false)
  const [statut, setStatut] = useState('connexion')
  const [confirmer, setConfirmer] = useState(false)
  const [signaler, setSignaler] = useState(false)
  const canal = useRef(null)
  const termine = useRef(false)
  const fil = useRef(null)
  const transcription = useRef([])
  const dernierEnvoi = useRef([])
  const timers = useRef({})
  const autre = salon.role === 'a' ? 'b' : 'a'

  // Garder contact (échange mutuel)
  // Garder contact : A fait une demande ; si B accepte, B renseigne son contact et l'envoie à A.
  const [panneau, setPanneau] = useState(null) // 'jeux' | { accepter: idDemande }
  const [demandeEnvoyee, setDemandeEnvoyee] = useState(false)
  const mesInvitations = useRef({})
  const sonContact = useRef(null)

  // Jeux
  const [jeu, setJeu] = useState(null)
  const jeuRef = useRef(null)
  const abonnesJeu = useRef(new Set())
  const abonnerJeu = useRef((f) => {
    abonnesJeu.current.add(f)
    return () => abonnesJeu.current.delete(f)
  }).current
  const majInvitation = (id, etat) => setMessages((l) => l.map((m) => (m.invitation?.id === id ? { ...m, invitation: { ...m.invitation, etat } } : m)))
  const envoyerEvt = (event, payload) => canal.current?.send({ type: 'broadcast', event, payload }).catch(() => {})

  const ajouter = (m) => {
    setMessages((l) => [...l, { id: Math.random().toString(36).slice(2), ...m }])
    if (m.de !== 'sys') {
      transcription.current = [...transcription.current, { de: m.de, texte: m.texte, t: new Date().toISOString() }].slice(-60)
    }
  }

  // Statistiques anonymes : durée et nombre de messages envoyés
  const debutDiscussion = useRef(0)
  const nbEnvoyes = useRef(0)
  const statsEnvoyees = useRef(false)
  const envoyerStats = () => {
    if (statsEnvoyees.current || !debutDiscussion.current) return
    statsEnvoyees.current = true
    api.compter('fin', (Date.now() - debutDiscussion.current) / 1000)
    api.compter('messages', nbEnvoyes.current)
  }

  const terminer = (raison, prevenir = true) => {
    if (termine.current) return
    termine.current = true
    envoyerStats()
    if (prevenir && canal.current) {
      canal.current.send({ type: 'broadcast', event: 'quitte', payload: {} }).catch(() => {})
    }
    setTimeout(() => {
      if (canal.current) supabase.removeChannel(canal.current)
    }, 300)
    return { raison, transcription: transcription.current, contact: sonContact.current }
  }

  useEffect(() => {
    const ch = supabase.channel(`salon:${salon.salon}`, {
      config: { broadcast: { self: false }, presence: { key: salon.role } },
    })
    canal.current = ch
    let vu = false

    ch.on('broadcast', { event: 'msg' }, ({ payload }) => {
      if (termine.current) return
      const r = analyser(payload?.texte)
      if (!r.texte.trim()) return
      setEcrit(false)
      ajouter({ de: 'autre', texte: r.texte })
      alerteMessage()
      if (r.mineur) {
        ajouter({ de: 'sys', alerte: true, texte: 'L\'autre personne semble avoir moins de 18 ans. La discussion est arrêtée.' })
        const f = terminer('mineur_autre')
        setTimeout(() => onFin(f), 1800)
      }
    })
      .on('broadcast', { event: 'contact' }, ({ payload }) => {
        if (termine.current || !payload) return
        if (payload.etape === 'demande') {
          ajouter({ de: 'sys', demande: { id: Math.random().toString(36).slice(2, 10), etat: 'attente' } })
          alerteMessage()
        } else if (payload.etape === 'refus') {
          setDemandeEnvoyee(false)
          ajouter({ de: 'sys', texte: 'L\'autre ne souhaite pas garder contact pour l\'instant.' })
        } else if (payload.etape === 'donnees') {
          const c = { type: String(payload.type || ''), valeur: analyser(String(payload.valeur || '').slice(0, 60)).texte }
          sonContact.current = c
          ajouter({ de: 'sys', texte: 'L\'autre a accepté et t\'a envoyé son contact 🎉' })
          ajouter({ de: 'sys', fiche: c })
          alerteMessage()
        }
      })
      .on('broadcast', { event: 'jeu' }, ({ payload: p }) => {
        if (termine.current || !p) return
        if (p.t === 'invite' && JEUX[p.jeu]) {
          ajouter({ de: 'sys', invitation: { id: p.id, jeu: p.jeu, graine: p.graine, de: 'autre', etat: 'attente' } })
          alerteMessage()
        } else if (p.t === 'accepte') {
          const inv = mesInvitations.current[p.id]
          if (inv && !jeuRef.current) {
            majInvitation(p.id, 'acceptee')
            const j = { id: p.id, type: inv.jeu, graine: inv.graine, inviteur: true }
            jeuRef.current = j
            setJeu(j)
          }
        } else if (p.t === 'refuse') {
          majInvitation(p.id, 'refusee')
          ajouter({ de: 'sys', texte: 'L\'autre n\'a pas envie de jouer pour l\'instant.' })
        } else if (p.t === 'quitte') {
          if (jeuRef.current?.id === p.id) {
            jeuRef.current = null
            setJeu(null)
            ajouter({ de: 'sys', texte: 'L\'autre a arrêté le jeu.' })
          }
        } else if (jeuRef.current?.id === p.id) {
          abonnesJeu.current.forEach((f) => f(p))
        }
      })
      .on('broadcast', { event: 'ecrit' }, () => {
        setEcrit(true)
        clearTimeout(timers.current.ecrit)
        timers.current.ecrit = setTimeout(() => setEcrit(false), 3500)
      })
      .on('broadcast', { event: 'quitte' }, () => {
        const f = terminer('parti', false)
        if (f) onFin(f)
      })
      .on('presence', { event: 'sync' }, () => {
        const present = Boolean(ch.presenceState()[autre])
        if (present) {
          vu = true
          clearTimeout(timers.current.absent)
          setStatut('ok')
          if (!debutDiscussion.current) debutDiscussion.current = Date.now()
        } else if (vu && !termine.current) {
          setStatut('perdu')
          clearTimeout(timers.current.absent)
          timers.current.absent = setTimeout(() => {
            const f = terminer('perdu', false)
            if (f) onFin(f)
          }, ABSENCE_MAX)
        }
      })
      .subscribe(async (s) => {
        if (s === 'SUBSCRIBED') {
          await ch.track({ depuis: Date.now() })
        }
      })

    // si l'autre n'arrive jamais
    timers.current.arrivee = setTimeout(() => {
      if (!vu && !termine.current) {
        const f = terminer('perdu', false)
        if (f) onFin(f)
      }
    }, 20000)

    const ping = setInterval(() => api.ping(prefs.zone, 'discussion', salon.salon), 30000)
    api.ping(prefs.zone, 'discussion', salon.salon)

    const avantDepart = () => {
      ch.send({ type: 'broadcast', event: 'quitte', payload: {} })
    }
    window.addEventListener('pagehide', avantDepart)

    return () => {
      clearInterval(ping)
      Object.values(timers.current).forEach(clearTimeout)
      window.removeEventListener('pagehide', avantDepart)
      if (!termine.current) {
        termine.current = true
        envoyerStats()
        ch.send({ type: 'broadcast', event: 'quitte', payload: {} }).catch(() => {})
        setTimeout(() => supabase.removeChannel(ch), 300)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.salon])

  useEffect(() => {
    if (fil.current) fil.current.scrollTop = fil.current.scrollHeight
  }, [messages, ecrit])

  const majDemande = (id, etat) => setMessages((l) => l.map((m) => (m.demande?.id === id ? { ...m, demande: { ...m.demande, etat } } : m)))

  function demanderContact() {
    if (demandeEnvoyee || termine.current) return
    setDemandeEnvoyee(true)
    api.compter('contact_demande')
    envoyerEvt('contact', { etape: 'demande' })
    ajouter({ de: 'sys', texte: 'Demande envoyée. Si l\'autre accepte, tu recevras son contact ici.' })
  }

  function refuserDemande(id) {
    majDemande(id, 'refusee')
    envoyerEvt('contact', { etape: 'refus' })
  }

  function envoyerMonContact(id, c) {
    setPanneau(null)
    majDemande(id, 'acceptee')
    api.compter('contact_envoye')
    envoyerEvt('contact', { etape: 'donnees', ...c })
    ajouter({ de: 'sys', texte: 'Ton contact a été envoyé ✓' })
  }

  function inviterJeu(type) {
    setPanneau(null)
    if (jeuRef.current) return
    const inv = { id: Math.random().toString(36).slice(2, 10), jeu: type, graine: Math.floor(Math.random() * 1000), de: 'moi', etat: 'attente' }
    mesInvitations.current[inv.id] = inv
    ajouter({ de: 'sys', invitation: inv })
    envoyerEvt('jeu', { t: 'invite', id: inv.id, jeu: inv.jeu, graine: inv.graine })
  }

  function repondreJeu(inv, oui) {
    majInvitation(inv.id, oui ? 'acceptee' : 'refusee')
    envoyerEvt('jeu', { t: oui ? 'accepte' : 'refuse', id: inv.id })
    if (oui) {
      api.compter('jeu')
      const j = { id: inv.id, type: inv.jeu, graine: inv.graine, inviteur: false }
      jeuRef.current = j
      setJeu(j)
    }
  }

  function quitterJeu() {
    if (jeuRef.current) envoyerEvt('jeu', { t: 'quitte', id: jeuRef.current.id })
    jeuRef.current = null
    setJeu(null)
  }

  function envoyer() {
    const brut = texte.trim()
    if (!brut || termine.current || statut === 'connexion') return
    const maintenant = Date.now()
    dernierEnvoi.current = dernierEnvoi.current.filter((t) => maintenant - t < 60000)
    if (dernierEnvoi.current.length >= 30 || maintenant - (dernierEnvoi.current.at(-1) || 0) < 400) {
      ajouter({ de: 'sys', texte: 'Doucement 🙂 Attends un instant avant d\'envoyer.' })
      return
    }
    const r = analyser(brut)
    setTexte('')
    if (r.mineur) {
      ajouter({ de: 'sys', alerte: true, texte: 'Ndakaru est réservé aux personnes de 18 ans et plus. La discussion est arrêtée.' })
      const f = terminer('mineur_moi')
      setTimeout(() => onFin(f), 2000)
      return
    }
    dernierEnvoi.current.push(maintenant)
    canal.current?.send({ type: 'broadcast', event: 'msg', payload: { texte: r.texte } })
    nbEnvoyes.current += 1
    ajouter({ de: 'moi', texte: r.texte })
    if (r.masque) {
      ajouter({ de: 'sys', alerte: true, texte: 'Une partie de ton message a été masquée : les insultes ne sont pas autorisées.' })
    }
  }

  const dernierEcrit = useRef(0)
  function onSaisie(v) {
    setTexte(v.slice(0, 1000))
    const n = Date.now()
    if (n - dernierEcrit.current > 2000 && canal.current && !termine.current) {
      dernierEcrit.current = n
      canal.current.send({ type: 'broadcast', event: 'ecrit', payload: {} }).catch(() => {})
    }
  }

  // Échap = Suivant (deux fois pour confirmer), comme sur ordinateur
  const suivantRef = useRef(null)
  useEffect(() => {
    const touche = (e) => {
      if (e.key === 'Escape' && !panneau && !signaler) suivantRef.current?.()
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [panneau, signaler])

  function suivant() {
    if (!confirmer) {
      setConfirmer(true)
      clearTimeout(timers.current.confirmer)
      timers.current.confirmer = setTimeout(() => setConfirmer(false), 3000)
      return
    }
    terminer('suivant')
    onSuivant()
  }
  suivantRef.current = suivant

  return (
    <div className="ecran discussion">
      <div className="barre">
        <button
          className="rond"
          aria-label="Quitter"
          onClick={() => {
            terminer('quitte')
            onQuitter()
          }}
        >
          ✕
        </button>
        <div className="qui">
          <b>{qui(salon)}</b>
          <div className="mt petit">
            {statut === 'connexion' ? 'Connexion…' : statut === 'perdu' ? 'Connexion perdue, on attend son retour…' : 'En ligne'}
          </div>
        </div>
        <div className="actions">
          <button className={`act ${demandeEnvoyee ? 'fait' : ''}`} aria-label="Garder contact" disabled={demandeEnvoyee} onClick={demanderContact}>
            <span>🤝</span><em className="court">{demandeEnvoyee ? 'Envoyé' : 'Contact'}</em><em className="long">{demandeEnvoyee ? 'Demande envoyée' : 'Garder contact'}</em>
          </button>
          <button className="act" aria-label="Jouer" onClick={() => setPanneau('jeux')}>
            <span>🎲</span><em>Jouer</em>
          </button>
          <button className="act" aria-label="Signaler" onClick={() => setSignaler(true)}>
            <span>⚑</span><em>Signaler</em>
          </button>
        </div>
      </div>

      <div className="fil" ref={fil}>
        <div className="sys">Vous êtes connectés. Dis bonjour 👋</div>
        {salon.communs?.length > 0 && (
          <div className="sys">Vous avez tous les deux choisi <b style={{ color: 'var(--tx)' }}>{salon.communs.join(', ')}</b></div>
        )}
        {messages.map((m) =>
          m.fiche ? (
            <FicheContact key={m.id} contact={m.fiche} />
          ) : m.demande ? (
            m.demande.etat === 'attente' ? (
              <div key={m.id} className="carte-action">
                <div><b>L’autre aimerait garder contact avec toi</b></div>
                <div className="mt petit">Si tu acceptes, tu choisis le contact à lui envoyer (WhatsApp, Snap, Insta…).</div>
                <div className="ligne" style={{ marginTop: 10 }}>
                  <button className="sec petit-bt" onClick={() => refuserDemande(m.demande.id)}>Refuser</button>
                  <button className="cta petit-bt" onClick={() => setPanneau({ accepter: m.demande.id })}>Accepter</button>
                </div>
              </div>
            ) : m.demande.etat === 'refusee' ? (
              <div key={m.id} className="sys">Tu as refusé de garder contact.</div>
            ) : null
          ) : m.invitation ? (
            m.invitation.etat === 'attente' ? (
              <CarteInvitation key={m.id} invitation={m.invitation} onAccepter={() => repondreJeu(m.invitation, true)} onRefuser={() => repondreJeu(m.invitation, false)} />
            ) : m.invitation.etat === 'acceptee' ? (
              <div key={m.id} className="sys">Partie lancée : {JEUX[m.invitation.jeu]?.nom}</div>
            ) : null
          ) : m.de === 'sys' ? (
            <div key={m.id} className={`sys ${m.alerte ? 'alerte' : ''}`}>{m.texte}</div>
          ) : (
            <div key={m.id} className={`bulle ${m.de === 'moi' ? 'moi' : 'lui'}`}>{m.texte}</div>
          ),
        )}
      </div>
      <div className="ecrit">{ecrit ? 'En train d\'écrire…' : ''}</div>

      {jeu && <PartieEnCours key={jeu.id} jeu={jeu} envoyer={(p) => envoyerEvt('jeu', { ...p, id: jeu.id })} abonner={abonnerJeu} onQuitter={quitterJeu} />}

      <div className="saisie">
        <button className={`suivant ${confirmer ? 'confirme' : ''}`} onClick={suivant}>
          {confirmer ? 'Sûr ?' : 'Suivant'}
          <kbd>Échap</kbd>
        </button>
        <textarea
          rows={1}
          value={texte}
          placeholder="Message…"
          enterKeyHint="send"
          onChange={(e) => onSaisie(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              envoyer()
            }
          }}
        />
        <button className="envoyer" aria-label="Envoyer" disabled={!texte.trim()} onClick={envoyer}><span>➤</span><em>Envoyer</em></button>
      </div>

      {panneau === 'jeux' && (
        <Panneau onFermer={() => setPanneau(null)}>
          <h3>Jouer à deux</h3>
          <div className="mt petit" style={{ margin: '6px 0 4px' }}>L’autre reçoit une invitation et peut accepter ou refuser.</div>
          {jeu && <div className="mt petit" style={{ color: 'var(--err)' }}>Une partie est déjà en cours. Arrête-la pour en lancer une autre.</div>}
          {CATEGORIES.map(([cat, titre]) => (
            <div key={cat}>
              <div className="lab">{titre.toUpperCase()}</div>
              <div className="grille-jeux">
                {Object.entries(JEUX).filter(([, j]) => j.cat === cat).map(([id, j]) => (
                  <button key={id} className="option tuile" disabled={Boolean(jeu)} onClick={() => inviterJeu(id)}>
                    <b>{j.nom}</b>
                    <div className="mt petit">{j.detail}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </Panneau>
      )}
      {panneau?.accepter && (
        <PanneauContact onValider={(c) => envoyerMonContact(panneau.accepter, c)} onFermer={() => setPanneau(null)} />
      )}

      {signaler && (
        <PanneauSignaler
          onFermer={() => setSignaler(false)}
          onSignaler={async (motif) => {
            await api.signaler(salon.salon, motif, transcription.current).catch(() => {})
            const f = terminer('signale')
            onFin({ ...f, signale: true })
          }}
        />
      )}
    </div>
  )
}
