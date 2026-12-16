import { useState } from 'react'
import { api } from '../lib/api.js'
import { estVerifie, oublierVerification } from '../lib/humain.js'
import { preparerSon } from '../lib/appareil.js'
import PanneauVerification from '../Verification.jsx'
import { EnTete } from './Accueil.jsx'

const MESSAGES = {
  expiree: 'Cette invitation a expiré ou a déjà été utilisée. Demande un nouveau lien à ton ami.',
  absent: 'Ton ami n’est plus en train d’attendre. Demande-lui de relancer une recherche et de t’envoyer un nouveau lien.',
  soi_meme: 'C’est ta propre invitation : envoie ce lien à un ami.',
  limite: 'Trop de tentatives. Réessaie dans un moment.',
}

// Écran d'arrivée quand on ouvre un lien d'invitation (?i=CODE)
export default function Invitation({ code, prefs, setPrefs, theme, setTheme, onTrouve, onIgnorer }) {
  const [verif, setVerif] = useState(false)
  const [etat, setEtat] = useState('')
  const maj = (champ, v) => setPrefs({ ...prefs, [champ]: v })
  const pret = Boolean(prefs.genre) && Boolean(prefs.majeur)

  const rejoindre = async () => {
    setEtat('chargement')
    try {
      const r = await api.rejoindreInvitation(code, prefs.genre)
      if (r?.statut === 'trouve') return onTrouve(r)
      if (r?.statut === 'robot') {
        oublierVerification()
        setEtat('')
        return setVerif(true)
      }
      if (r?.statut === 'exclu') return setEtat('Ton accès est suspendu pour le moment.')
      setEtat(MESSAGES[r?.statut] || 'Impossible de rejoindre. Réessaie.')
    } catch (e) {
      setEtat('Connexion impossible. Vérifie ton réseau puis réessaie.')
    }
  }

  const commencer = () => {
    if (!pret) return
    preparerSon()
    if (estVerifie()) rejoindre()
    else setVerif(true)
  }

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} />
      <div className="corps etroit">
        <h1 className="titre">Ton ami(e) t’invite<br />sur Ndakaru.</h1>
        <div className="mt">Discutez et jouez ensemble : morpion, puissance 4, quiz… Sans compte.</div>

        <div className="lab">JE SUIS</div>
        <div className="seg">
          {['homme', 'femme'].map((g) => (
            <button key={g} className={prefs.genre === g ? 'on' : ''} onClick={() => maj('genre', g)}>{g === 'homme' ? 'Homme' : 'Femme'}</button>
          ))}
        </div>

        <label className={`majeur ${prefs.majeur ? 'on' : ''}`}>
          <input type="checkbox" checked={Boolean(prefs.majeur)} onChange={(e) => maj('majeur', e.target.checked)} />
          <span className="coche" aria-hidden="true">{prefs.majeur ? '✓' : ''}</span>
          <span><b>J’ai 18 ans ou plus</b> et j’accepte les règles de Ndakaru.</span>
        </label>

        {etat && etat !== 'chargement' && <div className="message-info" style={{ marginTop: 18 }}>{etat}</div>}
      </div>
      <div className="pied etroit">
        <button className="cta" disabled={!pret || etat === 'chargement'} onClick={commencer}>
          {etat === 'chargement' ? 'Connexion…' : !prefs.genre ? 'Choisis « Je suis »' : !prefs.majeur ? 'Coche « J’ai 18 ans ou plus »' : 'Rejoindre mon ami'}
        </button>
        <button className="lien" style={{ width: '100%', marginTop: 6 }} onClick={onIgnorer}>Parler plutôt à un inconnu</button>
      </div>
      {verif && (
        <PanneauVerification
          theme={theme}
          onOk={() => {
            setVerif(false)
            rejoindre()
          }}
          onFermer={() => setVerif(false)}
        />
      )}
    </div>
  )
}
