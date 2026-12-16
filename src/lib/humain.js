import { lire, ecrire } from './api.js'

// L'appareil reste « vérifié » 11 h côté téléphone (12 h côté serveur).
const DUREE = 11 * 3600 * 1000

export const estVerifie = () => Date.now() - (lire('ndk-humain', 0) || 0) < DUREE
export const marquerVerifie = () => ecrire('ndk-humain', Date.now())
export const oublierVerification = () => ecrire('ndk-humain', 0)
