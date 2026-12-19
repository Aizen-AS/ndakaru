import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { INTERETS, DIASPORA_ACTIVE } from '../lib/zones.js'
import Panneau from '../Panneau.jsx'
import Reglages from './Reglages.jsx'
import { preparerSon } from '../lib/appareil.js'
import { estVerifie } from '../lib/humain.js'
import PanneauVerification from '../Verification.jsx'
import { BoutonsReprise } from './Reprise.jsx'

// Le nombre réel de personnes en ligne ne s'affiche qu'à partir de ce seuil.
export const SEUIL_EN_LIGNE = 20

export function EnTete({ theme, setTheme, zone, reprises, onRejoindre }) {
  const [nb, setNb] = useState(null)
  const [reglages, setReglages] = useState(false)
  useEffect(() => {
    let actif = true
    const lireNb = () => {
      if (document.hidden) return
      api.enLigne(zone).then((r) => actif && setNb(r)).catch(() => {})
    }
    lireNb()
    const t = setInterval(lireNb, 60000)
    return () => {
      actif = false
      clearInterval(t)
    }
  }, [zone])
  return (
    <div className="haut">
      <div>
        <div className="logo">Ndakaru<b>.</b></div>
        {nb && nb.total >= SEUIL_EN_LIGNE && (
          <div className="enligne">
            <i />
            {Number(nb.total).toLocaleString('fr-FR')} en ligne
          </div>
        )}
      </div>
      <div className="haut-boutons">
        {reprises && <BoutonsReprise reprises={reprises} onRejoindre={onRejoindre} />}
        <button className="rond" aria-label="Réglages" onClick={() => setReglages(true)}>⚙</button>
      </div>
      {reglages && <Reglages theme={theme} setTheme={setTheme} onFermer={() => setReglages(false)} />}
    </div>
  )
}

export default function Accueil({ prefs, setPrefs, theme, setTheme, onCommencer, exclu, verifier, reprises, onRejoindre }) {
  const [interets, setInterets] = useState(false)
  const [verif, setVerif] = useState(Boolean(verifier))
  const maj = (champ, valeur) => setPrefs({ ...prefs, [champ]: valeur })
  const pret = Boolean(prefs.genre) && Boolean(prefs.majeur)
  const commencer = () => {
    if (!pret) return
    preparerSon()
    if (estVerifie()) onCommencer()
    else setVerif(true)
  }
  const texteBouton = !prefs.genre ? 'Choisis « Je suis » pour commencer' : !prefs.majeur ? 'Coche « J’ai 18 ans ou plus »' : 'Commencer'

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} reprises={reprises} onRejoindre={onRejoindre} />
      <div className="corps accueil">
        <div className="accueil-intro">
          <h1 className="titre">Parle à quelqu'un<br />au hasard.</h1>
          <div className="mt">Sans compte. Les messages disparaissent à la fin.</div>
          <ul className="atouts">
            <li><b>🤝 Garder contact</b><span>Fais une demande : si l’autre accepte, il t’envoie son contact.</span></li>
            <li><b>🎲 21 jeux à deux</b><span>Unoo (cartes), Puissance 4, Morpion, Quiz, Mémoire, Réflexes et plus.</span></li>
            <li><b>⚑ Signalement</b><span>Les insultes sont masquées, les abus exclus.</span></li>
          </ul>
        </div>
        <div className="accueil-carte">

        {exclu && (
          <div className="message-info" style={{ marginTop: 14, color: 'var(--err)' }}>
            Cet appareil est temporairement exclu après plusieurs signalements, jusqu'au{' '}
            {new Date(exclu).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.
          </div>
        )}

        <div className="lab">JE SUIS</div>
        <div className="seg">
          <button className={prefs.genre === 'homme' ? 'on' : ''} onClick={() => maj('genre', 'homme')}>Homme</button>
          <button className={prefs.genre === 'femme' ? 'on' : ''} onClick={() => maj('genre', 'femme')}>Femme</button>
        </div>

        <div className="lab">JE VEUX PARLER À</div>
        <div className="seg">
          <button className={prefs.cherche === 'homme' ? 'on' : ''} onClick={() => maj('cherche', 'homme')}>Homme</button>
          <button className={prefs.cherche === 'femme' ? 'on' : ''} onClick={() => maj('cherche', 'femme')}>Femme</button>
          <button className={prefs.cherche === 'tous' ? 'on' : ''} onClick={() => maj('cherche', 'tous')}>Peu importe</button>
        </div>

        {DIASPORA_ACTIVE && (
          <>
        <div className="lab">JE VIS</div>
        <div className="seg">
          <button className={prefs.zone !== 'Diaspora' ? 'on' : ''} onClick={() => maj('zone', 'Sénégal')}>🇸🇳 Au Sénégal</button>
          <button className={prefs.zone === 'Diaspora' ? 'on' : ''} onClick={() => maj('zone', 'Diaspora')}>🌍 Diaspora</button>
        </div>

        <div className="lab">PARLER À QUELQU’UN</div>
        <div className="seg">
          <button className={prefs.cible === 'pays' ? 'on' : ''} onClick={() => maj('cible', 'pays')}>Au Sénégal</button>
          <button className={prefs.cible === 'diaspora' ? 'on' : ''} onClick={() => maj('cible', 'diaspora')}>Diaspora</button>
          <button className={!prefs.cible || prefs.cible === 'tous' ? 'on' : ''} onClick={() => maj('cible', 'tous')}>Peu importe</button>
        </div>
          </>
        )}

        <button className="lien interets" onClick={() => setInterets(true)}>
          ✦ Centres d'intérêt{' '}
          <span style={{ color: 'var(--tx)' }}>
            {prefs.interets.length ? prefs.interets.join(', ') : '(facultatif)'}
          </span>{' '}
          ›
        </button>
          <label className={`majeur ${prefs.majeur ? 'on' : ''}`}>
            <input type="checkbox" checked={Boolean(prefs.majeur)} onChange={(e) => maj('majeur', e.target.checked)} />
            <span className="coche" aria-hidden="true">{prefs.majeur ? '✓' : ''}</span>
            <span><b>J’ai 18 ans ou plus</b> et j’accepte les règles de Ndakaru.</span>
          </label>
          <div className="cta-large">
            <button className="cta" disabled={!pret} onClick={commencer}>{texteBouton}</button>
          </div>
        </div>
      </div>

      <div className="pied pied-mobile">
        <button className="cta" disabled={!pret} onClick={commencer}>{texteBouton}</button>
      </div>

      {verif && (
        <PanneauVerification
          theme={theme}
          onOk={() => {
            setVerif(false)
            onCommencer()
          }}
          onFermer={() => setVerif(false)}
        />
      )}
      {interets && (
        <PanneauInterets
          choix={prefs.interets}
          onValider={(liste) => {
            maj('interets', liste)
            setInterets(false)
          }}
          onFermer={() => setInterets(false)}
        />
      )}
    </div>
  )
}

export function PanneauInterets({ choix, onValider, onFermer }) {
  const [sel, setSel] = useState(choix)
  const basculer = (i) => setSel(sel.includes(i) ? sel.filter((x) => x !== i) : sel.length < 5 ? [...sel, i] : sel)
  return (
    <Panneau onFermer={onFermer}>
      <div className="ligne" style={{ justifyContent: 'space-between' }}>
        <h3>Centres d'intérêt</h3>
        <span className="mt">{sel.length} / 5</span>
      </div>
      <div className="mt petit" style={{ margin: '6px 0 12px' }}>On te met d'abord avec quelqu'un qui en partage un.</div>
      <div>
        {INTERETS.map((i) => (
          <button key={i} className={`chip ${sel.includes(i) ? 'on' : ''}`} onClick={() => basculer(i)}>{i}</button>
        ))}
      </div>
      <div className="ligne" style={{ marginTop: 16 }}>
        {sel.length > 0 && <button className="sec" onClick={() => setSel([])}>Effacer</button>}
        <button className="cta" onClick={() => onValider(sel)}>Valider</button>
      </div>
    </Panneau>
  )
}
