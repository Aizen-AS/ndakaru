import { useEffect, useState } from 'react'
import { analyser } from '../lib/filtre.js'
import { pris, melanger } from './jeuxOutils.js'
import { JeuJamais, JeuVerite, JeuComplete, JeuCalcul, JeuReflexes, JeuDrapeaux, JeuGeant, JeuCarres, JeuMemoire, JeuBenn, JeuActionVerite } from './Jeux2.jsx'

// Jeux à deux. Les coups passent par le même canal que les messages.
// Chaque partie : { id, type, inviteur (bool), graine }
export const JEUX = {
  preferes: { nom: 'Tu préfères…', detail: 'Deux choix, chacun répond, on compare.', cat: 'parler' },
  accord: { nom: 'D’accord ou pas ?', detail: 'Une affirmation, chacun donne son avis.', cat: 'parler' },
  note: { nom: 'Note de 1 à 5', detail: 'Notez la même chose, puis comparez.', cat: 'parler' },
  brise: { nom: 'Brise-glace', detail: 'Des questions pour vraiment se connaître.', cat: 'parler' },
  verites: { nom: '2 vérités, 1 mensonge', detail: 'Trouve le mensonge parmi trois phrases.', cat: 'parler' },
  jamais: { nom: 'Je n’ai jamais…', detail: 'Déjà fait ou jamais ? Vous comparez.', cat: 'parler' },
  aov: { nom: 'Action ou vérité', detail: 'Chacun son tour : action ou vérité ? L’autre écrit le défi ou la question.', cat: 'parler' },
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
  benn: { nom: 'Unoo 🃏', detail: 'Jeu de cartes : même couleur ou même symbole, +2, +4, joker. Vide ta main le premier.', cat: 'plateau' },
}

// Numéro fixe de chaque jeu pour les statistiques (ne jamais réordonner : ajouter les nouveaux à la fin)
export const NUMERO_JEU = [
  'preferes', 'accord', 'note', 'brise', 'verites', 'jamais', 'verite', 'complete',
  'quiz', 'nombre', 'pfc', 'calcul', 'reflexes', 'drapeaux',
  'morpion', 'p4', 'allumettes', 'geant', 'carres', 'memoire', 'benn',
  'aov',
]
export const numeroJeu = (type) => NUMERO_JEU.indexOf(type) + 1

// Jeux affichés en premier dans la liste, dans cet ordre
export const EN_HAUT = ['benn', 'p4', 'morpion', 'aov', 'reflexes', 'pfc', 'nombre']

export const CATEGORIES = [
  ['parler', 'Pour parler'],
  ['defi', 'Défis'],
  ['plateau', 'Jeux de plateau'],
]

const PREFERES = [["Thiéboudienne", "Yassa"], ["Vivre à Dakar", "Vivre à l’étranger"], ["Plage le dimanche", "Grasse matinée"], ["Mbalax", "Rap galsen"], ["Lutte", "Foot"], ["Être riche et seul", "Être pauvre et entouré"], ["Appel", "Message"], ["Ataya toute la nuit", "Dormir tôt"], ["Voyager seul", "Voyager en groupe"], ["Savoir voler", "Être invisible"], ["Mariage en grand", "Mariage simple"], ["Être ton propre patron", "Salarié bien payé"], ["Connaître ton futur", "Changer ton passé"], ["Plus jamais avoir chaud", "Plus jamais de coupure de courant"], ["Avoir 1 million maintenant", "Avoir 10 millions dans 5 ans"], ["Dibi", "Fataya"], ["Bissap", "Bouye"], ["Être respecté", "Être aimé"], ["Une vie longue et calme", "Une vie courte et intense"], ["Dire toujours la vérité", "Pouvoir mentir sans jamais être découvert"], ["Savoir ce que les gens pensent de toi", "Ne jamais le savoir"], ["Réussir sans diplôme", "Avoir un diplôme sans réussir"], ["Un grand amour qui finit", "Une relation tranquille qui dure"], ["Revivre ta meilleure journée", "Vivre une journée de ton futur"], ["Être célèbre au Sénégal", "Être inconnu mais très riche"], ["Perdre tous tes souvenirs", "Ne plus pouvoir en créer de nouveaux"], ["Pardonner sans oublier", "Oublier sans pardonner"], ["Un travail passionnant mal payé", "Un travail ennuyeux très bien payé"], ["Vivre au village avec tout le confort", "Vivre en ville sans confort"], ["Que tes parents lisent tes messages", "Que ton ex lise tes messages"], ["Avoir raison", "Avoir la paix"], ["Être le plus intelligent de la salle", "Être le plus drôle de la salle"], ["Un ami très honnête", "Un ami toujours loyal"], ["Construire au pays", "Réussir à l’étranger"], ["Parler toutes les langues", "Jouer de tous les instruments"], ["Savoir exactement quand tu vas mourir", "Ne jamais savoir"], ["Un mariage d’amour sans argent", "Un mariage de raison très confortable"], ["Que tout le monde t’oublie", "Que tout le monde se souvienne de ta pire honte"], ["Vivre 100 ans en bonne santé seul", "Vivre 70 ans entouré"], ["Changer le monde sans que personne le sache", "Être célèbre sans rien changer"], ["Une vérité qui fait mal", "Un mensonge qui rassure"], ["Être parent jeune", "Être parent tard"], ["Travailler pour une grande entreprise", "Lancer ton propre business"], ["Ne plus jamais utiliser les réseaux sociaux", "Ne plus jamais regarder de séries ni de films"], ["Retourner à 15 ans avec ta tête d’aujourd’hui", "Avoir 40 ans demain avec tout réussi"], ["Vivre dans le passé (Sénégal des années 60)", "Vivre dans le futur (Sénégal de 2080)"], ["Être très beau / belle", "Être très charismatique"], ["Gagner tous les débats", "Ne jamais te disputer"], ["Un mariage polygame heureux", "Un mariage monogame compliqué"], ["Être aimé par beaucoup de gens", "Être compris par une seule personne"]]

const AFFIRMATIONS = ["L’argent fait le bonheur.", "Le premier rendez-vous, c’est l’homme qui paie.", "On peut être ami avec son ex.", "Il vaut mieux étudier à l’étranger.", "Le mariage avant 25 ans, c’est trop tôt.", "Les réseaux sociaux rendent malheureux.", "On doit tout dire à son partenaire.", "Il faut savoir cuisiner pour se marier.", "La jalousie est une preuve d’amour.", "Mieux vaut un petit salaire stable qu’un gros salaire risqué.", "On peut aimer deux personnes en même temps.", "Le talent compte moins que le travail.", "On ne change jamais vraiment après 30 ans.", "Pardonner, c’est oublier.", "Le bonheur se décide, il ne dépend pas des circonstances.", "Les parents doivent choisir le métier de leurs enfants.", "Une amitié homme-femme sans ambiguïté, c’est possible.", "Il faut tout quitter pour suivre son rêve.", "Réussir à l’étranger, c’est trahir un peu son pays.", "L’école ne prépare pas à la vraie vie.", "La politesse est plus importante que l’honnêteté.", "Les gens ne changent que lorsqu’ils souffrent.", "Être seul est mieux qu’être mal accompagné, toujours.", "La religion et la science ne s’opposent pas.", "On devrait apprendre le wolof à l’école avant le français.", "Le succès sur les réseaux sociaux est un vrai métier.", "Il faut garder ses problèmes de couple pour soi, même avec sa famille.", "Un salaire devrait être public, comme ça tout le monde sait.", "L’intelligence artificielle va créer plus d’emplois qu’elle n’en détruit.", "La première impression est presque toujours la bonne.", "Il faut tester la vie à deux avant le mariage.", "Le Sénégal sera un pays riche dans 20 ans.", "On a le droit de couper les ponts avec un membre de sa famille.", "Les enfants d’aujourd’hui sont trop gâtés.", "On regrette plus ce qu’on n’a pas fait que ce qu’on a fait.", "Un vrai leader doit être craint.", "L’argent change toujours les gens.", "La dot devrait avoir une limite fixée par la loi.", "Mieux vaut un mauvais accord qu’un bon procès.", "On peut être heureux sans jamais se marier.", "Les études longues ne valent plus le coup.", "Partager sa vie sur les réseaux, c’est se mettre en danger.", "La sincérité excuse tout."]

const A_NOTER = ["Ta journée d’aujourd’hui", "Ton niveau en cuisine", "Ta patience", "Ton humour", "Les embouteillages à Dakar", "Ton envie de voyager", "Ton niveau en danse", "Ta ponctualité", "Ton niveau de timidité", "Ta motivation au travail ou à l’école", "Ta confiance en toi en ce moment", "Ta capacité à pardonner", "Ta jalousie", "Ta discipline avec l’argent", "Ton niveau de stress cette semaine", "Ta satisfaction de ta vie actuelle", "Ton optimisme pour l’avenir du Sénégal", "Ta capacité à dire non", "Ton envie de quitter ton quartier", "Ta relation avec ta famille", "Ton niveau de procrastination", "Ta curiosité", "Ton honnêteté avec toi-même", "Ta peur de l’échec", "Ton besoin d’être seul(e)", "Ta capacité à garder un secret", "Ta rancune", "Ton niveau de romantisme", "Ta dépendance à ton téléphone", "Ton courage pour changer de vie", "Ta fierté", "Ton sens de l’orientation", "Ta capacité à demander de l’aide", "Ton niveau d’ambition", "La qualité de ton sommeil", "Ta foi en l’amour"]

const BRISE_GLACE = ["C’est quoi le meilleur moment de ta semaine ?", "Si tu gagnais 10 millions demain, tu fais quoi en premier ?", "Un rêve que tu n’as jamais dit à personne ?", "Ton meilleur souvenir d’enfance ?", "Si tu pouvais changer une chose au Sénégal ?", "Le métier de tes rêves ?", "Une chose que tu veux apprendre cette année ?", "La personne qui t’inspire le plus, et pourquoi ?", "Qu’est-ce qui te rend vraiment fier(e) de toi, au fond ?", "Quelle leçon as-tu apprise trop tard ?", "Qu’est-ce que les gens comprennent mal chez toi ?", "Si tu pouvais parler à toi-même il y a 5 ans, tu dirais quoi ?", "Qu’est-ce qui te fait te sentir vraiment vivant(e) ?", "Quelle décision a le plus changé ta vie ?", "De quoi as-tu le plus peur pour ton avenir ?", "Quelle valeur ne négocieras-tu jamais ?", "Qu’est-ce que l’amitié veut dire pour toi ?", "Qu’est-ce qui te manque le plus de ton enfance ?", "Quel moment difficile t’a rendu(e) plus fort(e) ?", "Tu crois au destin ou on construit tout soi-même ?", "Qu’est-ce qui te stresse le plus en ce moment ?", "À quoi ressemble une vie réussie, pour toi ?", "Quelle personne a changé ta façon de voir le monde ?", "Qu’est-ce que tu ferais si tu étais sûr(e) de ne pas échouer ?", "Une habitude que tu veux absolument changer ?", "Qu’est-ce que tu aimerais que les gens disent de toi plus tard ?", "Quel compliment t’a le plus marqué(e) ?", "Qu’est-ce qui te met en colère dans la société ?", "Si tu devais vivre dans une autre ville du Sénégal, laquelle et pourquoi ?", "Qu’est-ce que tes parents t’ont transmis de plus important ?", "Quelle est ta définition de la liberté ?", "Tu es plus cœur ou plus raison quand tu décides ?", "Un livre, un film ou une chanson qui t’a vraiment touché(e) ?", "Qu’est-ce que tu n’oses pas encore faire ?", "Si tu ne pouvais garder que 3 personnes dans ta vie ?", "Quel est ton plus grand défaut, honnêtement ?", "Qu’est-ce qui te donne de l’espoir ces temps-ci ?", "Qu’est-ce que tu aurais aimé qu’on t’apprenne à l’école ?", "Une injustice que tu n’as jamais oubliée ?", "Comment tu te vois dans 10 ans, vraiment ?", "Qu’est-ce que tu fais quand tu te sens seul(e) ?", "Qu’est-ce qui compte le plus : la famille, l’amour ou la carrière ?"]

// [question, [réponses], indice de la bonne réponse]
const QUIZ = [["En quelle année le Sénégal est-il devenu indépendant ?", ["1958", "1960", "1965"], 1], ["Qui fut le premier président du Sénégal ?", ["Abdou Diouf", "Léopold Sédar Senghor", "Abdoulaye Wade"], 1], ["Le lac Rose s’appelle aussi…", ["Lac Retba", "Lac de Guiers", "Lac Tanma"], 0], ["Quel est le pays le plus peuplé d’Afrique ?", ["Égypte", "Éthiopie", "Nigeria"], 2], ["Combien de pays compte l’Afrique ?", ["48", "54", "60"], 1], ["Quelle est la capitale officielle de la Côte d’Ivoire ?", ["Abidjan", "Yamoussoukro", "Bouaké"], 1], ["Quel pays a gagné la CAN jouée en 2022 ?", ["Égypte", "Cameroun", "Sénégal"], 2], ["Qui a fondé la confrérie mouride ?", ["El Hadji Malick Sy", "Cheikh Ahmadou Bamba", "Seydina Limamou Laye"], 1], ["Vers quel pays Cheikh Ahmadou Bamba a-t-il été exilé en 1895 ?", ["Le Gabon", "La Mauritanie", "Le Congo"], 0], ["Quelle ville était la capitale de l’AOF avant Dakar ?", ["Rufisque", "Gorée", "Saint-Louis"], 2], ["Quel damel du Cayor a résisté aux Français jusqu’à sa mort en 1886 ?", ["Lat Dior", "Alboury Ndiaye", "El Hadj Omar Tall"], 0], ["Avec quel territoire le Sénégal a-t-il formé la Fédération du Mali (1959-1960) ?", ["La Guinée", "Le Soudan français", "La Mauritanie"], 1], ["Qui fut le premier député africain élu à l’Assemblée nationale française (1914) ?", ["Blaise Diagne", "Lamine Guèye", "Galandou Diouf"], 0], ["Qui a écrit « Une si longue lettre » ?", ["Aminata Sow Fall", "Mariama Bâ", "Ken Bugul"], 1], ["Qui a écrit « L’Aventure ambiguë » ?", ["Cheikh Hamidou Kane", "Ousmane Sembène", "Birago Diop"], 0], ["L’Université de Dakar porte le nom de quel savant ?", ["Cheikh Anta Diop", "Amadou Hampâté Bâ", "Souleymane Bachir Diagne"], 0], ["En quelle année le Monument de la Renaissance africaine a-t-il été inauguré ?", ["2000", "2010", "2015"], 1], ["Combien de régions compte le Sénégal ?", ["11", "14", "16"], 1], ["Quelle ville sénégalaise est surnommée la « Venise africaine » ?", ["Ziguinchor", "Saint-Louis", "Mbour"], 1], ["La pointe des Almadies est le point le plus à l’ouest…", ["du Sénégal seulement", "de l’Afrique continentale", "de l’Afrique de l’Ouest seulement"], 1], ["Où se trouve le siège de la BCEAO ?", ["Abidjan", "Dakar", "Lomé"], 1], ["Combien de pays partagent le franc CFA de l’UEMOA ?", ["6", "8", "14"], 1], ["Que signifie le mot wolof « teranga » ?", ["Le courage", "L’hospitalité", "La patience"], 1], ["Contre quel pays le Sénégal a-t-il gagné le match d’ouverture du Mondial 2002 ?", ["La France", "L’Uruguay", "Le Danemark"], 0], ["Combien de fois Sadio Mané a-t-il été élu Ballon d’or africain ?", ["1 fois", "2 fois", "3 fois"], 1], ["Quel est le plus grand pays d’Afrique par la superficie ?", ["La RD Congo", "Le Soudan", "L’Algérie"], 2], ["Quelle est la capitale du Nigeria ?", ["Lagos", "Abuja", "Kano"], 1], ["Quelle est la capitale de la Tanzanie ?", ["Dar es Salam", "Dodoma", "Arusha"], 1], ["Quelle est la capitale officielle du Bénin ?", ["Cotonou", "Porto-Novo", "Parakou"], 1], ["Quelle est la capitale du Malawi ?", ["Lilongwe", "Blantyre", "Lusaka"], 0], ["Lequel de ces pays ne borde PAS le lac Victoria ?", ["Le Kenya", "L’Ouganda", "Le Rwanda"], 2], ["Quel pays africain n’a jamais été colonisé durablement ?", ["L’Éthiopie", "Le Ghana", "Le Maroc"], 0], ["Qui fut le premier président du Ghana indépendant ?", ["Kwame Nkrumah", "Jerry Rawlings", "John Kufuor"], 0], ["De quel pays Patrice Lumumba fut-il Premier ministre ?", ["Le Congo (actuelle RDC)", "L’Angola", "Le Cameroun"], 0], ["Dans quelle ville l’Organisation de l’unité africaine a-t-elle été créée en 1963 ?", ["Accra", "Addis-Abeba", "Le Caire"], 1], ["Dans quel pays se trouve la ville historique de Tombouctou ?", ["Le Niger", "Le Mali", "La Mauritanie"], 1], ["Quel était le nom colonial du Mali ?", ["Haute-Volta", "Soudan français", "Dahomey"], 1], ["Dans quel pays se trouve le Kilimandjaro ?", ["Le Kenya", "La Tanzanie", "L’Ouganda"], 1], ["Quel pays africain est le 2e plus peuplé, après le Nigeria ?", ["L’Égypte", "L’Éthiopie", "La RD Congo"], 1], ["Quelle est la monnaie du Ghana ?", ["Le cedi", "Le naira", "Le shilling"], 0], ["Quel gisement pétrolier sénégalais est exploité depuis 2024 ?", ["Sangomar", "Yakaar", "Kayar"], 0], ["Quelle planète est la plus proche du Soleil ?", ["Vénus", "Mercure", "Mars"], 1], ["Quel est le symbole chimique de l’or ?", ["Ag", "Au", "Or"], 1], ["Combien d’os compte le squelette d’un adulte ?", ["186", "206", "256"], 1], ["Quel gaz est le plus abondant dans l’air que l’on respire ?", ["L’oxygène", "L’azote", "Le gaz carbonique"], 1], ["Combien de chromosomes possède une cellule humaine normale ?", ["23", "46", "64"], 1], ["Quel est le plus grand organe du corps humain ?", ["Le foie", "La peau", "Les poumons"], 1], ["Quelle est la vitesse approximative de la lumière ?", ["300 000 km/s", "30 000 km/s", "3 000 000 km/s"], 0], ["Lequel de ces nombres est premier ?", ["51", "53", "57"], 1], ["Combien font 2 puissance 10 ?", ["512", "1 000", "1 024"], 2], ["Combien y a-t-il de minutes dans une journée ?", ["1 240", "1 440", "1 640"], 1], ["Quel animal terrestre est le plus rapide ?", ["Le lion", "L’antilope", "Le guépard"], 2], ["Qui a peint La Joconde ?", ["Michel-Ange", "Léonard de Vinci", "Raphaël"], 1], ["Quelle langue compte le plus de locuteurs natifs au monde ?", ["L’anglais", "L’espagnol", "Le mandarin"], 2], ["Quel est l’élément chimique de symbole Fe ?", ["Le fer", "Le fluor", "Le phosphore"], 0], ["Combien de côtés a un hexagone ?", ["5", "6", "8"], 1]]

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

  const props = { jeu, manche, c, coups, choisir, suite, donnees, setDonnees, envoyer, partager, tour, jouerCoup, rejouer, jeCommence, terminer: onQuitter }
  const Contenu = {
    preferes: JeuPreferes, accord: JeuAccord, note: JeuNote, brise: JeuBrise, quiz: JeuQuiz,
    pfc: JeuPfc, verites: JeuVerites, nombre: JeuNombre, morpion: JeuMorpion, p4: JeuP4, allumettes: JeuAllumettes,
    jamais: JeuJamais, verite: JeuVerite, complete: JeuComplete, calcul: JeuCalcul, reflexes: JeuReflexes, drapeaux: JeuDrapeaux,
    geant: JeuGeant, carres: JeuCarres, memoire: JeuMemoire, benn: JeuBenn, aov: JeuActionVerite,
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
// Plus de questions : le jeu s'arrête (pas de boucle)
export function FinQuestions({ total, resume, terminer }) {
  return (
    <>
      <div className="jeu-q grand centre">Vous avez fait le tour 🎉</div>
      <Info>Les {total} questions de ce jeu sont passées.{resume ? ` ${resume}` : ''}</Info>
      <Suite onClick={terminer}>Terminer le jeu</Suite>
    </>
  )
}
export const Progression = ({ manche, total }) => <div className="mt mini centre jeu-prog">Question {Math.min(manche + 1, total)} / {total}</div>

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

// Nombre de manches où les deux ont fait le même choix
const memes = (coups) => Object.values(coups).filter((x) => x.moi !== undefined && x.moi === x.lui).length

function JeuPreferes({ jeu, manche, c, coups, choisir, suite, terminer }) {
  const q = pris(PREFERES, jeu.graine, manche)
  if (!q) return <FinQuestions total={PREFERES.length} resume={`Même choix ${memes(coups)} fois.`} terminer={terminer} />
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <>
      <Progression manche={manche} total={PREFERES.length} />
      <div className="jeu-q">Tu préfères…</div>
      <Choix options={q} c={c} choisir={choisir} />
      <Info>{fini ? (c.moi === c.lui ? 'Même choix ! 🤝' : 'Pas le même choix. Explique-toi 😄') : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Question suivante</Suite>}
    </>
  )
}

function JeuAccord({ jeu, manche, c, coups, choisir, suite, terminer }) {
  const q = pris(AFFIRMATIONS, jeu.graine, manche)
  if (!q) return <FinQuestions total={AFFIRMATIONS.length} resume={`D’accord ${memes(coups)} fois.`} terminer={terminer} />
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <>
      <Progression manche={manche} total={AFFIRMATIONS.length} />
      <div className="jeu-q">« {q} »</div>
      <Choix options={['D’accord', 'Pas d’accord']} c={c} choisir={choisir} />
      <Info>{fini ? (c.moi === c.lui ? 'Vous êtes d’accord 🤝' : 'Désaccord ! Défends ton point de vue 😄') : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Affirmation suivante</Suite>}
    </>
  )
}

function JeuNote({ jeu, manche, c, choisir, suite, terminer }) {
  const q = pris(A_NOTER, jeu.graine, manche)
  if (!q) return <FinQuestions total={A_NOTER.length} terminer={terminer} />
  const fini = c.moi !== undefined && c.lui !== undefined
  const ecart = fini ? Math.abs(c.moi - c.lui) : 0
  return (
    <>
      <Progression manche={manche} total={A_NOTER.length} />
      <div className="jeu-q">Note de 1 à 5 : <b>{q}</b></div>
      <Choix options={['1', '2', '3', '4', '5']} c={c} choisir={choisir} colonnes={5} />
      <Info>{fini ? `Toi ${c.moi + 1} · L’autre ${c.lui + 1}${ecart === 0 ? ' — pareil !' : ecart >= 3 ? ' — gros écart, explique-toi 😄' : ''}` : attente(c)}</Info>
      {fini && <Suite onClick={suite}>Suivant</Suite>}
    </>
  )
}

function JeuBrise({ jeu, manche, suite, terminer }) {
  const q = pris(BRISE_GLACE, jeu.graine, manche)
  if (!q) return <FinQuestions total={BRISE_GLACE.length} terminer={terminer} />
  return (
    <>
      <Progression manche={manche} total={BRISE_GLACE.length} />
      <div className="jeu-q grand">{q}</div>
      <Info>Répondez tous les deux dans la discussion.</Info>
      <Suite onClick={suite}>Autre question</Suite>
    </>
  )
}

// Question du quiz n° m, avec les réponses dans un ordre mélangé (le même des deux côtés)
function questionQuiz(graine, m) {
  const q = pris(QUIZ, graine, m)
  if (!q) return null
  const ordre = melanger([0, 1, 2], graine * 31 + m * 7 + 1)
  return { texte: q[0], reponses: ordre.map((i) => q[1][i]), bonne: ordre.indexOf(q[2]) }
}

function JeuQuiz({ jeu, manche, c, coups, choisir, suite, terminer }) {
  let moi = 0
  let lui = 0
  Object.entries(coups).forEach(([m, x]) => {
    const qq = questionQuiz(jeu.graine, Number(m))
    if (qq && x.moi !== undefined && x.lui !== undefined) {
      if (x.moi === qq.bonne) moi += 1
      if (x.lui === qq.bonne) lui += 1
    }
  })
  const q = questionQuiz(jeu.graine, manche)
  if (!q) {
    const res = moi === lui ? 'Égalité parfaite 🤝' : moi > lui ? 'Tu as gagné 🏆' : 'L’autre a gagné 👏'
    return <FinQuestions total={QUIZ.length} resume={`Score final : toi ${moi} – ${lui} l’autre. ${res}`} terminer={terminer} />
  }
  const fini = c.moi !== undefined && c.lui !== undefined
  return (
    <>
      <div className="mt petit centre">Toi {moi} – {lui} L’autre · <span className="mt">{manche + 1}/{QUIZ.length}</span></div>
      <div className="jeu-q">{q.texte}</div>
      <div className="jeu-choix" style={{ gridTemplateColumns: '1fr' }}>
        {q.reponses.map((r, i) => (
          <button key={i} className={`jeu-bt ligne-bt ${c.moi === i ? 'on' : ''} ${fini && i === q.bonne ? 'bon' : ''}`} disabled={c.moi !== undefined} onClick={() => choisir(i)}>
            {r}
            {fini && c.lui === i && <span className="jeu-lui">son choix</span>}
          </button>
        ))}
      </div>
      <Info>{fini ? (c.moi === q.bonne ? 'Bonne réponse ✓' : `Raté, c’était « ${q.reponses[q.bonne]} »`) : attente(c)}</Info>
      {fini && <Suite onClick={suite}>{manche + 1 < QUIZ.length ? 'Question suivante' : 'Voir le résultat'}</Suite>}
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
