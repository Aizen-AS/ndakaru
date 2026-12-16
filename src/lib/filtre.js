// Filtre appliqué à chaque message, à l'envoi ET à la réception :
// même un client modifié ne peut pas faire afficher un numéro chez l'autre.

const INSULTES = [
  'connard', 'connasse', 'salope', 'pute', 'putain', 'enculé', 'encule', 'batard', 'bâtard', 'fdp', 'ntm',
  'nique ta', 'niquer', 'pédé', 'pede', 'tapette', 'pétasse', 'petasse', 'grosse merde', 'fils de pute',
  'doomu araam', 'doom araam', 'kaccor', 'fuck', 'bitch', 'motherfucker', 'asshole',
]

const PLATEFORMES = /\b(snap(chat)?|insta(gram)?|ig|tik ?tok|whats ?app|wa|telegram|tg|facebook|fb|messenger|twitter|discord)\b\s*[:=-]?\s*@?[\w.]{3,}/gi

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

  // e-mails et pseudos d'abord (sinon « @nom.sn » serait pris pour un lien)
  t = t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail masqué]')
  t = t.replace(PLATEFORMES, '[pseudo masqué]')
  t = t.replace(/@[\w.]{3,}/g, '[pseudo masqué]')
  // liens
  t = t.replace(/\b(https?:\/\/|www\.)\S+/gi, '[lien masqué]')
  t = t.replace(/\b[\w-]+\.(com|sn|net|org|me|io|app|ly|gg|co|fr|link|xyz)\b(\/\S*)?/gi, '[lien masqué]')
  t = t.replace(/\b(t|wa)\.me\/\S*/gi, '[lien masqué]')
  // numéros : 7 chiffres ou plus, même séparés par espaces, points ou tirets
  t = t.replace(/(\+?\d[\d\s.\-•/]{5,}\d)/g, (m) => ((m.match(/\d/g) || []).length >= 7 ? m.replace(/\d/g, '•') : m))
  if (t !== avant) masque = true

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
