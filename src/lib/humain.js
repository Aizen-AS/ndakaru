import { lire, ecrire } from './api.js'

// Vérification anti-robot (Cloudflare Turnstile) désactivée le 19/12/2026 à la demande.
// Pour la réactiver : mettre VERIFICATION_ACTIVE à true ET remettre le contrôle « humains » côté serveur.
const VERIFICATION_ACTIVE = false

// L'appareil reste « vérifié » 11 h côté téléphone (12 h côté serveur).
const DUREE = 11 * 3600 * 1000

export const estVerifie = () => !VERIFICATION_ACTIVE || Date.now() - (lire('ndk-humain', 0) || 0) < DUREE
export const marquerVerifie = () => ecrire('ndk-humain', Date.now())
export const oublierVerification = () => ecrire('ndk-humain', 0)
