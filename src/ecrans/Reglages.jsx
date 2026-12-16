import { useState } from 'react'
import Panneau from '../Panneau.jsx'
import BoutonInstaller from '../Installer.jsx'

export function Regles() {
  return (
    <div className="texte-regles">
      <p><b>Ndakaru est réservé aux personnes de 18 ans et plus.</b></p>
      <p>1. Respecte l'autre : pas d'insultes (elles sont masquées automatiquement), pas de harcèlement.</p>
      <p>2. Tu peux échanger ton numéro ou ton pseudo si tu le souhaites. Ne partage jamais un code Wave ou Orange Money, ni un code reçu par SMS.</p>
      <p>3. Pas de contenu sexuel, pas de demande d'argent.</p>
      <p>4. Signale tout abus avec le drapeau ⚑. Les appareils signalés plusieurs fois sont exclus.</p>
    </div>
  )
}

export function Confidentialite() {
  return (
    <div className="texte-regles">
      <p>Pas de compte, pas de nom. Tes messages passent directement d'un téléphone à l'autre et ne sont pas enregistrés.</p>
      <p>Ce que Ndakaru conserve : un identifiant anonyme de ton appareil et une empreinte de ton adresse de connexion (pour faire respecter les exclusions), la zone choisie (Dakar, Afrique ou Monde) pendant ta présence en ligne, et, uniquement en cas de signalement, la discussion signalée pendant 30 jours.</p>
      <p>Ces données ne sont ni vendues ni partagées, sauf sur réquisition de la justice sénégalaise.</p>
    </div>
  )
}

export default function Reglages({ theme, setTheme, onFermer }) {
  const [vue, setVue] = useState('menu')
  return (
    <Panneau onFermer={onFermer}>
      {vue === 'menu' && (
        <>
          <h3>Réglages</h3>
          <div className="lab">THÈME</div>
          <div className="seg">
            <button className={theme === 'sombre' ? 'on' : ''} onClick={() => setTheme('sombre')}>Sombre</button>
            <button className={theme === 'clair' ? 'on' : ''} onClick={() => setTheme('clair')}>Clair</button>
          </div>
          <div style={{ marginTop: 14 }}>
            <button className="option" onClick={() => setVue('regles')}>Règles</button>
            <button className="option" onClick={() => setVue('confid')}>Confidentialité</button>
            <BoutonInstaller className="option" />
          </div>
          <button className="sec" style={{ width: '100%', marginTop: 8 }} onClick={onFermer}>Fermer</button>
        </>
      )}
      {vue !== 'menu' && (
        <>
          <h3>{vue === 'regles' ? 'Règles' : 'Confidentialité'}</h3>
          {vue === 'regles' ? <Regles /> : <Confidentialite />}
          <button className="sec" style={{ width: '100%', marginTop: 12 }} onClick={() => setVue('menu')}>Retour</button>
        </>
      )}
    </Panneau>
  )
}
