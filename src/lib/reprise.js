// Reprendre une discussion : après une actualisation (moins d'1 min) ou sur demande (20 min)
const EN_COURS = 'ndk-en-cours'
const DERNIERE = 'ndk-derniere'
export const RETOUR_AUTO_MS = 60 * 1000
export const DEMANDE_MS = 20 * 60 * 1000
// Fins qui ne permettent pas de reprendre
const BLOQUANTES = ['mineur_moi', 'mineur_autre', 'signale']

const lireJson = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null')
  } catch {
    return null
  }
}
const ecrireJson = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k)
    else localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* stockage indisponible */
  }
}

// On ne garde que les vrais messages (pas les cartes de jeux ni les messages système)
export const messagesAGarder = (l) =>
  l
    .filter((m) => (m.de === 'moi' || m.de === 'autre') && typeof m.texte === 'string')
    .slice(-80)
    .map(({ de, texte, mid, rep }) => ({ de, texte, mid, rep: rep || null }))

export function sauverEnCours(salon, messages, debut) {
  ecrireJson(EN_COURS, { salon, messages: messagesAGarder(messages), debut, t: Date.now() })
}

// Discussion encore en cours (actualisation récente) ; sinon elle devient « dernière discussion »
export function lireEnCours() {
  const e = lireJson(EN_COURS)
  if (!e?.salon?.salon) return null
  if (Date.now() - e.t < RETOUR_AUTO_MS) return e
  ecrireJson(EN_COURS, null)
  ecrireJson(DERNIERE, { salon: e.salon, messages: e.messages, fin: e.t })
  return null
}

export function finirEnCours(raison, salon, messages) {
  ecrireJson(EN_COURS, null)
  if (BLOQUANTES.includes(raison)) {
    if (lireJson(DERNIERE)?.salon?.salon === salon?.salon) ecrireJson(DERNIERE, null)
    return
  }
  if (salon?.salon && salon.partenaire?.ville !== 'Invitation') {
    ecrireJson(DERNIERE, { salon, messages: messagesAGarder(messages), fin: Date.now() })
  }
}

export function lireDerniere() {
  lireEnCours() // bascule une discussion abandonnée
  const d = lireJson(DERNIERE)
  if (!d?.salon?.salon) return null
  if (Date.now() - d.fin > DEMANDE_MS) {
    ecrireJson(DERNIERE, null)
    return null
  }
  return d
}

export const oublierDerniere = () => ecrireJson(DERNIERE, null)
