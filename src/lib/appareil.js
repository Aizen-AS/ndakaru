// Alertes (vibration, son, titre de l'onglet) et installation sur l'écran d'accueil.

const TITRE = 'Ndakaru · Parle à quelqu’un au hasard'

// ---------- Installation ----------
let invite = null
const abonnes = new Set()

export function initInstallation() {
  if (typeof window === 'undefined') return
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    invite = e
    abonnes.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => {
    invite = null
    abonnes.forEach((f) => f())
  })
}

export function estInstallee() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

export function estIphone() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

// 'android' : bouton direct ; 'iphone' : marche à suivre ; null : rien à proposer
export function modeInstallation() {
  if (typeof window === 'undefined' || estInstallee()) return null
  if (invite) return 'android'
  if (estIphone()) return 'iphone'
  return null
}

export function surChangementInstallation(f) {
  abonnes.add(f)
  return () => abonnes.delete(f)
}

export async function installer() {
  if (!invite) return false
  invite.prompt()
  const { outcome } = await invite.userChoice
  invite = null
  abonnes.forEach((f) => f())
  return outcome === 'accepted'
}

// ---------- Alertes ----------
let contexteAudio = null

// À appeler sur un geste de l'utilisateur (ex. bouton « Commencer ») :
// les navigateurs bloquent le son tant que l'utilisateur n'a rien touché.
export function preparerSon() {
  try {
    contexteAudio = contexteAudio || new (window.AudioContext || window.webkitAudioContext)()
    if (contexteAudio.state === 'suspended') contexteAudio.resume()
  } catch (e) {
    /* pas de son */
  }
}

function bip(notes) {
  if (!contexteAudio) return
  try {
    const t0 = contexteAudio.currentTime
    notes.forEach(([freq, debut, duree]) => {
      const o = contexteAudio.createOscillator()
      const g = contexteAudio.createGain()
      o.type = 'sine'
      o.frequency.value = freq
      g.gain.setValueAtTime(0.0001, t0 + debut)
      g.gain.exponentialRampToValueAtTime(0.18, t0 + debut + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + debut + duree)
      o.connect(g).connect(contexteAudio.destination)
      o.start(t0 + debut)
      o.stop(t0 + debut + duree + 0.05)
    })
  } catch (e) {
    /* ignore */
  }
}

let clignote = null
function titreClignotant(texte) {
  clearInterval(clignote)
  let pair = false
  document.title = texte
  clignote = setInterval(() => {
    pair = !pair
    document.title = pair ? TITRE : texte
  }, 1000)
  const retour = () => {
    if (document.hidden) return
    clearInterval(clignote)
    document.title = TITRE
    document.removeEventListener('visibilitychange', retour)
  }
  document.addEventListener('visibilitychange', retour)
}

// Quelqu'un a été trouvé
export function alerteTrouve() {
  try { navigator.vibrate?.([120, 60, 120]) } catch (e) { /* ignore */ }
  bip([[660, 0, 0.14], [880, 0.16, 0.2]])
  if (document.hidden) titreClignotant('● Quelqu’un t’attend !')
}

// Nouveau message reçu pendant que l'onglet est caché
let nonLus = 0
export function alerteMessage() {
  if (!document.hidden) return
  nonLus += 1
  try { navigator.vibrate?.(60) } catch (e) { /* ignore */ }
  bip([[740, 0, 0.12]])
  titreClignotant(`(${nonLus}) Nouveau message`)
  const raz = () => {
    if (!document.hidden) {
      nonLus = 0
      document.removeEventListener('visibilitychange', raz)
    }
  }
  document.addEventListener('visibilitychange', raz)
}
