import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { analyser } from '../lib/filtre.js'
import Panneau from '../Panneau.jsx'
import { DEMANDE_MS } from '../lib/reprise.js'

const minutesRestantes = (depuis) => Math.max(1, Math.ceil((DEMANDE_MS - (Date.now() - new Date(depuis).getTime())) / 60000))
const quiEst = (g) => (g === 'homme' ? 'Un homme' : g === 'femme' ? 'Une femme' : 'Quelqu’un')

const MOTIFS_REFUS = {
  trop_ancienne: 'Cette discussion est trop ancienne.',
  pas_la_derniere: 'Tu ne peux reprendre que ta toute dernière discussion.',
  signale: 'Cette discussion a été signalée, elle ne peut pas être reprise.',
  exclu: 'Ton accès est suspendu pour le moment.',
  deja: 'Tu as déjà envoyé une demande pour cette discussion.',
  introuvable: 'Cette discussion n’existe plus.',
}

// Boutons de l'en-tête : dernière discussion + demandes reçues
export function BoutonsReprise({ reprises, onRejoindre }) {
  const [ouvert, setOuvert] = useState(null) // 'derniere' | 'demandes'
  const { recues = [], envoyee, derniere } = reprises || {}
  const maDemande = envoyee && derniere && envoyee.salon === derniere.salon.salon ? envoyee : null
  return (
    <>
      {derniere && (
        <button
          className={`rond rond-txt${maDemande?.statut === 'attente' ? ' attente' : ''}`}
          aria-label="Dernière discussion"
          title="Reprendre ta dernière discussion"
          onClick={() => setOuvert('derniere')}
        >
          ↩<span className="rond-lib">Dernière</span>
        </button>
      )}
      {recues.length > 0 && (
        <button className="rond cloche" aria-label="Demandes de reprise" onClick={() => setOuvert('demandes')}>
          🔔<span className="pastille">{recues.length}</span>
        </button>
      )}
      {ouvert === 'derniere' && derniere && (
        <PanneauDerniere derniere={derniere} maDemande={maDemande} onEnvoye={reprises.recharger} onFermer={() => setOuvert(null)} />
      )}
      {ouvert === 'demandes' && (
        <PanneauDemandes
          recues={recues}
          onRejoindre={(s) => {
            setOuvert(null)
            onRejoindre(s)
          }}
          onMaj={reprises.recharger}
          onFermer={() => setOuvert(null)}
        />
      )}
    </>
  )
}

function PanneauDerniere({ derniere, maDemande, onEnvoye, onFermer }) {
  const [note, setNote] = useState('')
  const [etat, setEtat] = useState('') // '' | 'envoi' | message d'erreur
  const g = derniere.salon.partenaire?.genre
  const apercu = derniere.messages.slice(-3)

  const envoyer = async () => {
    const r = analyser(note.trim())
    if (r.mineur) return setEtat('Ndakaru est réservé aux 18 ans et plus.')
    setEtat('envoi')
    try {
      const res = await api.demanderReprise(derniere.salon.salon, r.texte.slice(0, 140))
      if (!res?.ok) return setEtat(MOTIFS_REFUS[res?.raison] || 'Impossible d’envoyer la demande.')
      setEtat('')
      onEnvoye()
    } catch {
      setEtat('Pas de connexion. Réessaie.')
    }
  }

  return (
    <Panneau onFermer={onFermer}>
      <h3 style={{ margin: '4px 0 2px' }}>Ta dernière discussion</h3>
      <div className="mt petit">
        Avec {quiEst(g).toLowerCase()} · encore {minutesRestantes(derniere.fin)} min pour la reprendre
      </div>
      {apercu.length > 0 && (
        <div className="apercu-reprise">
          {apercu.map((m, i) => (
            <div key={i} className={`bulle ${m.de === 'moi' ? 'moi' : 'lui'}`}>{m.texte}</div>
          ))}
        </div>
      )}
      {maDemande ? (
        <div className="message-info" style={{ marginTop: 14 }}>
          {maDemande.statut === 'attente' && <>⏳ Demande envoyée. Si l’autre accepte, la discussion s’ouvrira toute seule ici.</>}
          {maDemande.statut === 'acceptee' && <>✅ Demande acceptée.</>}
          {(maDemande.statut === 'refusee' || maDemande.statut === 'expiree') && <>Ta demande n’a pas été acceptée. Ce n’est pas grave, d’autres personnes t’attendent 🙂</>}
        </div>
      ) : (
        <>
          <label className="lab" style={{ marginTop: 16, display: 'block' }}>UNE PETITE NOTE (FACULTATIF)</label>
          <textarea
            className="note-reprise"
            rows={2}
            maxLength={140}
            placeholder="Ex. : Désolé(e), j’ai actualisé sans faire exprès 😅"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="mt mini" style={{ textAlign: 'right' }}>{note.length}/140</div>
          {etat && etat !== 'envoi' && <div className="message-info alerte" style={{ marginTop: 8 }}>{etat}</div>}
          <button className="cta" style={{ marginTop: 12, width: '100%' }} disabled={etat === 'envoi'} onClick={envoyer}>
            {etat === 'envoi' ? 'Envoi…' : 'Demander à reprendre la discussion'}
          </button>
          <div className="mt mini" style={{ marginTop: 8, textAlign: 'center' }}>
            Une seule demande possible. L’autre peut accepter ou refuser pendant 20 minutes.
          </div>
        </>
      )}
    </Panneau>
  )
}

function PanneauDemandes({ recues, onRejoindre, onMaj, onFermer }) {
  const [occupe, setOccupe] = useState(null)
  const [erreur, setErreur] = useState('')
  useEffect(() => {
    if (recues.length === 0) onFermer()
  }, [recues.length, onFermer])

  const repondre = async (d, oui) => {
    setOccupe(d.id)
    setErreur('')
    try {
      const r = await api.repondreReprise(d.id, oui)
      if (oui && r?.ok && r.salon) {
        onRejoindre({ salon: r.salon, role: r.role, partenaire: { genre: d.genre || null }, communs: [] })
        return
      }
      if (oui && !r?.ok) setErreur('Cette demande a expiré.')
      onMaj()
    } catch {
      setErreur('Pas de connexion. Réessaie.')
    }
    setOccupe(null)
  }

  return (
    <Panneau onFermer={onFermer}>
      <h3 style={{ margin: '4px 0 12px' }}>Demandes pour reprendre une discussion</h3>
      {erreur && <div className="message-info alerte" style={{ marginBottom: 10 }}>{erreur}</div>}
      {recues.map((d) => (
        <div key={d.id} className="carte-action" style={{ marginBottom: 10 }}>
          <b>{quiEst(d.genre)} de ta dernière discussion veut la reprendre</b>
          {d.note ? <div className="note-recue">« {analyser(d.note).texte} »</div> : null}
          <div className="mt mini">Expire dans {minutesRestantes(d.cree)} min</div>
          <div className="ligne" style={{ marginTop: 10 }}>
            <button className="sec petit-bt" style={{ flex: 1 }} disabled={occupe === d.id} onClick={() => repondre(d, false)}>Refuser</button>
            <button className="cta petit-bt" style={{ flex: 1 }} disabled={occupe === d.id} onClick={() => repondre(d, true)}>Accepter</button>
          </div>
        </div>
      ))}
    </Panneau>
  )
}
