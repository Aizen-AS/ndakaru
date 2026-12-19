import { useEffect, useRef, useState } from 'react'
import { supabase, api } from '../lib/api.js'
import { analyser } from '../lib/filtre.js'
import PanneauSignaler from './Signaler.jsx'
import { alerteMessage } from '../lib/appareil.js'
import Panneau from '../Panneau.jsx'
import { JEUX, CATEGORIES, EN_HAUT, CarteInvitation, PartieEnCours, numeroJeu } from './Jeux.jsx'
import { PanneauContact, FicheContact } from './Contact.jsx'
import { sauverEnCours, finirEnCours, RETOUR_AUTO_MS } from '../lib/reprise.js'

const ABSENCE_MAX = RETOUR_AUTO_MS // l'autre a peut-être actualisé : on lui laisse 1 min pour revenir

function qui(salon) {
  const g = salon.partenaire?.genre
  const debut = g === 'homme' ? 'Un homme' : g === 'femme' ? 'Une femme' : 'Quelqu\'un'
  const z = salon.partenaire?.ville
  if (z === 'Invitation') return 'Ton ami(e) 👥'
  if (z === 'Diaspora') return `${debut} · 🌍 Diaspora`
  return debut
}

export default function Discussion({ prefs, salon, restaurer, onFin, onSuivant, onQuitter }) {
  const initiaux = () => {
    if (!restaurer?.messages?.length) return []
    return [
      ...restaurer.messages.map((m, i) => ({ ...m, id: `r${i}` })),
      { id: 'reprise', de: 'sys', texte: restaurer.demande ? 'Discussion reprise 👋 Tes anciens messages sont au-dessus.' : 'Te revoilà 👋 La discussion continue.' },
    ]
  }
  const [messages, setMessages] = useState(initiaux)
  const [texte, setTexte] = useState('')
  const [ecrit, setEcrit] = useState(false)
  const [statut, setStatut] = useState('connexion')
  const [confirmer, setConfirmer] = useState(false)
  const [signaler, setSignaler] = useState(false)
  // Répondre à un message précis
  const [reponse, setReponse] = useState(null) // { id, texte, de }
  const [eclaire, setEclaire] = useState(null)
  const zoneSaisie = useRef(null)
  const messagesRef = useRef(messages)
  const canal = useRef(null)
  const pause = useRef(false)
  const termine = useRef(false)
  const fil = useRef(null)
  const transcription = useRef((restaurer?.messages || []).map((m) => ({ de: m.de, texte: m.texte, t: '' })).slice(-60))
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

  // Réactions : { moi: emoji | null, lui: emoji | null } sur chaque message
  const majReaction = (mid, qui, e) =>
    setMessages((l) => {
      const n = l.map((m) => (m.mid === mid ? { ...m, reac: { ...(m.reac || {}), [qui]: e } } : m))
      messagesRef.current = n
      return n
    })
  const reagir = (m, e) => {
    if (termine.current || !m.mid) return
    const nouveau = m.reac?.moi === e ? null : e
    majReaction(m.mid, 'moi', nouveau)
    envoyerEvt('react', { mid: m.mid, e: nouveau })
  }

  const nouvelId = () => Math.random().toString(36).slice(2, 12)
  const ajouter = (m) => {
    setMessages((l) => {
      const n = [...l, { id: nouvelId(), ...m }]
      messagesRef.current = n
      return n
    })
    if (m.de !== 'sys') {
      transcription.current = [...transcription.current, { de: m.de, texte: m.texte, t: new Date().toISOString() }].slice(-60)
    }
  }

  // Statistiques anonymes : durée et nombre de messages envoyés
  const debutDiscussion = useRef(restaurer?.debut || 0)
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
    // « Zap » : quitter soi-même une discussion de moins de 20 s (3 zaps en 10 min = fin de file 3 min)
    if ((raison === 'suivant' || raison === 'quitte') && debutDiscussion.current && Date.now() - debutDiscussion.current < 20000 && !restaurer) {
      api.compter('zap')
    }
    envoyerStats()
    finirEnCours(raison, salon, messagesRef.current)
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
    const perdre = () => {
      if (termine.current) return
      setStatut('perdu')
      clearTimeout(timers.current.absent)
      timers.current.absent = setTimeout(() => {
        const f = terminer('perdu', false)
        if (f) onFin(f)
      }, ABSENCE_MAX)
    }

    ch.on('broadcast', { event: 'msg' }, ({ payload }) => {
      if (termine.current) return
      const r = analyser(payload?.texte)
      if (!r.texte.trim()) return
      setEcrit(false)
      // Citation : on reprend le message d'origine chez nous (jamais le texte envoyé par l'autre)
      let rep = null
      const idRep = typeof payload?.rep === 'string' ? payload.rep.slice(0, 20) : null
      if (idRep) {
        const orig = messagesRef.current.find((x) => x.mid === idRep)
        rep = orig ? { id: idRep, texte: orig.texte, de: orig.de } : { id: idRep, texte: 'Message', de: 'inconnu' }
      }
      const mid = typeof payload?.id === 'string' ? payload.id.slice(0, 20) : nouvelId()
      ajouter({ de: 'autre', texte: r.texte, mid, rep })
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
      .on('broadcast', { event: 'react' }, ({ payload: p }) => {
        if (termine.current || !p || typeof p.mid !== 'string') return
        const e = REACTIONS.includes(p.e) ? p.e : null
        majReaction(p.mid.slice(0, 20), 'lui', e)
      })
      .on('broadcast', { event: 'ecrit' }, () => {
        setEcrit(true)
        clearTimeout(timers.current.ecrit)
        timers.current.ecrit = setTimeout(() => setEcrit(false), 3500)
      })
      .on('broadcast', { event: 'pause' }, () => {
        if (termine.current) return
        if (!pause.current) ajouter({ de: 'sys', texte: 'L’autre s’est déconnecté. On attend son retour (1 min max)…' })
        pause.current = true
        perdre()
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
          if (pause.current) ajouter({ de: 'sys', texte: 'L’autre est de retour 👋' })
          pause.current = false
          setStatut('ok')
          if (!debutDiscussion.current) debutDiscussion.current = Date.now()
        } else if (vu && !termine.current) {
          perdre()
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
    }, restaurer ? 45000 : 20000)

    const ping = setInterval(() => api.ping(prefs.zone, 'discussion', salon.salon, prefs.genre), 40000)
    api.ping(prefs.zone, 'discussion', salon.salon, prefs.genre)

    // Page fermée ou actualisée : on prévient l'autre qu'on revient peut-être (pas « quitte »)
    const avantDepart = () => {
      if (termine.current) return
      sauverEnCours(salon, messagesRef.current, debutDiscussion.current)
      ch.send({ type: 'broadcast', event: 'pause', payload: {} })
    }
    window.addEventListener('pagehide', avantDepart)
    // Demander confirmation avant d'actualiser ou de fermer pendant une discussion
    const confirmerDepart = (e) => {
      if (termine.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', confirmerDepart)
    // Sauvegarde régulière pour pouvoir revenir après une actualisation
    const garde = setInterval(() => {
      if (!termine.current) sauverEnCours(salon, messagesRef.current, debutDiscussion.current)
    }, 4000)

    return () => {
      clearInterval(ping)
      Object.values(timers.current).forEach(clearTimeout)
      window.removeEventListener('pagehide', avantDepart)
      window.removeEventListener('beforeunload', confirmerDepart)
      clearInterval(garde)
      if (!termine.current) {
        termine.current = true
        envoyerStats()
        finirEnCours('quitte', salon, messagesRef.current)
        ch.send({ type: 'broadcast', event: 'quitte', payload: {} }).catch(() => {})
        setTimeout(() => supabase.removeChannel(ch), 300)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.salon])

  useEffect(() => {
    if (fil.current) fil.current.scrollTop = fil.current.scrollHeight
  }, [messages, ecrit])

  useEffect(() => {
    if (!termine.current) sauverEnCours(salon, messages, debutDiscussion.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages])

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
    api.compter('jeu_invite', numeroJeu(type))
    ajouter({ de: 'sys', invitation: inv })
    envoyerEvt('jeu', { t: 'invite', id: inv.id, jeu: inv.jeu, graine: inv.graine })
  }

  function repondreJeu(inv, oui) {
    majInvitation(inv.id, oui ? 'acceptee' : 'refusee')
    envoyerEvt('jeu', { t: oui ? 'accepte' : 'refuse', id: inv.id })
    if (!oui) api.compter('jeu_refus', numeroJeu(inv.jeu))
    if (oui) {
      api.compter('jeu', numeroJeu(inv.jeu))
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
    const mid = nouvelId()
    const rep = reponse
    setReponse(null)
    canal.current?.send({ type: 'broadcast', event: 'msg', payload: { texte: r.texte, id: mid, ...(rep ? { rep: rep.id } : {}) } })
    nbEnvoyes.current += 1
    ajouter({ de: 'moi', texte: r.texte, mid, rep })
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
      if (e.key !== 'Escape' || panneau || signaler) return
      // Échap annule d'abord la réponse en cours
      if (reponse) return setReponse(null)
      suivantRef.current?.()
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [panneau, signaler, reponse])

  function repondreA(m) {
    if (termine.current || !m.mid) return
    setReponse({ id: m.mid, texte: m.texte, de: m.de })
    setTimeout(() => zoneSaisie.current?.focus(), 0)
  }

  function allerA(id) {
    const el = fil.current?.querySelector(`[data-mid="${id}"]`)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setEclaire(id)
    setTimeout(() => setEclaire((x) => (x === id ? null : x)), 1300)
  }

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
            <Message key={m.id} m={m} eclaire={eclaire === m.mid} onRepondre={() => repondreA(m)} onCitation={allerA} onReagir={(e) => reagir(m, e)} />
          ),
        )}
      </div>
      <div className="ecrit">{ecrit ? 'En train d\'écrire…' : ''}</div>

      {jeu && <PartieEnCours key={jeu.id} jeu={jeu} envoyer={(p) => envoyerEvt('jeu', { ...p, id: jeu.id })} abonner={abonnerJeu} onQuitter={quitterJeu} />}

      {reponse && (
        <div className="reponse-barre">
          <div className="reponse-cite">
            <b>Réponse {reponse.de === 'moi' ? 'à ton message' : 'à l’autre'}</b>
            <span>{reponse.texte}</span>
          </div>
          <button className="reponse-fermer" aria-label="Annuler la réponse" onClick={() => setReponse(null)}>✕</button>
        </div>
      )}
      <div className="saisie">
        <button className={`suivant ${confirmer ? 'confirme' : ''}`} onClick={suivant}>
          {confirmer ? 'Sûr ?' : 'Suivant'}
          <kbd>Échap</kbd>
        </button>
        <textarea
          ref={zoneSaisie}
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
          <div className="lab">⭐ LES PLUS JOUÉS</div>
          <div className="grille-jeux">
            {EN_HAUT.filter((id) => JEUX[id]).map((id) => (
              <button key={id} className="option tuile" disabled={Boolean(jeu)} onClick={() => inviterJeu(id)}>
                <b>{JEUX[id].nom}</b>
                <div className="mt petit">{JEUX[id].detail}</div>
              </button>
            ))}
          </div>
          {CATEGORIES.map(([cat, titre]) => (
            <div key={cat}>
              <div className="lab">{titre.toUpperCase()}</div>
              <div className="grille-jeux">
                {Object.entries(JEUX).filter(([id, j]) => j.cat === cat && !EN_HAUT.includes(id)).map(([id, j]) => (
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

// Bulle de message avec citation, bouton « Répondre » (ordinateur) et glisser vers la droite (téléphone)
const REACTIONS = ['❤️', '😂', '😮', '😢', '🙏', '👍']

// Bulle de message : citation, répondre (glisser / bouton / double-clic), réagir (appui long / bouton)
function Message({ m, eclaire, onRepondre, onCitation, onReagir }) {
  const [dx, setDx] = useState(0)
  const [menu, setMenu] = useState(false)
  const [copie, setCopie] = useState(false)
  const depart = useRef(null)
  const appui = useRef(null)
  const moi = m.de === 'moi'
  const annulerAppui = () => clearTimeout(appui.current)
  const debut = (e) => {
    const t = e.touches[0]
    depart.current = { x: t.clientX, y: t.clientY, actif: null }
    annulerAppui()
    appui.current = setTimeout(() => {
      if (depart.current && !depart.current.actif) {
        depart.current.long = true
        setMenu(true)
        if (navigator.vibrate) navigator.vibrate(20)
      }
    }, 450)
  }
  const bouge = (e) => {
    const d = depart.current
    if (!d) return
    const t = e.touches[0]
    const x = t.clientX - d.x
    const y = t.clientY - d.y
    if (Math.abs(x) > 10 || Math.abs(y) > 10) annulerAppui()
    if (d.actif === null && (Math.abs(x) > 8 || Math.abs(y) > 8)) d.actif = x > 0 && Math.abs(x) > Math.abs(y) * 1.5
    if (d.actif) {
      d.dx = Math.max(0, Math.min(80, x))
      setDx(d.dx)
    }
  }
  const fin = (e) => {
    annulerAppui()
    if (depart.current?.long && e?.cancelable) e.preventDefault()
    if ((depart.current?.dx || 0) > 55) {
      onRepondre()
      if (navigator.vibrate) navigator.vibrate(15)
    }
    depart.current = null
    setDx(0)
  }
  const choisir = (e) => {
    onReagir(e)
    setMenu(false)
  }
  const copier = () => {
    navigator.clipboard?.writeText(m.texte).then(() => {
      setCopie(true)
      setTimeout(() => { setCopie(false); setMenu(false) }, 700)
    }).catch(() => setMenu(false))
  }
  const boutons = (
    <div className="bts-msg">
      <button className="bt-repondre" aria-label="Réagir" title="Réagir" onClick={() => setMenu((x) => !x)}>🙂</button>
      <button className="bt-repondre" aria-label="Répondre" title="Répondre" onClick={onRepondre}>↩</button>
    </div>
  )
  const reacs = [m.reac?.moi, m.reac?.lui].filter(Boolean)
  return (
    <div className={`ligne-msg ${moi ? 'a-moi' : 'a-lui'}${eclaire ? ' eclaire' : ''}${reacs.length ? ' avec-reac' : ''}`} data-mid={m.mid}>
      {moi && boutons}
      <div className="bulle-zone">
        {menu && (
          <>
            <div className="voile-reac" onClick={() => setMenu(false)} onTouchStart={(e) => { e.stopPropagation(); setMenu(false) }} />
            <div className={`menu-reac ${moi ? 'a-droite' : 'a-gauche'}`} role="menu">
              {REACTIONS.map((e) => (
                <button key={e} className={m.reac?.moi === e ? 'on' : ''} onClick={() => choisir(e)} aria-label={`Réagir ${e}`}>{e}</button>
              ))}
              <span className="sep" />
              <button className="txt" onClick={() => { setMenu(false); onRepondre() }}>↩</button>
              <button className="txt" onClick={copier}>{copie ? '✓' : '⧉'}</button>
            </div>
          </>
        )}
        <div
          className={`bulle ${moi ? 'moi' : 'lui'}`}
          style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}
          onTouchStart={debut}
          onTouchMove={bouge}
          onTouchEnd={fin}
          onTouchCancel={fin}
          onDoubleClick={onRepondre}
          onContextMenu={(e) => { e.preventDefault(); setMenu(true) }}
        >
          {dx > 20 && <span className="indice-repondre" style={{ opacity: Math.min(1, dx / 55) }}>↩</span>}
          {m.rep && (
            <button className="citation" onClick={() => onCitation(m.rep.id)}>
              <b>{m.rep.de === 'moi' ? 'Toi' : m.rep.de === 'autre' ? 'L’autre' : 'Message'}</b>
              <span>{m.rep.texte}</span>
            </button>
          )}
          {m.texte}
        </div>
        {reacs.length > 0 && (
          <button className="reacs" onClick={() => setMenu(true)} aria-label="Réactions">
            {reacs[0] === reacs[1] ? <>{reacs[0]}<em>2</em></> : reacs.map((e, i) => <span key={i}>{e}</span>)}
          </button>
        )}
      </div>
      {!moi && boutons}
    </div>
  )
}
