// Trois espaces de discussion. « Monde » réunit tout le monde.
// Côté base : ville = nom de la zone ; portee 'ville' = rester dans sa zone,
// portee 'senegal' = accepter tout le monde (valeur historique, ne pas renommer).
export const ZONES = [
  { nom: 'Dakar', detail: 'Les gens de Dakar' },
  { nom: 'Afrique', detail: 'Partout sur le continent' },
  { nom: 'Monde', detail: 'Tout le monde, diaspora comprise' },
]

export const INTERETS = ['Mbalax', 'Rap galsen', 'Afrobeats', 'Foot', 'Lutte', 'Basket', 'Séries', 'Animes', 'Études', 'Business', 'Mode', 'Cuisine']

export function zoneValide(z) {
  return ZONES.some((x) => x.nom === z) ? z : 'Dakar'
}
