import { useEffect, useState } from 'react'
import { analyser } from '../lib/filtre.js'
import { JeuJamais, JeuVerite, JeuComplete, JeuCalcul, JeuReflexes, JeuDrapeaux, JeuGeant, JeuCarres, JeuMemoire, JeuBenn } from './Jeux2.jsx'

// Jeux à deux. Les coups passent par le même canal que les messages.
// Chaque partie : { id, type, inviteur (bool), graine }
export const JEUX = {
  preferes: { nom: 'Tu préfères…', detail: 'Deux choix, chacun répond, on compare.', cat: 'parler' },
  accord: { nom: 'D’accord ou pas ?', detail: 'Une affirmation, chacun donne son avis.', cat: 'parler' },
  note: { nom: 'Note de 1 à 5', detail: 'Notez la même chose, puis comparez.', cat: 'parler' },
  brise: { nom: 'Brise-glace', detail: 'Des questions pour vraiment se connaître.', cat: 'parler' },
  verites: { nom: '2 vérités, 1 mensonge', detail: 'Trouve le mensonge parmi trois phrases.', cat: 'parler' },
  jamais: { nom: 'Je n’ai jamais…', detail: 'Déjà fait ou jamais ? Vous comparez.', cat: 'parler' },
  verite: { nom: 'Vérité', detail: 'Une question perso chacun son tour. On peut passer.', cat: 'parler' },
  complete: { nom: 'Complète la phrase', detail: 'Chacun répond, les réponses s’affichent en même temps.', cat: 'parler' },
  quiz: { nom: 'Quiz Sénégal & Afrique', detail: 'Mêmes questions, qui a le plus de points ?', cat: 'defi' },
  nombre: { nom: 'Devine le nombre', detail: 'Un nombre entre 1 et 100, en le moins d’essais.', cat: 'defi' },
  pfc: { nom: 'Pierre, feuille, ciseaux', detail: 'Le premier à 3 points gagne.', cat: 'defi' },
  calcul: { nom: 'Calcul mental', detail: 'Le plus rapide à trouver marque le point.', cat: 'defi' },
  reflexes: { nom: 'Réflexes', detail: 'Touche dès que ça devient vert. Le plus rapide gagne.', cat: 'defi' },
  drapeaux: { nom: 'Drapeaux d’Afrique', detail: 'Reconnais le pays à partir du drapeau.', cat: 'defi' },
  morpion: { nom: 'Morpion', detail: 'Aligne 3 symboles avant l’autre.', cat: 'plateau' },
  p4: { nom: 'Puissance 4', detail: 'Aligne 4 jetons avant l’autre.', cat: 'plateau' },
  allumettes: { nom: 'Allumettes', detail: '15 allumettes, prends-en 1 à 3. Qui prend la dernière perd.', cat: 'plateau' },
  geant: { nom: 'Morpion géant', detail: 'Grille 10 × 10 : aligne 5 symboles.', cat: 'plateau' },
  carres: { nom: 'Points et carrés', detail: 'Ferme le plus de carrés. Un carré fermé = rejouer.', cat: 'plateau' },
  memoire: { nom: 'Mémoire', detail: 'Retrouve les paires, chacun son tour.', cat: 'plateau' },
  benn: { nom: 'Benn 🃏', detail: 'Jeu de cartes : même couleur ou même symbole, +2, +4, joker. Vide ta main le premier.', cat: 'plateau' },
}

export const CATEGORIES = [
  ['parler', 'Pour parler'],
  ['defi', 'Défis'],
  ['plateau', 'Jeux de plateau'],
]

const PREFERES = [
  ['Thiéboudienne', 'Yassa'], ['Vivre à Dakar', 'Vivre à l’étranger'], ['Plage le dimanche', 'Grasse matinée'],
  ['Mbalax', 'Rap galsen'], ['Lutte', 'Foot'], ['Être riche et seul', 'Être pauvre et entouré'], ['Appel', 'Message'],
  ['Ataya toute la nuit', 'Dormir tôt'], ['Voyager seul', 'Voyager en groupe'], ['Savoir voler', 'Être invisible'],
  ['Mariage en grand', 'Mariage simple'], ['Être ton propre patron', 'Salarié bien payé'], ['Série', 'Film'],
  ['Matin', 'Soir'], ['Plus jamais avoir chaud', 'Plus jamais de coupure de courant'], ['Connaître ton futur', 'Changer ton passé'],
  ['Mer', 'Campagne'], ['Ville calme', 'Ville animée'], ['Chien', 'Chat'], ['Dibi', 'Fataya'],
  ['Tabaski en famille', 'Tabaski entre amis'], ['Bissap', 'Bouye'], ['Car rapide', 'Taxi'], ['Avoir 1 million maintenant', 'Avoir 10 millions dans 5 ans'],
]

const AFFIRMATIONS = [
  'L’argent fait le bonheur.', 'Le premier rendez-vous, c’est l’homme qui paie.', 'On peut être ami avec son ex.',
  'Il vaut mieux étudier à l’étranger.', 'Le mariage avant 25 ans, c’est trop tôt.', 'Les réseaux sociaux rendent malheureux.',
  'Le foot est plus important que la lutte.', 'On doit tout dire à son partenaire.', 'Le télétravail, c’est l’avenir.',
  'Un vrai ami répond toujours au téléphone.', 'Il faut savoir cuisiner pour se marier.', 'Dakar est la plus belle ville d’Afrique.',
  'La jalousie est une preuve d’amour.', 'Mieux vaut un petit salaire stable qu’un gros salaire risqué.', 'Les vocaux WhatsApp, c’est mieux que les messages.',
]

const A_NOTER = [
  'Ta journée d’aujourd’hui', 'Le thiéboudienne de ta maman', 'Ton niveau en cuisine', 'Ta patience', 'Ton humour',
  'Les embouteillages à Dakar', 'Ton envie de voyager', 'Ton niveau en danse', 'Ta ponctualité', 'Ton amour pour le foot',
  'Le dernier film que tu as vu', 'Ton niveau de timidité', 'Ton envie de te marier', 'Ta motivation au travail ou à l’école',
]

const BRISE_GLACE = [
  'C’est quoi le meilleur moment de ta semaine ?', 'Si tu gagnais 10 millions demain, tu fais quoi en premier ?',
  'Le plat que tu pourrais manger tous les jours ?', 'Un rêve que tu n’as jamais dit à personne ?', 'Ta chanson du moment ?',
  'Le pays que tu veux absolument visiter ?', 'Ce qui te fait rire à coup sûr ?', 'Ton meilleur souvenir d’enfance ?',
  'Une qualité dont tu es fier(e) ?', 'Si tu pouvais changer une chose au Sénégal ?', 'Le métier de tes rêves ?',
  'Le dernier truc qui t’a rendu(e) vraiment heureux(se) ?', 'Plutôt fête ou soirée tranquille ? Pourquoi ?',
  'Une chose que tu veux apprendre cette année ?', 'La personne qui t’inspire le plus ?',
]

// [question, [réponses], indice de la bonne réponse]
const QUIZ = [
  ['Quelle est la capitale du Sénégal ?', ['Thiès', 'Dakar', 'Saint-Louis'], 1],
  ['En quelle année le Sénégal est-il devenu indépendant ?', ['1958', '1960', '1965'], 1],
  ['Qui fut le premier président du Sénégal ?', ['Abdou Diouf', 'Léopold Sédar Senghor', 'Abdoulaye Wade'], 1],
  ['Quel est le plus long fleuve d’Afrique ?', ['Le Congo', 'Le Niger', 'Le Nil'], 2],
  ['Quelle est la capitale du Mali ?', ['Bamako', 'Niamey', 'Ouagadougou'], 0],
  ['Le lac Rose s’appelle aussi…', ['Lac Retba', 'Lac de Guiers', 'Lac Tanma'], 0],
  ['Quel est le plus haut sommet d’Afrique ?', ['Mont Kenya', 'Kilimandjaro', 'Mont Cameroun'], 1],
  ['Quel est le pays le plus peuplé d’Afrique ?', ['Égypte', 'Éthiopie', 'Nigeria'], 2],
  ['Combien de pays compte l’Afrique ?', ['48', '54', '60'], 1],
  ['Quelle langue est la plus parlée au Sénégal ?', ['Pulaar', 'Wolof', 'Sérère'], 1],
  ['Quel fleuve sépare le Sénégal et la Mauritanie ?', ['Le fleuve Sénégal', 'La Gambie', 'La Casamance'], 0],
  ['Quelle est la capitale officielle de la Côte d’Ivoire ?', ['Abidjan', 'Yamoussoukro', 'Bouaké'], 1],
  ['Quelle île, face à Dakar, est classée au patrimoine mondial ?', ['Île de Ngor', 'Île de Gorée', 'Îles de la Madeleine'], 1],
  ['Quelle monnaie utilise le Sénégal ?', ['Le franc CFA', 'Le dirham', 'Le naira'], 0],
  ['Quel pays a gagné la CAN jouée en 2022 ?', ['Égypte', 'Cameroun', 'Sénégal'], 2],
  ['Quelle est la capitale du Ghana ?', ['Accra', 'Kumasi', 'Lomé'], 0],
]

const COUPS = { pierre: '✊', feuille: '✋', ciseaux: '✌️' }
const BAT = { pierre: 'ciseaux', feuille: 'pierre', ciseaux: 'feuille' }

const pris = (liste, graine, i) => liste[(graine + i * 7) % liste.length]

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
export function PartieEnCours({ jeu, envoyer, abonner, onQuitter }) {
  const [manche, setManche] = useState(0)
  const [coups, setCoups] = useState({}) // jeux à choix : { [manche]: { moi, lui } }
  const [donnees, setDonnees] = useState({}) // 2V1M et nombre : { [manche]: ... }
  const [tour, setTour] = useState([]) // jeux de plateau : liste ordonnée des coups
  const [reduit, setReduit] = useState(false)

  useEffect(
    () =>
      abonner((p) => {
        if (p.t === 'choix') setCoups((c) => ({ ...c, [p.manche]: { ...c[p.manche], lui: p.v } }))
        if (p.t === 'suite') setManche((m) => Math.max(m, p.manche))
        if (p.t === 'phrases') setDonnees((x) => ({ ...x, [p.manche]: { liste: p.liste.map((s) => analyser(s).texte), mensonge: p.mensonge } }))
        if (p.t === 'essai') setDonnees((x) => ({ ...x, [p.manche]: { ...x[p.manche], essais: [...(x[p.manche]?.essais || []), { v: p.v }] } }))
        if (p.t === 'reponse') setDonnees((x) => {
          const d = x[p.manche] || {}
          const essais = (d.essais || []).map((e, i) => (i === p.i ? { ...e, r: p.r } : e))
          return { ...x, [p.manche]: { ...d, essais } }
        })
        if (p.t === 'lui') setDonnees((x) => ({ ...x, [p.manche]: { ...x[p.manche], ['lui_' + p.k]: p.v } }))
        if (p.t === 'coup') setTour((l) => (p.i === l.length ? [...l, p.v] : l))
        if (p.t === 'rejouer') {
          setManche((m) => Math.max(m, p.manche))
          setTour([])
        }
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
  const jouerCoup = (v) => {
    const i = tour.length
    setTour([...tour, v])
    envoyer({ t: 'coup', i, v })
  }
  const rejouer = () => {
    const m = manche + 1
    setManche(m)
    setTour([])
    envoyer({ t: 'rejouer', manche: m })
  }
  // Donnée libre partagée : la mienne en local, celle de l'autre arrive en 'lui_*'
  const partager = (m, k, v) => {
    setDonnees((x) => ({ ...x, [m]: { ...x[m], ['moi_' + k]: v } }))
    envoyer({ t: 'lui', manche: m, k, v })
  }
  // L'inviteur commence la première partie, puis on alterne.
  const jeCommence = (manche % 2 === 0) === jeu.inviteur

  const props = { jeu, manche, c, coups, choisir, suite, donnees, setDonnees, envoyer, partager, tour, jouerCoup, rejouer, jeCommence }
  const Contenu = {
    preferes: JeuPreferes, accord: JeuAccord, note: JeuNote, brise: JeuBrise, quiz: JeuQuiz,
    pfc: JeuPfc, verites: JeuVerites, nombre: JeuNombre, morpion: JeuMorpion, p4: JeuP4, allumettes: JeuAllumettes,
    jamais: JeuJamais, verite: JeuVerite, complete: JeuComplete, calcul: JeuCalcul, reflexes: JeuReflexes, drapeaux: JeuDrapeaux,
    geant: JeuGeant, carres: JeuCarres, memoire: JeuMemoire, benn: JeuBenn,
  }[jeu.type]

  return (
    <div className="jeu">
      <div className="ligne" style={{ justifyContent: 'space-between' }}>
        <button className="jeu-titre" onClick={() => setReduit(!reduit)}>🎲 {JEUX[jeu.type]?.nom} {reduit ? '▴' : '▾'}</button>
        <button className="lien petit" style={{ padding: 4 }} onClick={onQuitter}>Arrêter</button>
      </div>
      {!reduit && Contenu && <div style={{ marginTop: 8 }}><Contenu {...props} /></div>}
    </div>
  )
}

const Info = ({ children }) => <div className="mt petit centre" style={{ marginTop: 8 }}>{children}</div>
const Suite = ({ onClick, children }) => <button className="sec petit-bt" style={{ width: '100%', marginTop: 8 }} onClick={onClick}>{children}</button>
const attente = (c) => (c.moi === undefined ? (c.lui !== undefined ? 'L’autre a répondu. À toi !' : 'Choisis ta réponse.') : 'En attente de sa réponse…')

// ---------- Jeux à choix ----------
function Choix({ options, c, choisir, colonnes = 2 }) {
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <div className="jeu-choix" style={{ gridTemplateColumns: `repeat(${colonnes}, 1fr)` }}>
      {options.map((opt, i) => (
        <button key={i} className={`jeu-bt ${c.moi === i ? 'on' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
          {opt}
          {fini && c.lui === i && <span className="jeu-lui">son choix</span>}
        </button>
      ))}
    </div>
  )
}

function JeuPreferes({ jeu, manche, c, choisir, suite }) {
  const q = pris(PREFERES, jeu.graine, manche)
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <>
      <div className="jeu-q">Tu préfères…</div>
      <Choix options={q} c={c} choisir={choisir} />
      <Info>{fini ? (c.moi === c.lui ? 'Même choix ! 🤝' : 'Pas le même choix. Explique-toi 😄') : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Question suivante</Suite>}
    </>
  )
}

function JeuAccord({ jeu, manche, c, choisir, suite }) {
  const q = pris(AFFIRMATIONS, jeu.graine, manche)
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <>
      <div className="jeu-q">« {q} »</div>
      <Choix options={['D’accord', 'Pas d’accord']} c={c} choisir={choisir} />
      <Info>{fini ? (c.moi === c.lui ? 'Vous êtes d’accord 🤝' : 'Désaccord ! Défends ton point de vue 😄') : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Affirmation suivante</Suite>}
    </>
  )
}

function JeuNote({ jeu, manche, c, choisir, suite }) {
  const q = pris(A_NOTER, jeu.graine, manche)
  const fini = c.moi !== undefined && c.lui !== undefined
  const ecart = fini ? Math.abs(c.moi - c.lui) : 0
  return (
    <>
      <div className="jeu-q">Note de 1 à 5 : <b>{q}</b></div>
      <Choix options={['1', '2', '3', '4', '5']} c={c} choisir={choisir} colonnes={5} />
      <Info>{fini ? `Toi ${c.moi + 1} · L’autre ${c.lui + 1}${ecart === 0 ? ' — pareil !' : ecart >= 3 ? ' — gros écart, explique-toi 😄' : ''}` : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Suivant</Suite>}
    </>
  )
}

function JeuBrise({ jeu, manche, suite }) {
  return (
    <>
      <div className="jeu-q grand">{pris(BRISE_GLACE, jeu.graine, manche)}</div>
      <Info>Répondez tous les deux dans la discussion.</Info>
      <Suite onClick={suite}>Autre question</Suite>
    </>
  )
}

function JeuQuiz({ jeu, manche, c, coups, choisir, suite }) {
  const [q, rep, bonne] = pris(QUIZ, jeu.graine, manche)
  const fini = c.moi !== undefined && c.lui !== undefined
  let moi = 0
  let lui = 0
  Object.entries(coups).forEach(([m, x]) => {
    const b = pris(QUIZ, jeu.graine, Number(m))[2]
    if (x.moi !== undefined && x.lui !== undefined) {
      if (x.moi === b) moi += 1
      if (x.lui === b) lui += 1
    }
  })
  return (
    <>
      <div className="mt petit centre">Toi {moi} – {lui} L’autre</div>
      <div className="jeu-q">{q}</div>
      <div className="jeu-choix" style={{ gridTemplateColumns: '1fr' }}>
        {rep.map((r, i) => (
          <button key={i} className={`jeu-bt ligne-bt ${c.moi === i ? 'on' : ''} ${fini && i === bonne ? 'bon' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
            {r}
            {fini && c.lui === i && <span className="jeu-lui">son choix</span>}
          </button>
        ))}
      </div>
      <Info>{fini ? (c.moi === bonne ? 'Bonne réponse ✓' : `Raté, c’était « ${rep[bonne]} »`) : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Question suivante</Suite>}
    </>
  )
}

function JeuPfc({ coups, manche, c, choisir, suite }) {
  let moi = 0
  let lui = 0
  Object.values(coups).forEach((x) => {
    if (x.moi && x.lui && x.moi !== x.lui) BAT[x.moi] === x.lui ? (moi += 1) : (lui += 1)
  })
  const fini = c.moi && c.lui
  const termine = moi >= 3 || lui >= 3
  return (
    <>
      <div className="mt petit centre">Toi {moi} – {lui} L’autre</div>
      {termine ? (
        <div className="centre" style={{ margin: '10px 0', fontWeight: 800 }}>{moi >= 3 ? 'Tu as gagné la partie 🏆' : 'L’autre a gagné la partie'}</div>
      ) : (
        <>
          <div className="jeu-choix trois">
            {Object.entries(COUPS).map(([k, e]) => (
              <button key={k} className={`jeu-bt ${c.moi === k ? 'on' : ''}`} disabled={Boolean(c.moi)} onClick={() => choisir(k)} aria-label={k}>
                <span style={{ fontSize: 24 }}>{e}</span>
              </button>
            ))}
          </div>
          <Info>
            {!fini && (c.moi ? 'En attente de son coup…' : c.lui ? 'L’autre a joué. À toi !' : 'Joue ton coup.')}
            {fini && <>{COUPS[c.moi]} contre {COUPS[c.lui]} · <b>{c.moi === c.lui ? 'Égalité' : BAT[c.moi] === c.lui ? 'Gagné !' : 'Perdu'}</b></>}
          </Info>
          {fini && <Suite onClick={suite}>Manche {manche + 2}</Suite>}
        </>
      )}
    </>
  )
}

// ---------- 2 vérités, 1 mensonge ----------
function JeuVerites({ manche, c, choisir, suite, donnees, setDonnees, envoyer, jeCommence }) {
  const p = donnees[manche]
  if (jeCommence) {
    return (
      <Conteur key={manche} envoye={p} devine={c.lui} onSuite={suite} envoyer={(liste, mensonge) => {
        setDonnees((x) => ({ ...x, [manche]: { liste, mensonge } }))
        envoyer({ t: 'phrases', manche, liste, mensonge })
      }} />
    )
  }
  if (!p) return <Info>L’autre écrit ses 3 phrases…</Info>
  return (
    <>
      <div className="mt petit" style={{ marginBottom: 6 }}>Laquelle est le mensonge ?</div>
      {p.liste.map((s, i) => (
        <button key={i} className={`jeu-ligne bt ${c.moi === i ? 'on' : ''} ${c.moi !== undefined && i === p.mensonge ? 'faux' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
          {s}
        </button>
      ))}
      {c.moi !== undefined && (
        <>
          <div className="centre" style={{ marginTop: 8, fontWeight: 700 }}>{c.moi === p.mensonge ? 'Bien vu ! 🎯' : 'Raté, c’était l’autre phrase.'}</div>
          <Suite onClick={suite}>À toi de raconter</Suite>
        </>
      )}
    </>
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
        <Info>{devine === undefined ? 'L’autre cherche le mensonge…' : devine === envoye.mensonge ? 'Trouvé ! Il/elle a vu clair.' : 'Raté ! Tu l’as eu(e) 😄'}</Info>
        {devine !== undefined && <Suite onClick={onSuite}>À l’autre de raconter</Suite>}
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

// ---------- Devine le nombre ----------
// Celui qui « pense » choisit un nombre ; son appareil répond automatiquement Plus / Moins.
function JeuNombre({ manche, donnees, setDonnees, envoyer, suite, jeCommence }) {
  const d = donnees[manche] || {}
  const essais = d.essais || []
  const [saisie, setSaisie] = useState('')
  const trouve = essais.some((e) => e.r === 'trouve')

  // Côté « penseur » : répondre aux essais reçus
  useEffect(() => {
    if (!jeCommence || !d.secret) return
    essais.forEach((e, i) => {
      if (e.r) return
      const r = e.v === d.secret ? 'trouve' : e.v < d.secret ? 'plus' : 'moins'
      setDonnees((x) => {
        const y = x[manche] || {}
        return { ...x, [manche]: { ...y, essais: (y.essais || []).map((z, k) => (k === i ? { ...z, r } : z)) } }
      })
      envoyer({ t: 'reponse', manche, i, r })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [essais.length, d.secret, jeCommence])

  const n = Number(saisie)
  const valide = saisie !== '' && Number.isInteger(n) && n >= 1 && n <= 100

  const liste = (
    <div className="essais">
      {essais.map((e, i) => (
        <span key={i} className={`essai ${e.r || ''}`}>{e.v} {e.r === 'plus' ? '↑' : e.r === 'moins' ? '↓' : e.r === 'trouve' ? '✓' : '…'}</span>
      ))}
    </div>
  )

  if (jeCommence) {
    if (!d.secret) {
      return (
        <>
          <div className="mt petit" style={{ marginBottom: 6 }}>Choisis un nombre secret entre 1 et 100. L’autre doit le deviner.</div>
          <div className="ligne">
            <input className="jeu-input" inputMode="numeric" value={saisie} placeholder="Ton nombre secret" onChange={(e) => setSaisie(e.target.value.replace(/\D/g, '').slice(0, 3))} />
            <button className="cta petit-bt" disabled={!valide} onClick={() => { setDonnees((x) => ({ ...x, [manche]: { ...x[manche], secret: n } })); setSaisie('') }}>Valider</button>
          </div>
        </>
      )
    }
    return (
      <>
        <div className="mt petit centre">Ton nombre : <b>{d.secret}</b> · l’autre cherche</div>
        {liste}
        {trouve && <><Info>Trouvé en {essais.length} essai{essais.length > 1 ? 's' : ''} !</Info><Suite onClick={suite}>À toi de deviner</Suite></>}
      </>
    )
  }
  const enAttente = essais.length > 0 && !essais[essais.length - 1].r
  return (
    <>
      <div className="mt petit centre">Devine le nombre de l’autre (1 à 100)</div>
      {liste}
      {trouve ? (
        <><Info>Bravo, trouvé en {essais.length} essai{essais.length > 1 ? 's' : ''} 🎯</Info><Suite onClick={suite}>À toi de faire deviner</Suite></>
      ) : (
        <div className="ligne" style={{ marginTop: 8 }}>
          <input className="jeu-input" inputMode="numeric" value={saisie} placeholder="Ton essai" onChange={(e) => setSaisie(e.target.value.replace(/\D/g, '').slice(0, 3))} />
          <button className="cta petit-bt" disabled={!valide || enAttente} onClick={() => {
            setDonnees((x) => ({ ...x, [manche]: { ...x[manche], essais: [...(x[manche]?.essais || []), { v: n }] } }))
            envoyer({ t: 'essai', manche, v: n })
            setSaisie('')
          }}>Essayer</button>
        </div>
      )}
    </>
  )
}

// ---------- Jeux de plateau (tour par tour) ----------
function aMonTour(tour, jeCommence) {
  return (tour.length % 2 === 0) === jeCommence
}

function FinPartie({ texte, rejouer }) {
  return (
    <>
      <div className="centre" style={{ marginTop: 8, fontWeight: 800 }}>{texte}</div>
      <Suite onClick={rejouer}>Rejouer</Suite>
    </>
  )
}

const LIGNES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

function JeuMorpion({ tour, jouerCoup, rejouer, jeCommence }) {
  const grille = Array(9).fill(null)
  tour.forEach((v, i) => { grille[v] = i % 2 === 0 ? 'premier' : 'second' })
  const moiSymbole = jeCommence ? 'premier' : 'second'
  const gagnant = LIGNES3.map((l) => (grille[l[0]] && l.every((k) => grille[k] === grille[l[0]]) ? grille[l[0]] : null)).find(Boolean)
  const plein = tour.length === 9
  const monTour = aMonTour(tour, jeCommence)
  const symbole = (s) => (s === 'premier' ? '✕' : s === 'second' ? '◯' : '')
  return (
    <>
      <div className="plateau morpion">
        {grille.map((s, i) => (
          <button key={i} className={`case ${s === moiSymbole ? 'moi' : s ? 'lui' : ''}`} disabled={Boolean(s) || !monTour || Boolean(gagnant)} onClick={() => jouerCoup(i)} aria-label={`Case ${i + 1}`}>{symbole(s)}</button>
        ))}
      </div>
      {gagnant || plein ? (
        <FinPartie texte={gagnant ? (gagnant === moiSymbole ? 'Tu as gagné 🏆' : 'L’autre a gagné') : 'Match nul'} rejouer={rejouer} />
      ) : (
        <Info>Tu joues les {symbole(moiSymbole)} · {monTour ? 'À toi de jouer' : 'Tour de l’autre…'}</Info>
      )}
    </>
  )
}

function JeuP4({ tour, jouerCoup, rejouer, jeCommence }) {
  const L = 6
  const C = 7
  const g = Array.from({ length: L }, () => Array(C).fill(null))
  tour.forEach((col, i) => {
    for (let r = L - 1; r >= 0; r -= 1) {
      if (!g[r][col]) { g[r][col] = i % 2 === 0 ? 'premier' : 'second'; break }
    }
  })
  const moi = jeCommence ? 'premier' : 'second'
  let gagnant = null
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]]
  for (let r = 0; r < L && !gagnant; r += 1) {
    for (let c = 0; c < C && !gagnant; c += 1) {
      const v = g[r][c]
      if (!v) continue
      for (const [dr, dc] of dirs) {
        let k = 1
        while (k < 4 && g[r + dr * k]?.[c + dc * k] === v) k += 1
        if (k === 4) { gagnant = v; break }
      }
    }
  }
  const plein = tour.length === L * C
  const monTour = aMonTour(tour, jeCommence)
  return (
    <>
      <div className="plateau p4">
        {Array.from({ length: C }, (_, col) => (
          <button key={col} className="colonne" disabled={!monTour || Boolean(gagnant) || Boolean(g[0][col])} onClick={() => jouerCoup(col)} aria-label={`Colonne ${col + 1}`}>
            {g.map((ligne, r) => <span key={r} className={`jeton ${ligne[col] === moi ? 'moi' : ligne[col] ? 'lui' : ''}`} />)}
          </button>
        ))}
      </div>
      {gagnant || plein ? (
        <FinPartie texte={gagnant ? (gagnant === moi ? 'Tu as gagné 🏆' : 'L’autre a gagné') : 'Match nul'} rejouer={rejouer} />
      ) : (
        <Info><span className="jeton moi mini" /> tes jetons · {monTour ? 'Touche une colonne' : 'Tour de l’autre…'}</Info>
      )}
    </>
  )
}

function JeuAllumettes({ tour, jouerCoup, rejouer, jeCommence }) {
  const total = 15
  const reste = total - tour.reduce((a, b) => a + b, 0)
  const monTour = aMonTour(tour, jeCommence)
  const fini = reste <= 0
  // Celui qui a pris la dernière a perdu : c'est l'auteur du dernier coup.
  const dernierEstMoi = fini && !monTour
  return (
    <>
      <div className="allumettes" aria-label={`${reste} allumettes`}>
        {Array.from({ length: Math.max(reste, 0) }, (_, i) => <span key={i} className="allumette" />)}
      </div>
      {fini ? (
        <FinPartie texte={dernierEstMoi ? 'Tu as pris la dernière… perdu !' : 'L’autre a pris la dernière : tu as gagné 🏆'} rejouer={rejouer} />
      ) : (
        <>
          <div className="jeu-choix trois" style={{ marginTop: 8 }}>
            {[1, 2, 3].map((n) => (
              <button key={n} className="jeu-bt" disabled={!monTour || n > reste} onClick={() => jouerCoup(n)}>Prendre {n}</button>
            ))}
          </div>
          <Info>{reste} restante{reste > 1 ? 's' : ''} · {monTour ? 'À toi' : 'Tour de l’autre…'}</Info>
        </>
      )}
    </>
  )
}
