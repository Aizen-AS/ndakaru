import { useState } from 'react'
import { api } from '../lib/api.js'
import { EnTete } from './Accueil.jsx'
import PanneauSignaler from './Signaler.jsx'
import { FicheContact } from './Contact.jsx'

const TITRES = {
  parti: ['Discussion terminée', 'L\'autre personne est partie.'],
  perdu: ['Discussion terminée', 'L\'autre personne a perdu la connexion.'],
  suivant: ['Discussion terminée', ''],
  quitte: ['Discussion terminée', ''],
  signale: ['Merci, jërëjëf', 'Ton signalement a été envoyé. La discussion a été arrêtée.'],
  mineur_moi: ['Réservé aux 18 ans et plus', 'Ndakaru n\'est pas fait pour les moins de 18 ans.'],
  mineur_autre: ['Discussion arrêtée', 'L\'autre personne semble avoir moins de 18 ans. Tu peux la signaler.'],
}

export default function Fin({ prefs, theme, setTheme, fin, onRelancer, onAccueil, reprises, onRejoindre }) {
  const [avis, setAvis] = useState(0)
  const [signaler, setSignaler] = useState(false)
  const [signale, setSignale] = useState(Boolean(fin.signale))
  const [titre, sous] = TITRES[signale ? 'signale' : fin.raison] || TITRES.parti
  const cible = prefs.cherche === 'homme' ? 'Un homme' : prefs.cherche === 'femme' ? 'Une femme' : 'Quelqu\'un'

  const voter = (v) => {
    setAvis(v)
    api.avis(fin.salon.salon, v).catch(() => {})
  }

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} reprises={reprises} onRejoindre={onRejoindre} />
      <div className="corps centre etroit" style={{ paddingTop: 40 }}>
        <h2 style={{ fontSize: 22, margin: '0 0 6px' }}>{titre}</h2>
        {sous && <div className="mt">{sous}</div>}

        {fin.contact && (
          <div style={{ marginTop: 24, textAlign: 'left' }}>
            <FicheContact contact={fin.contact} />
            <div className="mt petit centre">Note-le maintenant : il ne sera plus affiché après.</div>
          </div>
        )}

        {fin.raison !== 'mineur_moi' && !signale && (
          <div className="bloc" style={{ marginTop: 30 }}>
            <div style={{ marginBottom: 14 }}>C'était comment ?</div>
            <div className="pouces">
              <button className={avis === 1 ? 'on' : ''} aria-label="Bien" onClick={() => voter(1)}>👍</button>
              <button className={avis === -1 ? 'on' : ''} aria-label="Pas bien" onClick={() => voter(-1)}>👎</button>
            </div>
            {avis !== 0 && <div className="mt petit" style={{ marginTop: 12 }}>Merci pour ton avis.</div>}
          </div>
        )}

        {!signale && fin.raison !== 'mineur_moi' && (
          <button className="lien" style={{ marginTop: 18 }} onClick={() => setSignaler(true)}>Signaler cette discussion</button>
        )}
      </div>

      <div className="pied etroit">
        {fin.raison === 'mineur_moi' ? (
          <button className="cta" onClick={onAccueil}>Retour à l'accueil</button>
        ) : (
          <>
            <button className="cta" onClick={onRelancer}>Discuter avec quelqu'un d'autre</button>
            <button className="lien" style={{ display: 'block', margin: '8px auto 0', textDecoration: 'none' }} onClick={onAccueil}>
              {cible} · <u>Modifier</u>
            </button>
          </>
        )}
      </div>

      {signaler && (
        <PanneauSignaler
          onFermer={() => setSignaler(false)}
          onSignaler={async (motif) => {
            await api.signaler(fin.salon.salon, motif, fin.transcription || []).catch(() => {})
            setSignaler(false)
            setSignale(true)
          }}
        />
      )}
    </div>
  )
}
