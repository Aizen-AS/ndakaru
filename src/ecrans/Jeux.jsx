import { useEffect, useState } from 'react'
import { analyser } from '../lib/filtre.js'

// Trois jeux à deux. Les coups passent par le même canal que les messages.
export const JEUX = {
  preferes: { nom: 'Tu préfères…', detail: 'Deux choix, chacun répond, on compare.' },
  verites: { nom: '2 vérités, 1 mensonge', detail: 'Trouve le mensonge parmi trois phrases.' },
  pfc: { nom: 'Pierre, feuille, ciseaux', detail: 'Le premier à 3 points gagne.' },
}

const QUESTIONS = [
  ['Thiéboudienne', 'Yassa'],
  ['Vivre à Dakar', 'Vivre à l’étranger'],
  ['Plage le dimanche', 'Grasse matinée'],
  ['Mbalax', 'Rap galsen'],
  ['Lutte', 'Foot'],
  ['Être riche et seul', 'Être pauvre et entouré'],
  ['Appel', 'Message'],
  ['Thé (ataya) toute la nuit', 'Dormir tôt'],
  ['Voyager seul', 'Voyager en groupe'],
  ['Savoir voler', 'Être invisible'],
  ['Mariage en grand', 'Mariage simple'],
  ['Travailler pour toi', 'Salarié avec bon salaire'],
  ['Série', 'Film'],
  ['Matin', 'Soir'],
  ['Ne plus jamais avoir chaud', 'Ne plus jamais avoir de coupure'],
  ['Connaître ton futur', 'Changer ton passé'],
  ['Mer', 'Campagne'],
  ['Ville calme', 'Ville animée'],
  ['Chien', 'Chat'],
  ['Dire toujours la vérité', 'Ne jamais être découvert'],
]

const COUPS = { pierre: '✊', feuille: '✋', ciseaux: '✌️' }
const BAT = { pierre: 'ciseaux', feuille: 'pierre', ciseaux: 'feuille' }

// Invitation reçue ou envoyée, affichée dans la discussion
export function CarteInvitation({ invitation, onAccepter, onRefuser }) {
  const j = JEUX[invitation.jeu]
  if (!j) return null
  if (invitation.de === 'moi') {
    return <div className="sys">Tu as proposé « {j.nom} ». En attente de sa réponse…</div>
  }
  return (
    <div className="carte-action">
      <div><b>On te propose un jeu : {j.nom}</b></div>
      <div className="mt petit">{j.detail}</div>
      <div className="ligne" style={{ marginTop: 10 }}>
        <button className="sec petit-bt" onClick={onRefuser}>Non merci</button>
        <button className="cta petit-bt" onClick={onAccepter}>Jouer</button>
      </div>
    </div>
  )
}

// Partie en cours, épinglée au-dessus de la zone de saisie.
// jeu = { id, type, inviteur (bool), graine }
// envoyer(payload) : envoie un coup ; abonner(fn) : reçoit les coups de l'autre
export function PartieEnCours({ jeu, envoyer, abonner, onQuitter }) {
  const [manche, setManche] = useState(0)
  const [coups, setCoups] = useState({}) // { [manche]: { moi, lui } }
  const [phrases, setPhrases] = useState({}) // 2V1M : { [manche]: { liste, mensonge } }
  const [score, setScore] = useState({ moi: 0, lui: 0 })
  const [reduit, setReduit] = useState(false)

  useEffect(
    () =>
      abonner((p) => {
        if (p.t === 'choix') setCoups((c) => ({ ...c, [p.manche]: { ...c[p.manche], lui: p.v } }))
        if (p.t === 'suite') setManche((m) => Math.max(m, p.manche))
        if (p.t === 'phrases') setPhrases((x) => ({ ...x, [p.manche]: { liste: p.liste.map((s) => analyser(s).texte), mensonge: p.mensonge } }))
      }),
    [abonner],
  )

  const c = coups[manche] || {}
  const choisir = (v) => {
    if (c.moi !== undefined) return
    setCoups((x) => ({ ...x, [manche]: { ...x[manche], moi: v } }))
    envoyer({ t: 'choix', manche, v })
  }
  const suite = () => {
    const m = manche + 1
    setManche(m)
    envoyer({ t: 'suite', manche: m })
  }

  // Score pierre-feuille-ciseaux
  useEffect(() => {
    if (jeu.type !== 'pfc') return
    let moi = 0
    let lui = 0
    Object.values(coups).forEach((x) => {
      if (x.moi && x.lui && x.moi !== x.lui) BAT[x.moi] === x.lui ? (moi += 1) : (lui += 1)
    })
    setScore({ moi, lui })
  }, [coups, jeu.type])

  const titre = JEUX[jeu.type]?.nom
  let contenu = null

  if (jeu.type === 'preferes') {
    const q = QUESTIONS[(jeu.graine + manche) % QUESTIONS.length]
    const fini = c.moi !== undefined && c.lui !== undefined
    contenu = (
      <>
        <div className="jeu-choix">
          {q.map((opt, i) => (
            <button key={opt} className={`jeu-bt ${c.moi === i ? 'on' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
              {opt}
              {fini && c.lui === i && <span className="jeu-lui">son choix</span>}
            </button>
          ))}
        </div>
        <div className="mt petit centre" style={{ marginTop: 8 }}>
          {!fini && (c.moi === undefined ? (c.lui !== undefined ? 'L’autre a répondu. À toi !' : 'Choisis une réponse.') : 'En attente de sa réponse…')}
          {fini && (c.moi === c.lui ? 'Même choix ! 🤝' : 'Pas le même choix. Explique-toi 😄')}
        </div>
        {fini && <button className="sec petit-bt" style={{ width: '100%', marginTop: 8 }} onClick={suite}>Question suivante</button>}
      </>
    )
  }

  if (jeu.type === 'pfc') {
    const fini = c.moi && c.lui
    const termine = score.moi >= 3 || score.lui >= 3
    let res = ''
    if (fini) res = c.moi === c.lui ? 'Égalité' : BAT[c.moi] === c.lui ? 'Gagné !' : 'Perdu'
    contenu = (
      <>
        <div className="mt petit centre">Toi {score.moi} – {score.lui} L’autre</div>
        {termine ? (
          <div className="centre" style={{ margin: '10px 0', fontWeight: 800 }}>{score.moi >= 3 ? 'Tu as gagné la partie 🏆' : 'L’autre a gagné la partie'}</div>
        ) : (
          <>
            <div className="jeu-choix trois">
              {Object.entries(COUPS).map(([k, e]) => (
                <button key={k} className={`jeu-bt ${c.moi === k ? 'on' : ''}`} disabled={Boolean(c.moi)} onClick={() => choisir(k)} aria-label={k}>
                  <span style={{ fontSize: 24 }}>{e}</span>
                </button>
              ))}
            </div>
            <div className="mt petit centre" style={{ marginTop: 8 }}>
              {!fini && (c.moi ? 'En attente de son coup…' : c.lui ? 'L’autre a joué. À toi !' : 'Joue ton coup.')}
              {fini && <>{COUPS[c.moi]} contre {COUPS[c.lui]} · <b>{res}</b></>}
            </div>
            {fini && <button className="sec petit-bt" style={{ width: '100%', marginTop: 8 }} onClick={suite}>Manche suivante</button>}
          </>
        )}
      </>
    )
  }

  if (jeu.type === 'verites') {
    // Le conteur alterne à chaque manche ; l'inviteur commence.
    const jeConte = (manche % 2 === 0) === jeu.inviteur
    const p = phrases[manche]
    contenu = jeConte ? (
      <Conteur key={manche} manche={manche} envoye={p} devine={c.lui} envoyer={(liste, mensonge) => {
        setPhrases((x) => ({ ...x, [manche]: { liste, mensonge } }))
        envoyer({ t: 'phrases', manche, liste, mensonge })
      }} onSuite={suite} />
    ) : (
      <Devineur p={p} choix={c.moi} onChoisir={choisir} onSuite={suite} />
    )
  }

  return (
    <div className="jeu">
      <div className="ligne" style={{ justifyContent: 'space-between' }}>
        <button className="jeu-titre" onClick={() => setReduit(!reduit)}>🎲 {titre} {reduit ? '▴' : '▾'}</button>
        <button className="lien petit" style={{ padding: 4 }} onClick={onQuitter}>Arrêter</button>
      </div>
      {!reduit && <div style={{ marginTop: 8 }}>{contenu}</div>}
    </div>
  )
}

function Conteur({ envoye, devine, envoyer, onSuite }) {
  const [liste, setListe] = useState(['', '', ''])
  const [mensonge, setMensonge] = useState(null)
  if (envoye) {
    return (
      <>
        {envoye.liste.map((s, i) => (
          <div key={i} className={`jeu-ligne ${devine !== undefined && i === envoye.mensonge ? 'faux' : ''}`}>{s}{i === envoye.mensonge && <span className="jeu-lui">mensonge</span>}</div>
        ))}
        <div className="mt petit centre" style={{ marginTop: 8 }}>
          {devine === undefined ? 'L’autre cherche le mensonge…' : devine === envoye.mensonge ? 'Trouvé ! Il/elle a vu clair.' : 'Raté ! Tu l’as eu(e) 😄'}
        </div>
        {devine !== undefined && <button className="sec petit-bt" style={{ width: '100%', marginTop: 8 }} onClick={onSuite}>À l’autre de raconter</button>}
      </>
    )
  }
  const pret = liste.every((s) => s.trim()) && mensonge !== null
  return (
    <>
      <div className="mt petit" style={{ marginBottom: 6 }}>Écris 2 vérités et 1 mensonge sur toi, puis coche le mensonge.</div>
      {liste.map((s, i) => (
        <div key={i} className="ligne" style={{ marginBottom: 6 }}>
          <input className="jeu-input" value={s} maxLength={120} placeholder={`Phrase ${i + 1}`} onChange={(e) => setListe(liste.map((x, j) => (j === i ? e.target.value : x)))} />
          <button className={`jeu-coche ${mensonge === i ? 'on' : ''}`} onClick={() => setMensonge(i)} aria-label="C’est le mensonge">{mensonge === i ? '✗' : '?'}</button>
        </div>
      ))}
      <button className="cta petit-bt" style={{ width: '100%' }} disabled={!pret} onClick={() => envoyer(liste.map((s) => analyser(s.trim()).texte), mensonge)}>
        Envoyer mes phrases
      </button>
    </>
  )
}

function Devineur({ p, choix, onChoisir, onSuite }) {
  if (!p) return <div className="mt petit centre">L’autre écrit ses 3 phrases…</div>
  return (
    <>
      <div className="mt petit" style={{ marginBottom: 6 }}>Laquelle est le mensonge ?</div>
      {p.liste.map((s, i) => (
        <button key={i} className={`jeu-ligne bt ${choix === i ? 'on' : ''} ${choix !== undefined && i === p.mensonge ? 'faux' : ''}`} disabled={choix !== undefined} onClick={() => onChoisir(i)}>
          {s}
        </button>
      ))}
      {choix !== undefined && (
        <>
          <div className="centre" style={{ marginTop: 8, fontWeight: 700 }}>{choix === p.mensonge ? 'Bien vu ! 🎯' : 'Raté, c’était l’autre phrase.'}</div>
          <button className="sec petit-bt" style={{ width: '100%', marginTop: 8 }} onClick={onSuite}>À toi de raconter</button>
        </>
      )}
    </>
  )
}
