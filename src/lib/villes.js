// Villes proposées, avec leur région et leurs coordonnées approximatives
export const VILLES = [
  { nom: 'Dakar', region: 'Dakar', lat: 14.693, lon: -17.447 },
  { nom: 'Pikine', region: 'Dakar', lat: 14.755, lon: -17.39 },
  { nom: 'Guédiawaye', region: 'Dakar', lat: 14.776, lon: -17.395 },
  { nom: 'Rufisque', region: 'Dakar', lat: 14.716, lon: -17.273 },
  { nom: 'Keur Massar', region: 'Dakar', lat: 14.78, lon: -17.31 },
  { nom: 'Thiès', region: 'Thiès', lat: 14.791, lon: -16.926 },
  { nom: 'Mbour', region: 'Thiès', lat: 14.42, lon: -16.964 },
  { nom: 'Tivaouane', region: 'Thiès', lat: 15.088, lon: -16.78 },
  { nom: 'Touba', region: 'Diourbel', lat: 14.85, lon: -15.883 },
  { nom: 'Mbacké', region: 'Diourbel', lat: 14.79, lon: -15.908 },
  { nom: 'Diourbel', region: 'Diourbel', lat: 14.655, lon: -16.231 },
  { nom: 'Kaolack', region: 'Kaolack', lat: 14.152, lon: -16.072 },
  { nom: 'Fatick', region: 'Fatick', lat: 14.339, lon: -16.411 },
  { nom: 'Kaffrine', region: 'Kaffrine', lat: 14.106, lon: -15.551 },
  { nom: 'Saint-Louis', region: 'Saint-Louis', lat: 16.026, lon: -16.489 },
  { nom: 'Richard-Toll', region: 'Saint-Louis', lat: 16.462, lon: -15.701 },
  { nom: 'Louga', region: 'Louga', lat: 15.619, lon: -16.224 },
  { nom: 'Matam', region: 'Matam', lat: 15.656, lon: -13.256 },
  { nom: 'Tambacounda', region: 'Tambacounda', lat: 13.77, lon: -13.668 },
  { nom: 'Kédougou', region: 'Kédougou', lat: 12.557, lon: -12.175 },
  { nom: 'Kolda', region: 'Kolda', lat: 12.894, lon: -14.941 },
  { nom: 'Sédhiou', region: 'Sédhiou', lat: 12.708, lon: -15.557 },
  { nom: 'Ziguinchor', region: 'Ziguinchor', lat: 12.564, lon: -16.264 },
]

export const INTERETS = ['Mbalax', 'Rap galsen', 'Afrobeats', 'Foot', 'Lutte', 'Basket', 'Séries', 'Animes', 'Études', 'Business', 'Mode', 'Cuisine']

export function distanceKm(villeA, villeB) {
  const a = VILLES.find((v) => v.nom === villeA)
  const b = VILLES.find((v) => v.nom === villeB)
  if (!a || !b) return null
  const r = (d) => (d * Math.PI) / 180
  const dLat = r(b.lat - a.lat)
  const dLon = r(b.lon - a.lon)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)))
}

export function libelleDistance(maVille, saVille) {
  if (!saVille) return ''
  if (maVille === saVille) return 'Dans ta ville'
  const d = distanceKm(maVille, saVille)
  if (d === null) return ''
  if (d < 15) return 'Tout près de toi'
  return `À environ ${d < 100 ? Math.round(d / 5) * 5 : Math.round(d / 10) * 10} km de toi`
}
