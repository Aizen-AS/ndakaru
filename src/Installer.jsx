import { useEffect, useState } from 'react'
import Panneau from './Panneau.jsx'
import { modeInstallation, surChangementInstallation, installer } from './lib/appareil.js'

// Bouton « Installer l'appli » : direct sur Android, marche à suivre sur iPhone,
// invisible si déjà installée ou si le navigateur ne le permet pas.
export default function BoutonInstaller({ className = 'sec', style }) {
  const [mode, setMode] = useState(() => (typeof window === 'undefined' ? null : modeInstallation()))
  const [aide, setAide] = useState(false)
  useEffect(() => surChangementInstallation(() => setMode(modeInstallation())), [])
  if (!mode) return null
  return (
    <>
      <button className={className} style={style} onClick={() => (mode === 'android' ? installer() : setAide(true))}>
        ⤓ Installer l’appli
      </button>
      {aide && (
        <Panneau onFermer={() => setAide(false)}>
          <h3>Installer sur iPhone</h3>
          <div className="texte-regles">
            <p>1. Ouvre Ndakaru dans <b>Safari</b>.</p>
            <p>2. Touche le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</p>
            <p>3. Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</p>
          </div>
          <button className="sec" style={{ width: '100%', marginTop: 12 }} onClick={() => setAide(false)}>Compris</button>
        </Panneau>
      )}
    </>
  )
}
