// Outils communs aux jeux : tirages identiques des deux côtés, sans répétition.

// Générateur pseudo-aléatoire déterministe (mêmes tirages des deux côtés)
export function rng(graine) {
  let a = graine >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function melanger(liste, graine) {
  const r = rng(graine)
  const l = [...liste]
  for (let i = l.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1))
    ;[l[i], l[j]] = [l[j], l[i]]
  }
  return l
}

// Question n° i d'une partie : ordre mélangé, chaque question une seule fois.
// Renvoie undefined quand toutes les questions ont été posées (fin du jeu, pas de boucle).
const cache = new WeakMap()
export function pris(liste, graine, i) {
  let parGraine = cache.get(liste)
  if (!parGraine) cache.set(liste, (parGraine = new Map()))
  let ordre = parGraine.get(graine)
  if (!ordre) parGraine.set(graine, (ordre = melanger(liste.map((_, k) => k), graine * 7919 + 17)))
  return i < ordre.length ? liste[ordre[i]] : undefined
}
