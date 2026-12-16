import { useEffect, useRef, useState } from 'react'
import { supabase, api } from '../lib/api.js'
import { analyser } from '../lib/filtre.js'
import { libelleDistance } from '../lib/villes.js'
import PanneauSignaler from './Signaler.jsx'

const ABSENCE_MAX = 10000 // ms avant de considérer que l'autre est parti

function qui(salon) {
  const g = salon.partenaire?.genre
  const debut = g === 'homme' ? 'Un homme' : g === 'femme' ? 'Une femme' : 'Quelqu\'un'
  return `${debut} · ${salon.partenaire?.ville || 'Sénégal'}`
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

  const ajouter = (m) => {
    setMessages((l) => [...l, { id: Math.random().toString(36).slice(2), ...m }])
    if (m.de !== 'sys') {
      transcription.current = [...transcription.current, { de: m.de, texte: m.texte, t: new Date().toISOString() }].slice(-60)
    }
  }

  const terminer = (raison, prevenir = true) => {
    if (termine.current) return
    termine.current = true
    if (prevenir && canal.current) {
      canal.current.send({ type: 'broadcast', event: 'quitte', payload: {} }).catch(() => {})
    }
    setTimeout(() => {
      if (canal.current) supabase.removeChannel(canal.current)
    }, 300)
    return { raison, transcription: transcription.current }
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
      if (r.mineur) {
        ajouter({ de: 'sys', alerte: true, texte: 'L\'autre personne semble avoir moins de 18 ans. La discussion est arrêtée.' })
        const f = terminer('mineur_autre')
        setTimeout(() => onFin(f), 1800)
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

    const ping = setInterval(() => api.ping(prefs.ville), 30000)
    api.ping(prefs.ville)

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
        ch.send({ type: 'broadcast', event: 'quitte', payload: {} }).catch(() => {})
        setTimeout(() => supabase.removeChannel(ch), 300)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.salon])

  useEffect(() => {
    if (fil.current) fil.current.scrollTop = fil.current.scrollHeight
  }, [messages, ecrit])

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
    ajouter({ de: 'moi', texte: r.texte })
    if (r.masque) {
      ajouter({ de: 'sys', alerte: true, texte: 'Une partie de ton message a été masquée : les numéros, liens, pseudos et insultes ne sont pas autorisés.' })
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

  return (
    <div className="ecran">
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
            {statut === 'connexion' ? 'Connexion…' : statut === 'perdu' ? 'Connexion perdue, on attend son retour…' : libelleDistance(prefs.ville, salon.partenaire?.ville)}
          </div>
        </div>
        <button className="rond" aria-label="Signaler" onClick={() => setSignaler(true)}>⚑</button>
      </div>

      <div className="fil" ref={fil}>
        <div className="sys">Vous êtes connectés. Dis bonjour 👋</div>
        {salon.communs?.length > 0 && (
          <div className="sys">Vous avez tous les deux choisi <b style={{ color: 'var(--tx)' }}>{salon.communs.join(', ')}</b></div>
        )}
        {messages.map((m) =>
          m.de === 'sys' ? (
            <div key={m.id} className={`sys ${m.alerte ? 'alerte' : ''}`}>{m.texte}</div>
          ) : (
            <div key={m.id} className={`bulle ${m.de === 'moi' ? 'moi' : 'lui'}`}>{m.texte}</div>
          ),
        )}
      </div>
      <div className="ecrit">{ecrit ? 'En train d\'écrire…' : ''}</div>

      <div className="saisie">
        <button className={`suivant ${confirmer ? 'confirme' : ''}`} onClick={suivant}>
          {confirmer ? 'Sûr ?' : 'Suivant'}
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
        <button className="envoyer" aria-label="Envoyer" disabled={!texte.trim()} onClick={envoyer}>➤</button>
      </div>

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
