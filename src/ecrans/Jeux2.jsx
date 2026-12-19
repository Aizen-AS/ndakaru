import { useEffect, useRef, useState } from 'react'
import { analyser } from '../lib/filtre.js'

// Deuxième série de jeux à deux. Mêmes règles que Jeux.jsx :
// - jeux à choix : choisir(v) / c = { moi, lui }
// - données libres : partager(manche, cle, valeur) -> donnees[manche]['moi_' + cle] / ['lui_' + cle]
// - jeux tour par tour : tour (liste des coups), jouerCoup(v), rejouer(), jeCommence

const Info = ({ children }) => <div className="mt petit centre" style={{ marginTop: 8 }}>{children}</div>
const Suite = ({ onClick, children }) => <button className="sec petit-bt" style={{ width: '100%', marginTop: 8 }} onClick={onClick}>{children}</button>
import { pris, melanger, rng } from './jeuxOutils.js'
import { FinQuestions, Progression } from './Jeux.jsx'

// ---------- Je n'ai jamais… ----------
const JAMAIS = ["Je n’ai jamais pris l’avion.", "Je n’ai jamais menti pour éviter un rendez-vous.", "Je n’ai jamais dormi en classe ou au travail.", "Je n’ai jamais envoyé un message à la mauvaise personne.", "Je n’ai jamais fait semblant d’être malade.", "Je n’ai jamais pleuré devant un film.", "Je n’ai jamais oublié l’anniversaire d’un proche.", "Je n’ai jamais regardé une série en une nuit.", "Je n’ai jamais eu un fou rire à un moment sérieux.", "Je n’ai jamais été amoureux(se) de quelqu’un qui ne le savait pas.", "Je n’ai jamais regretté un message juste après l’avoir envoyé.", "Je n’ai jamais menti sur mon âge.", "Je n’ai jamais quitté un groupe WhatsApp en douce.", "Je n’ai jamais stalké un ex sur les réseaux.", "Je n’ai jamais fait un mensonge qui a mal tourné.", "Je n’ai jamais eu peur de décevoir mes parents au point de leur cacher quelque chose.", "Je n’ai jamais changé d’avis sur quelque chose d’important.", "Je n’ai jamais pleuré au travail ou à l’école.", "Je n’ai jamais dit « je t’aime » sans le penser.", "Je n’ai jamais coupé les ponts avec un ami proche.", "Je n’ai jamais dépensé tout mon argent en une journée.", "Je n’ai jamais fait quelque chose d’illégal (même petit).", "Je n’ai jamais eu une conversation qui a changé ma vie.", "Je n’ai jamais demandé pardon alors que j’avais raison.", "Je n’ai jamais été jaloux(se) d’un(e) ami(e).", "Je n’ai jamais fait semblant d’aimer un cadeau.", "Je n’ai jamais été le dernier à apprendre une nouvelle importante.", "Je n’ai jamais eu un coup de foudre.", "Je n’ai jamais caché une relation à ma famille.", "Je n’ai jamais pensé à tout quitter pour partir loin.", "Je n’ai jamais parlé à un inconnu pendant des heures.", "Je n’ai jamais lu un livre en entier en une journée.", "Je n’ai jamais été trahi(e) par quelqu’un de proche.", "Je n’ai jamais fait le premier pas.", "Je n’ai jamais dormi dehors.", "Je n’ai jamais eu honte de quelque chose que j’ai posté.", "Je n’ai jamais menti dans un CV ou un dossier.", "Je n’ai jamais assisté à un grand Magal ou Gamou."]

export function JeuJamais({ jeu, manche, c, choisir, suite, terminer }) {
  const q = pris(JAMAIS, jeu.graine, manche)
  if (!q) return <FinQuestions total={JAMAIS.length} terminer={terminer} />
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <>
      <Progression manche={manche} total={JAMAIS.length} />
      <div className="jeu-q">« {q} »</div>
      <div className="jeu-choix">
        {['Déjà fait 🙋', 'Jamais 🙅'].map((opt, i) => (
          <button key={i} className={`jeu-bt ${c.moi === i ? 'on' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
            {opt}
            {fini && c.lui === i && <span className="jeu-lui">son choix</span>}
          </button>
        ))}
      </div>
      <Info>{fini ? (c.moi === c.lui ? 'Pareil ! 🤝' : c.lui === 0 ? 'L’autre l’a déjà fait… raconte ! 👀' : 'Toi oui, l’autre jamais. Raconte ! 😄') : c.moi === undefined ? 'Sois honnête 😏' : 'En attente de sa réponse…'}</Info>
      {fini && <Suite onClick={suite}>Phrase suivante</Suite>}
    </>
  )
}

// ---------- Vérité ----------
export const VERITES = ["Le dernier mensonge que tu as dit ?", "Une habitude bizarre que personne ne connaît ?", "Ton plus gros regret ?", "La chose la plus folle que tu as faite pour quelqu’un ?", "Ce que tu changerais chez toi si tu pouvais ?", "Ta plus grande peur ?", "Le dernier truc qui t’a fait pleurer ?", "La pire excuse que tu as inventée ?", "Le message que tu n’oses pas envoyer ?", "Qu’est-ce que tu caches le mieux aux gens ?", "Quelle relation passée t’a le plus marqué(e), et pourquoi ?", "Qu’est-ce que tu ne pardonnes pas facilement ?", "Quand as-tu été le plus déçu(e) de toi-même ?", "Quel jugement as-tu porté sur quelqu’un et regretté ensuite ?", "Qu’est-ce qui te rend jaloux(se), honnêtement ?", "De quoi as-tu le plus honte dans ton passé ?", "Quel rêve as-tu abandonné, et pourquoi ?", "Qu’est-ce que tu n’as jamais dit à tes parents ?", "Quel est le plus gros risque que tu as pris ?", "Qu’est-ce qui te fait douter de toi ?", "Quelle partie de ta vie tu montres le moins sur les réseaux ?", "As-tu déjà trahi la confiance de quelqu’un ? Raconte.", "Qu’est-ce que tu ferais différemment si personne ne te jugeait ?", "Quel est ton plus grand complexe ?", "Quelle est la décision dont tu doutes encore aujourd’hui ?", "Qu’est-ce qui te blesse le plus facilement ?", "Quel conseil n’as-tu pas suivi et tu le regrettes ?", "Qu’attends-tu vraiment d’une relation amoureuse ?", "Quel est le pire moment de ta vie que tu acceptes de partager ?", "Qui t’a le plus aidé(e) sans le savoir ?", "Quelle croyance as-tu changée en grandissant ?", "Qu’est-ce que tu fais pour te faire pardonner ?", "Quelle est la chose la plus courageuse que tu aies faite ?", "Qu’est-ce que tu aimerais entendre de quelqu’un, sans oser le demander ?", "Quand t’es-tu senti(e) vraiment incompris(e) ?"]

export function JeuVerite({ jeu, manche, suite, jeCommence, terminer }) {
  const q = pris(VERITES, jeu.graine, manche)
  if (!q) return <FinQuestions total={VERITES.length} terminer={terminer} />
  return (
    <>
      <Progression manche={manche} total={VERITES.length} />
      <div className="mt petit centre">{jeCommence ? 'À toi de répondre 🫣' : 'À l’autre de répondre 👀'}</div>
      <div className="jeu-q grand">{q}</div>
      <Info>Répondez dans la discussion. On a le droit de passer.</Info>
      <Suite onClick={suite}>{jeCommence ? 'Question suivante (à l’autre)' : 'Question suivante (à moi)'}</Suite>
    </>
  )
}

// ---------- Complète la phrase ----------
const DEBUTS = ["Le meilleur moment de ma journée, c’est…", "Je ne pourrais jamais vivre sans…", "Ce qui m’énerve le plus chez les gens, c’est…", "Si j’étais président(e), je…", "Le week-end parfait, c’est…", "Dans 10 ans, je serai…", "Le meilleur conseil qu’on m’a donné : …", "Je me sens vraiment moi-même quand…", "La chose que je regrette de ne pas avoir dite, c’est…", "Ce que j’aimerais qu’on comprenne de moi, c’est…", "Le plus grand mensonge qu’on raconte aux jeunes, c’est…", "J’ai changé d’avis sur… le jour où…", "Pour moi, réussir sa vie, c’est…", "Ce que l’argent ne pourra jamais acheter, c’est…", "Je perds patience quand…", "La qualité que je cherche chez un(e) ami(e), c’est…", "Mon plus grand combat en ce moment, c’est…", "Si je pouvais effacer une seule chose de ma vie, ce serait…", "Le Sénégal serait parfait si…", "Ce qui me fait peur dans l’avenir, c’est…", "Le jour où j’ai été le plus fier / la plus fière de moi, c’est…", "L’amour, pour moi, c’est…", "J’aimerais avoir le courage de…", "Ce que mes parents ont fait de mieux pour moi, c’est…", "On me dit souvent que je suis… mais en vrai…", "Si je devais écrire un livre, il parlerait de…", "La chose qui me calme toujours, c’est…", "Ce que je ne ferai jamais, même pour beaucoup d’argent, c’est…", "Le défaut que je pardonne le plus facilement, c’est…", "Une chose que je veux transmettre à mes enfants : …"]

export function JeuComplete({ jeu, manche, donnees, partager, suite, terminer }) {
  const d = donnees[manche] || {}
  const [txt, setTxt] = useState('')
  const debut = pris(DEBUTS, jeu.graine, manche)
  if (!debut) return <FinQuestions total={DEBUTS.length} terminer={terminer} />
  const fini = d.moi_x !== undefined && d.lui_x !== undefined
  return (
    <>
      <Progression manche={manche} total={DEBUTS.length} />
      <div className="jeu-q">{debut}</div>
      {d.moi_x === undefined ? (
        <div className="ligne">
          <input className="jeu-input" value={txt} maxLength={100} placeholder="Ta réponse" onChange={(e) => setTxt(e.target.value)} />
          <button className="cta petit-bt" disabled={!txt.trim()} onClick={() => partager(manche, 'x', analyser(txt.trim()).texte)}>OK</button>
        </div>
      ) : fini ? (
        <>
          <div className="jeu-ligne"><b>Toi :</b> {d.moi_x}</div>
          <div className="jeu-ligne"><b>L’autre :</b> {d.lui_x}</div>
        </>
      ) : (
        <Info>Réponse envoyée. On attend l’autre… (les réponses s’affichent en même temps)</Info>
      )}
      {d.moi_x === undefined && d.lui_x !== undefined && <Info>L’autre a répondu. À toi !</Info>}
      {fini && <Suite onClick={suite}>Phrase suivante</Suite>}
    </>
  )
}

// ---------- Calcul mental ----------
function calcul(graine, manche) {
  const r = rng(graine * 31 + manche * 7 + 3)
  const op = ['+', '−', '×'][Math.floor(r() * 3)]
  let a
  let b
  if (op === '+') { a = 10 + Math.floor(r() * 90); b = 10 + Math.floor(r() * 90) }
  if (op === '−') { a = 30 + Math.floor(r() * 70); b = 5 + Math.floor(r() * (a - 10)) }
  if (op === '×') { a = 3 + Math.floor(r() * 10); b = 3 + Math.floor(r() * 13) }
  const res = op === '+' ? a + b : op === '−' ? a - b : a * b
  return { texte: `${a} ${op} ${b}`, res }
}

export function JeuCalcul({ jeu, manche, donnees, partager, suite }) {
  const depart = useRef({})
  if (!depart.current[manche]) depart.current[manche] = Date.now()
  const [txt, setTxt] = useState('')
  const [faux, setFaux] = useState(false)
  const q = calcul(jeu.graine, manche)
  const d = donnees[manche] || {}
  const moi = d.moi_t
  const lui = d.lui_t
  // score : manches précédentes terminées
  let sm = 0
  let sl = 0
  Object.values(donnees).forEach((x) => {
    if (x?.moi_t === undefined || x?.lui_t === undefined) return
    if (x.moi_t < x.lui_t) sm += 1
    else if (x.lui_t < x.moi_t) sl += 1
  })
  const fini = moi !== undefined && lui !== undefined
  const essayer = () => {
    if (Number(txt) === q.res) partager(manche, 't', Date.now() - depart.current[manche])
    else { setFaux(true); setTimeout(() => setFaux(false), 700) }
    setTxt('')
  }
  const sec = (ms) => (ms >= 99999 ? 'passé' : `${(ms / 1000).toFixed(1)} s`)
  return (
    <>
      <div className="mt petit centre">Toi {sm} – {sl} L’autre</div>
      <div className="calcul">{q.texte} = ?</div>
      {moi === undefined ? (
        <div className="ligne">
          <input className={`jeu-input ${faux ? 'faux-input' : ''}`} inputMode="numeric" value={txt} placeholder={faux ? 'Faux, réessaie' : 'Ta réponse'}
            onChange={(e) => setTxt(e.target.value.replace(/[^\d-]/g, '').slice(0, 5))} onKeyDown={(e) => e.key === 'Enter' && txt && essayer()} />
          <button className="cta petit-bt" disabled={!txt} onClick={essayer}>OK</button>
          <button className="sec petit-bt" onClick={() => partager(manche, 't', 99999)}>Passer</button>
        </div>
      ) : !fini ? (
        <Info>{moi >= 99999 ? 'Tu as passé.' : `Trouvé en ${sec(moi)} !`} On attend l’autre…</Info>
      ) : null}
      {moi === undefined && lui !== undefined && lui < 99999 && <Info>L’autre a déjà trouvé ! Vite 😬</Info>}
      {fini && (
        <>
          <Info>Toi {sec(moi)} · L’autre {sec(lui)} — <b>{moi < lui ? 'Point pour toi 🏆' : lui < moi ? 'Point pour l’autre' : 'Égalité'}</b> (réponse : {q.res})</Info>
          <Suite onClick={suite}>Calcul suivant</Suite>
        </>
      )}
    </>
  )
}

// ---------- Réflexes ----------
export function JeuReflexes({ jeu, manche, donnees, partager, suite }) {
  const depart = useRef({})
  if (!depart.current[manche]) depart.current[manche] = Date.now()
  const delai = 2000 + ((jeu.graine * 7 + manche * 13) % 30) * 100
  const vertA = depart.current[manche] + delai
  const [, tic] = useState(0)
  const d = donnees[manche] || {}
  const moi = d.moi_r
  const lui = d.lui_r
  useEffect(() => {
    if (moi !== undefined) return undefined
    const t = setInterval(() => tic((x) => x + 1), 50)
    return () => clearInterval(t)
  }, [moi, manche])
  const vert = Date.now() >= vertA
  const toucher = () => {
    if (moi !== undefined) return
    partager(manche, 'r', vert ? Date.now() - vertA : -1)
  }
  let sm = 0
  let sl = 0
  const gagne = (a, b) => (a === -1 && b === -1 ? 0 : a === -1 ? -1 : b === -1 ? 1 : a < b ? 1 : a > b ? -1 : 0)
  Object.values(donnees).forEach((x) => {
    if (x?.moi_r === undefined || x?.lui_r === undefined) return
    const g = gagne(x.moi_r, x.lui_r)
    if (g > 0) sm += 1
    if (g < 0) sl += 1
  })
  const fini = moi !== undefined && lui !== undefined
  const txt = (v) => (v === -1 ? 'faux départ' : `${v} ms`)
  return (
    <>
      <div className="mt petit centre">Toi {sm} – {sl} L’autre</div>
      <button className={`reflexe ${moi !== undefined ? 'fait' : vert ? 'vert' : ''}`} onClick={toucher}>
        {moi !== undefined ? txt(moi) : vert ? 'TOUCHE !' : 'Attends le vert…'}
      </button>
      {fini ? (
        <>
          <Info>Toi {txt(moi)} · L’autre {txt(lui)} — <b>{gagne(moi, lui) > 0 ? 'Gagné ⚡' : gagne(moi, lui) < 0 ? 'Perdu' : 'Égalité'}</b></Info>
          <Suite onClick={suite}>Manche suivante</Suite>
        </>
      ) : moi !== undefined ? <Info>On attend l’autre…</Info> : <Info>Touche dès que ça devient vert. Trop tôt = faux départ.</Info>}
    </>
  )
}

// ---------- Drapeaux d'Afrique ----------
// v = bandes verticales, h = bandes horizontales ; etoile = couleur de l'étoile au centre
const DRAPEAUX = [
  { pays: 'Sénégal', v: ['#00853F', '#FDEF42', '#E31B23'], etoile: '#00853F' },
  { pays: 'Mali', v: ['#14B53A', '#FCD116', '#CE1126'] },
  { pays: 'Guinée', v: ['#CE1126', '#FCD116', '#009460'] },
  { pays: 'Côte d’Ivoire', v: ['#F77F00', '#FFFFFF', '#009E60'] },
  { pays: 'Nigeria', v: ['#008751', '#FFFFFF', '#008751'] },
  { pays: 'Tchad', v: ['#002664', '#FECB00', '#C60C30'] },
  { pays: 'Cameroun', v: ['#007A5E', '#CE1126', '#FCD116'], etoile: '#FCD116' },
  { pays: 'Gabon', h: ['#009E60', '#FCD116', '#3A75C4'] },
  { pays: 'Sierra Leone', h: ['#1EB53A', '#FFFFFF', '#0072C6'] },
  { pays: 'Ghana', h: ['#CE1126', '#FCD116', '#006B3F'], etoile: '#000000' },
  { pays: 'Burkina Faso', h: ['#EF2B2D', '#009E49'], etoile: '#FCD116' },
  { pays: 'Gambie', h: [['#CE1126', 6], ['#FFFFFF', 1], ['#0C1C8C', 4], ['#FFFFFF', 1], ['#3A7728', 6]] },
  { pays: 'Somalie', h: ['#4189DD'], etoile: '#FFFFFF' },
  { pays: 'Maroc', h: ['#C1272D'], etoile: '#006233' },
  { pays: 'Égypte', h: ['#CE1126', '#FFFFFF', '#000000'] },
  { pays: 'Bénin', special: 'benin' },
  { pays: 'Madagascar', special: 'madagascar' },
]

function Drapeau({ d }) {
  if (d.special === 'benin') {
    return (
      <div className="drapeau" style={{ display: 'flex' }}>
        <div style={{ width: '40%', background: '#008751' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><div style={{ flex: 1, background: '#FCD116' }} /><div style={{ flex: 1, background: '#E8112D' }} /></div>
      </div>
    )
  }
  if (d.special === 'madagascar') {
    return (
      <div className="drapeau" style={{ display: 'flex' }}>
        <div style={{ width: '33.3%', background: '#FFFFFF' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><div style={{ flex: 1, background: '#FC3D32' }} /><div style={{ flex: 1, background: '#007E3A' }} /></div>
      </div>
    )
  }
  const bandes = d.v || d.h
  return (
    <div className="drapeau" style={{ display: 'flex', flexDirection: d.v ? 'row' : 'column', position: 'relative' }}>
      {bandes.map((c, i) => <div key={i} style={Array.isArray(c) ? { flex: c[1], background: c[0] } : { flex: 1, background: c }} />)}
      {d.etoile && <span className="etoile" style={{ color: d.etoile }}>★</span>}
    </div>
  )
}

export function JeuDrapeaux({ jeu, manche, c, coups, choisir, suite, terminer }) {
  const question = (m) => {
    const ordre = melanger(DRAPEAUX.map((_, i) => i), jeu.graine * 13 + 5)
    if (m >= ordre.length) return { bon: undefined, options: [] }
    const bon = ordre[m]
    const autres = melanger(DRAPEAUX.map((_, i) => i).filter((i) => i !== bon), jeu.graine * 17 + m).slice(0, 2)
    const options = melanger([bon, ...autres], jeu.graine + m * 3)
    return { bon, options }
  }
  const { bon, options } = question(manche)
  const fini = c.moi !== undefined && c.lui !== undefined
  let sm = 0
  let sl = 0
  Object.entries(coups).forEach(([m, x]) => {
    if (x.moi === undefined || x.lui === undefined) return
    const b = question(Number(m)).bon
    if (x.moi === b) sm += 1
    if (x.lui === b) sl += 1
  })
  if (bon === undefined) {
    const res = sm === sl ? 'Égalité 🤝' : sm > sl ? 'Tu as gagné 🏆' : 'L’autre a gagné 👏'
    return <FinQuestions total={DRAPEAUX.length} resume={`Score final : toi ${sm} – ${sl} l’autre. ${res}`} terminer={terminer} />
  }
  return (
    <>
      <div className="mt petit centre">Toi {sm} – {sl} L’autre · <span className="mt">{manche + 1}/{DRAPEAUX.length}</span></div>
      <Drapeau d={DRAPEAUX[bon]} />
      <div className="jeu-choix" style={{ gridTemplateColumns: '1fr', marginTop: 10 }}>
        {options.map((i) => (
          <button key={i} className={`jeu-bt ligne-bt ${c.moi === i ? 'on' : ''} ${fini && i === bon ? 'bon' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
            {DRAPEAUX[i].pays}
            {fini && c.lui === i && <span className="jeu-lui">son choix</span>}
          </button>
        ))}
      </div>
      <Info>{fini ? (c.moi === bon ? 'Bonne réponse ✓' : `Raté, c’était ${DRAPEAUX[bon].pays}`) : c.moi === undefined ? 'Quel est ce pays ?' : 'En attente de sa réponse…'}</Info>
      {fini && <Suite onClick={suite}>Drapeau suivant</Suite>}
    </>
  )
}

// ---------- Jeux de plateau ----------
const aMonTour = (n, jeCommence) => (n % 2 === 0) === jeCommence
function FinPartie({ texte, rejouer }) {
  return (
    <>
      <div className="centre" style={{ marginTop: 8, fontWeight: 800 }}>{texte}</div>
      <Suite onClick={rejouer}>Rejouer</Suite>
    </>
  )
}

// Morpion géant : 10 × 10, aligner 5
export function JeuGeant({ tour, jouerCoup, rejouer, jeCommence }) {
  const N = 10
  const g = Array(N * N).fill(null)
  tour.forEach((v, i) => { g[v] = i % 2 === 0 ? 'premier' : 'second' })
  const moi = jeCommence ? 'premier' : 'second'
  let gagnant = null
  let ligneG = []
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]]
  for (let r = 0; r < N && !gagnant; r += 1) {
    for (let c = 0; c < N && !gagnant; c += 1) {
      const v = g[r * N + c]
      if (!v) continue
      for (const [dr, dc] of dirs) {
        const cases = [r * N + c]
        for (let k = 1; k < 5; k += 1) {
          const rr = r + dr * k
          const cc = c + dc * k
          if (rr < 0 || rr >= N || cc < 0 || cc >= N || g[rr * N + cc] !== v) break
          cases.push(rr * N + cc)
        }
        if (cases.length === 5) { gagnant = v; ligneG = cases; break }
      }
    }
  }
  const monTour = aMonTour(tour.length, jeCommence)
  const dernier = tour[tour.length - 1]
  return (
    <>
      <div className="plateau geant">
        {g.map((s, i) => (
          <button key={i} aria-label={`Case ${i + 1}`} className={`cg ${s === moi ? 'moi' : s ? 'lui' : ''} ${ligneG.includes(i) ? 'gagne' : ''} ${i === dernier ? 'dernier' : ''}`}
            disabled={Boolean(s) || !monTour || Boolean(gagnant)} onClick={() => jouerCoup(i)}>
            {s === 'premier' ? '✕' : s === 'second' ? '◯' : ''}
          </button>
        ))}
      </div>
      {gagnant || tour.length === N * N ? (
        <FinPartie texte={gagnant ? (gagnant === moi ? 'Tu as gagné 🏆' : 'L’autre a gagné') : 'Match nul'} rejouer={rejouer} />
      ) : <Info>Aligne 5 {moi === 'premier' ? '✕' : '◯'} · {monTour ? 'À toi' : 'Tour de l’autre…'}</Info>}
    </>
  )
}

// Points et carrés : 3 × 3 carrés (4 × 4 points). Fermer un carré = rejouer.
const NB = 3
const H = (r, c) => r * NB + c // traits horizontaux : r 0..3, c 0..2
const V = (r, c) => (NB + 1) * NB + r * (NB + 1) + c // traits verticaux : r 0..2, c 0..3
const NB_TRAITS = 2 * NB * (NB + 1)
const BORDS = []
for (let r = 0; r < NB; r += 1) for (let c = 0; c < NB; c += 1) BORDS.push([H(r, c), H(r + 1, c), V(r, c), V(r, c + 1)])

function rejouerCarres(tour) {
  const traits = {}
  const carres = {}
  const score = { premier: 0, second: 0 }
  let joueur = 'premier'
  tour.forEach((t) => {
    if (traits[t] || t < 0 || t >= NB_TRAITS) return
    traits[t] = joueur
    let ferme = false
    BORDS.forEach((b, k) => {
      if (!carres[k] && b.includes(t) && b.every((x) => traits[x])) { carres[k] = joueur; score[joueur] += 1; ferme = true }
    })
    if (!ferme) joueur = joueur === 'premier' ? 'second' : 'premier'
  })
  return { traits, carres, score, joueur }
}

export function JeuCarres({ tour, jouerCoup, rejouer, jeCommence }) {
  const { traits, carres, score, joueur } = rejouerCarres(tour)
  const moi = jeCommence ? 'premier' : 'second'
  const lui = moi === 'premier' ? 'second' : 'premier'
  const fini = Object.keys(carres).length === NB * NB
  const monTour = joueur === moi && !fini
  const P = (i) => 30 + i * 80
  const coul = (j) => (j === moi ? 'var(--ac)' : 'var(--ok)')
  const trait = (id, x1, y1, x2, y2) => (
    <g key={id} onClick={() => monTour && !traits[id] && jouerCoup(id)} style={{ cursor: monTour && !traits[id] ? 'pointer' : 'default' }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="24" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={traits[id] ? coul(traits[id]) : 'var(--ln)'} strokeWidth={traits[id] ? 7 : 4} strokeLinecap="round" strokeDasharray={traits[id] ? '' : '2 9'} />
    </g>
  )
  return (
    <>
      <div className="mt petit centre">Toi {score[moi]} – {score[lui]} L’autre</div>
      <svg viewBox="0 0 300 300" className="plateau carres" role="img" aria-label="Points et carrés">
        {BORDS.map((b, k) => {
          const r = Math.floor(k / NB)
          const c = k % NB
          return carres[k] ? <rect key={'c' + k} x={P(c) + 6} y={P(r) + 6} width={68} height={68} rx={8} fill={coul(carres[k])} opacity="0.25" /> : null
        })}
        {Array.from({ length: NB + 1 }, (_, r) => Array.from({ length: NB }, (_, c) => trait(H(r, c), P(c), P(r), P(c + 1), P(r))))}
        {Array.from({ length: NB }, (_, r) => Array.from({ length: NB + 1 }, (_, c) => trait(V(r, c), P(c), P(r), P(c), P(r + 1))))}
        {Array.from({ length: (NB + 1) * (NB + 1) }, (_, i) => <circle key={'p' + i} cx={P(i % (NB + 1))} cy={P(Math.floor(i / (NB + 1)))} r="7" fill="var(--tx)" />)}
      </svg>
      {fini ? (
        <FinPartie texte={score[moi] > score[lui] ? 'Tu as gagné 🏆' : score[moi] < score[lui] ? 'L’autre a gagné' : 'Match nul'} rejouer={rejouer} />
      ) : <Info>{monTour ? 'À toi : trace un trait. Fermer un carré = rejouer.' : 'Tour de l’autre…'}</Info>}
    </>
  )
}

// Mémoire : 6 paires, chacun son tour ; une paire trouvée = rejouer
const SYMBOLES = ['🍉', '⚽', '🎧', '🌴', '🦁', '🥁']
function rejouerMemoire(tour, graine) {
  const cartes = melanger([...SYMBOLES, ...SYMBOLES], graine * 7 + 1)
  const trouve = {}
  const score = { premier: 0, second: 0 }
  let joueur = 'premier'
  let premiere = null
  let rate = null
  tour.forEach((i) => {
    if (trouve[i] !== undefined || i === premiere || i < 0 || i >= cartes.length) return
    rate = null
    if (premiere === null) { premiere = i; return }
    if (cartes[premiere] === cartes[i]) { trouve[premiere] = joueur; trouve[i] = joueur; score[joueur] += 1 }
    else { rate = [premiere, i]; joueur = joueur === 'premier' ? 'second' : 'premier' }
    premiere = null
  })
  return { cartes, trouve, score, joueur, premiere, rate }
}

export function JeuMemoire({ jeu, manche, tour, jouerCoup, rejouer, jeCommence }) {
  const { cartes, trouve, score, joueur, premiere, rate } = rejouerMemoire(tour, jeu.graine + manche * 101)
  const moi = jeCommence ? 'premier' : 'second'
  const lui = moi === 'premier' ? 'second' : 'premier'
  const fini = Object.keys(trouve).length === cartes.length
  const monTour = joueur === moi && !fini
  return (
    <>
      <div className="mt petit centre">Toi {score[moi]} – {score[lui]} L’autre</div>
      <div className="plateau memoire">
        {cartes.map((s, i) => {
          const visible = trouve[i] !== undefined || premiere === i || (rate && rate.includes(i))
          return (
            <button key={i} aria-label={`Carte ${i + 1}`} className={`carte-m ${visible ? 'vue' : ''} ${trouve[i] !== undefined ? (trouve[i] === moi ? 'moi' : 'lui') : ''}`}
              disabled={!monTour || visible} onClick={() => jouerCoup(i)}>
              {visible ? s : ''}
            </button>
          )
        })}
      </div>
      {fini ? (
        <FinPartie texte={score[moi] > score[lui] ? 'Tu as gagné 🏆' : score[moi] < score[lui] ? 'L’autre a gagné' : 'Match nul'} rejouer={rejouer} />
      ) : <Info>{monTour ? (premiere === null ? 'Retourne une carte' : 'Retourne sa paire') : 'Tour de l’autre…'}</Info>}
    </>
  )
}

// ---------- Benn (jeu de cartes couleurs) ----------
const COULEURS = { r: '#e5484d', j: '#f5b700', v: '#2fb36b', b: '#3b82f6' }
const NOMS_COULEURS = { r: 'Rouge', j: 'Jaune', v: 'Vert', b: 'Bleu' }
function paquet() {
  const p = []
  let id = 0
  Object.keys(COULEURS).forEach((c) => {
    p.push({ id: id++, c, v: '0' })
    for (let n = 1; n <= 9; n += 1) { p.push({ id: id++, c, v: String(n) }); p.push({ id: id++, c, v: String(n) }) }
    ;['+2', 'passe', 'inverse'].forEach((v) => { p.push({ id: id++, c, v }); p.push({ id: id++, c, v }) })
  })
  for (let k = 0; k < 4; k += 1) { p.push({ id: id++, c: 'n', v: 'joker' }); p.push({ id: id++, c: 'n', v: '+4' }) }
  return p
}
const PAQUET = paquet()
const CARTE = Object.fromEntries(PAQUET.map((c) => [c.id, c]))
const autre = (j) => (j === 'premier' ? 'second' : 'premier')

function rejouerBenn(tour, graine) {
  let melange = 0
  let pioche = melanger(PAQUET.map((c) => c.id), graine * 53 + 9)
  const mains = { premier: [], second: [] }
  for (let k = 0; k < 7; k += 1) { mains.premier.push(pioche.shift()); mains.second.push(pioche.shift()) }
  const iDebut = pioche.findIndex((id) => /^\d$/.test(CARTE[id].v))
  const defausse = [pioche.splice(iDebut, 1)[0]]
  let couleur = CARTE[defausse[0]].c
  let joueur = 'premier'
  let piochee = null // carte piochée jouable : le joueur peut la jouer ou passer
  let gagnant = null
  let annonce = ''
  const tirer = (j, n) => {
    for (let k = 0; k < n; k += 1) {
      if (!pioche.length) {
        melange += 1
        const haut = defausse.pop()
        pioche = melanger(defausse.splice(0), graine * 97 + melange)
        defausse.push(haut)
      }
      if (pioche.length) mains[j].push(pioche.shift())
    }
  }
  const jouable = (id) => {
    const c = CARTE[id]
    const haut = CARTE[defausse[defausse.length - 1]]
    return c.c === 'n' || c.c === couleur || c.v === haut.v
  }
  tour.forEach((m) => {
    if (gagnant || !m) return
    if (m.a === 'j') {
      const main = mains[joueur]
      const k = main.indexOf(m.id)
      if (k < 0 || !jouable(m.id) || (piochee !== null && m.id !== piochee)) return
      main.splice(k, 1)
      defausse.push(m.id)
      const c = CARTE[m.id]
      couleur = c.c === 'n' ? (COULEURS[m.c] ? m.c : 'r') : c.c
      piochee = null
      annonce = ''
      if (!main.length) { gagnant = joueur; return }
      if (c.v === '+2') { tirer(autre(joueur), 2); annonce = '+2 pour l’adversaire' }
      else if (c.v === '+4') { tirer(autre(joueur), 4); annonce = '+4 pour l’adversaire' }
      else if (c.v === 'passe' || c.v === 'inverse') annonce = 'L’adversaire passe son tour'
      else joueur = autre(joueur)
    } else if (m.a === 'p' && piochee === null) {
      tirer(joueur, 1)
      const nouvelle = mains[joueur][mains[joueur].length - 1]
      annonce = ''
      if (nouvelle !== undefined && jouable(nouvelle)) piochee = nouvelle
      else joueur = autre(joueur)
    } else if (m.a === 's' && piochee !== null) {
      piochee = null
      joueur = autre(joueur)
    }
  })
  return { mains, defausse, couleur, joueur, piochee, gagnant, annonce, jouable, restant: pioche.length }
}

function Carte({ id, petite, onClick, active, dos, pile }) {
  if (dos) return <span className={`carte-b dos ${petite ? 'petite' : ''}`} />
  const c = CARTE[id]
  const symbole = { passe: '⊘', inverse: '⇄', joker: '★' }[c.v] || c.v
  return (
    <button type="button" className={`carte-b ${petite ? 'petite' : ''} ${pile ? 'pile' : ''} ${active ? 'active' : ''} ${c.c === 'n' ? 'noire' : ''}`}
      style={c.c !== 'n' ? { background: COULEURS[c.c] } : undefined} onClick={onClick} disabled={!onClick} aria-label={`${NOMS_COULEURS[c.c] || 'Joker'} ${c.v}`}>
      <span>{symbole}</span>
    </button>
  )
}

export function JeuBenn({ jeu, manche, tour, jouerCoup, rejouer, jeCommence }) {
  const etat = rejouerBenn(tour, jeu.graine + manche * 211)
  const moi = jeCommence ? 'premier' : 'second'
  const lui = autre(moi)
  const [choixCouleur, setChoixCouleur] = useState(null) // id du joker en attente de couleur
  const monTour = etat.joueur === moi && !etat.gagnant
  const main = etat.mains[moi]
  const haut = etat.defausse[etat.defausse.length - 1]
  const peutJouer = (id) => monTour && etat.jouable(id) && (etat.piochee === null || etat.piochee === id)
  const jouer = (id) => {
    if (CARTE[id].c === 'n') setChoixCouleur(id)
    else jouerCoup({ a: 'j', id })
  }
  if (etat.gagnant) {
    return <FinPartie texte={etat.gagnant === moi ? 'Benn ! Tu as gagné 🏆' : 'L’autre a posé sa dernière carte'} rejouer={rejouer} />
  }
  return (
    <>
      <div className="benn-haut">
        <div className="mt petit">L’autre : {etat.mains[lui].length} carte{etat.mains[lui].length > 1 ? 's' : ''}{etat.mains[lui].length === 1 ? ' — BENN !' : ''}</div>
        <div className="benn-dos">{Array.from({ length: Math.min(etat.mains[lui].length, 10) }, (_, i) => <Carte key={i} dos petite />)}</div>
      </div>
      <div className="benn-table">
        <button className="carte-b dos" disabled={!monTour || etat.piochee !== null} onClick={() => jouerCoup({ a: 'p' })} aria-label="Piocher"><span>Piocher</span></button>
        <Carte id={haut} pile />
        <div className="benn-couleur" style={{ background: COULEURS[etat.couleur] }} title={`Couleur : ${NOMS_COULEURS[etat.couleur]}`} />
      </div>
      <Info>{etat.annonce ? `${etat.annonce} · ` : ''}{monTour ? (etat.piochee !== null ? 'Tu peux jouer la carte piochée, ou passer.' : 'Joue une carte de la même couleur ou du même symbole, ou pioche.') : 'Tour de l’autre…'}</Info>
      <div className="benn-main">
        {main.map((id) => <Carte key={id} id={id} petite active={peutJouer(id)} onClick={peutJouer(id) ? () => jouer(id) : undefined} />)}
      </div>
      {main.length === 1 && <div className="centre" style={{ fontWeight: 800, marginTop: 6 }}>BENN ! Plus qu’une carte 🔥</div>}
      {monTour && etat.piochee !== null && <Suite onClick={() => jouerCoup({ a: 's' })}>Passer</Suite>}
      {choixCouleur !== null && (
        <div className="benn-choix">
          <div className="mt petit centre">Choisis la couleur</div>
          <div className="jeu-choix" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {Object.keys(COULEURS).map((c) => (
              <button key={c} className="jeu-bt" style={{ background: COULEURS[c], color: '#fff' }} onClick={() => { jouerCoup({ a: 'j', id: choixCouleur, c }); setChoixCouleur(null) }}>{NOMS_COULEURS[c]}</button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

// ---------- Action ou vérité ----------
// Chacun son tour : celui dont c'est le tour choisit Action ou Vérité, l'autre écrit l'action ou la question
// (ou prend une idée proposée). Rien n'est imposé, on peut toujours passer.
const IDEES_ACTIONS = [
  'Envoie le dernier emoji que tu as utilisé.', 'Fais un compliment sincère à l’autre.', 'Décris ta journée en 3 emojis.',
  'Écris une phrase en wolof (ou en français si tu parles wolof).', 'Raconte ta pire honte en 2 phrases.',
  'Donne les 3 dernières chansons que tu as écoutées.', 'Écris un mini-poème de 2 lignes sur cette discussion.',
  'Écris ton prochain message TOUT EN MAJUSCULES.', 'Raconte ta meilleure blague.', 'Décris-toi en 5 mots.',
  'Donne un surnom à l’autre.', 'Avoue ton talent caché.', 'Écris ton prochain message sans la lettre « e ».',
  'Défends pendant 2 messages un avis que tu n’as pas.', 'Fais une déclaration d’amour… à ton plat préféré.',
  'Raconte ton rêve le plus bizarre.', 'Écris le refrain d’une chanson que tu adores (sans la nommer), l’autre doit deviner.',
  'Imite par écrit la façon de parler de quelqu’un de ta famille.', 'Dis la dernière chose que tu as achetée.',
  'Envoie 3 emojis qui te représentent, l’autre devine pourquoi.',
]

export function JeuActionVerite({ manche, donnees, partager, suite, jeCommence }) {
  const d = donnees[manche] || {}
  const [txt, setTxt] = useState('')
  // jeCommence = c'est moi qui réponds ce tour-ci ; l'autre écrit l'action ou la question
  const repondant = jeCommence
  const choix = repondant ? d.moi_c : d.lui_c // 0 = action, 1 = vérité
  const question = repondant ? d.lui_q : d.moi_q
  const idee = () => {
    const liste = choix === 0 ? IDEES_ACTIONS : VERITES
    setTxt(liste[Math.floor(Math.random() * liste.length)])
  }
  const envoyerQ = () => {
    const t = analyser(txt.trim().slice(0, 200)).texte
    if (!t) return
    partager(manche, 'q', t)
    setTxt('')
  }
  const titre = choix === 0 ? 'Action' : 'Vérité'
  return (
    <>
      <div className="mt petit centre">{repondant ? 'À toi de jouer 🫣' : 'Au tour de l’autre 👀'}</div>
      {choix === undefined ? (
        repondant ? (
          <>
            <div className="jeu-q centre">Action ou vérité ?</div>
            <div className="jeu-choix">
              <button className="jeu-bt" onClick={() => partager(manche, 'c', 0)}>🔥 Action</button>
              <button className="jeu-bt" onClick={() => partager(manche, 'c', 1)}>💬 Vérité</button>
            </div>
          </>
        ) : (
          <Info>L’autre choisit entre action et vérité…</Info>
        )
      ) : question === undefined ? (
        repondant ? (
          <Info>Tu as choisi <b>{titre}</b>. L’autre écrit {choix === 0 ? 'ton action' : 'ta question'}…</Info>
        ) : (
          <>
            <div className="jeu-q centre">L’autre a choisi <b>{titre}</b> {choix === 0 ? '🔥' : '💬'}</div>
            <div className="mt petit centre">{choix === 0 ? 'Écris l’action qu’il ou elle doit faire.' : 'Écris ta question.'}</div>
            <div className="ligne" style={{ marginTop: 8 }}>
              <input className="jeu-input" value={txt} maxLength={200} placeholder={choix === 0 ? 'Son action…' : 'Ta question…'}
                onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && envoyerQ()} />
              <button className="cta petit-bt" disabled={!txt.trim()} onClick={envoyerQ}>OK</button>
            </div>
            <button className="lien petit" style={{ marginTop: 6 }} onClick={idee}>💡 Pas d’idée ? Proposer {choix === 0 ? 'une action' : 'une question'}</button>
          </>
        )
      ) : (
        <>
          <div className="mt petit centre">{titre} {choix === 0 ? '🔥' : '💬'}</div>
          <div className="jeu-q grand">{question}</div>
          <Info>{repondant ? 'Réponds dans la discussion. Tu as le droit de passer.' : 'Attends sa réponse dans la discussion 👀'}</Info>
          <Suite onClick={suite}>Tour suivant</Suite>
        </>
      )}
    </>
  )
}
