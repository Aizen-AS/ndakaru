// Ndakaru est limité au Sénégal : une seule file, pas de choix de lieu.
export const ZONE_UNIQUE = 'Sénégal'
export const DIASPORA = 'Diaspora'
// Filtre diaspora masqué pour l'instant (à réactiver avec l'offre Supabase Pro) : passer à true.
export const DIASPORA_ACTIVE = false
// Où on vit : 'Sénégal' ou 'Diaspora'. Qui on veut : 'tous', 'pays' (au Sénégal), 'diaspora'.
export const zoneValide = (z) => (DIASPORA_ACTIVE && z === DIASPORA ? DIASPORA : ZONE_UNIQUE)
export const cibleValide = (c) => (DIASPORA_ACTIVE && ['pays', 'diaspora'].includes(c) ? c : 'tous')

export const INTERETS = ['Mbalax', 'Rap galsen', 'Afrobeats', 'Foot', 'Lutte', 'Basket', 'Séries', 'Animes', 'Études', 'Business', 'Mode', 'Cuisine']
