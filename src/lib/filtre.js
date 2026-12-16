// Filtre appliqué à chaque message, à l'envoi ET à la réception.
// Numéros, pseudos et liens sont autorisés : seules les insultes sont masquées.

const INSULTES = [
  'connard', 'connasse', 'salope', 'pute', 'putain', 'enculé', 'encule', 'batard', 'bâtard', 'fdp', 'ntm',
  'nique ta', 'niquer', 'pédé', 'pede', 'tapette', 'pétasse', 'petasse', 'grosse merde', 'fils de pute',
  'doomu araam', 'doom araam', 'kaccor', 'fuck', 'bitch', 'motherfucker', 'asshole',
]

function sansAccents(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

// Indices d'âge mineur (texte normalisé, sans accents)
const MINEUR = [
  /\bj['’ ]?\s*ai\s*(1[0-7]|[89])\s*ans\b/,
  /\b(1[0-7])\s*ans\s*(et toi|moi|seulement)\b/,
  /\b(en|au|je suis en)\s*(6|5|4|3)\s*(e|eme|ieme)\b/,
  /\b(en|au|je suis en)\s*(sixieme|cinquieme|quatrieme|troisieme)\b/,
  /\b(je suis|je vais|j['’ ]?\s*etudie|on est)\s*au\s*college\b/,
  /\bcollegien(ne)?\b/,
]

export function analyser(texte) {
  let t = String(texte || '').slice(0, 1000)
  let masque = false
  const avant = t

  // insultes (insensible à la casse)
  for (const mot of INSULTES) {
    const echappe = mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|[^\\p{L}])(${echappe})(?=$|[^\\p{L}])`, 'giu')
    t = t.replace(re, (_tout, pre, m) => {
      masque = true
      return pre + '*'.repeat(m.length)
    })
  }

  const mineur = MINEUR.some((re) => re.test(sansAccents(avant)))
  return { texte: t, masque, mineur }
}
