import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { ZONES, INTERETS } from '../lib/zones.js'
import Panneau from '../Panneau.jsx'
import Reglages from './Reglages.jsx'
import { preparerSon } from '../lib/appareil.js'

export function EnTete({ theme, setTheme, zone }) {
  const [nb, setNb] = useState(null)
  const [reglages, setReglages] = useState(false)
  useEffect(() => {
    let actif = true
    const lireNb = () =>
      api.enLigne(zone).then((r) => actif && setNb(r)).catch(() => {})
    lireNb()
    const t = setInterval(lireNb, 30000)
    return () => {
      actif = false
      clearInterval(t)
    }
  }, [zone])
  return (
    <div className="haut">
      <div>
        <div className="logo">Ndakaru<b>.</b></div>
        {nb && nb.total >= 10 && (
          <div className="enligne">
            <i />
            {Number(nb.total).toLocaleString('fr-FR')} en ligne{zone && zone !== 'Monde' && nb.ville ? ` · ${nb.ville} ${zone === 'Dakar' ? 'à Dakar' : 'en Afrique'}` : ''}
          </div>
        )}
      </div>
      <button className="rond" aria-label="Réglages" onClick={() => setReglages(true)}>⚙</button>
      {reglages && <Reglages theme={theme} setTheme={setTheme} onFermer={() => setReglages(false)} />}
    </div>
  )
}

export default function Accueil({ prefs, setPrefs, theme, setTheme, onCommencer, exclu }) {
  const [interets, setInterets] = useState(false)
  const maj = (champ, valeur) => setPrefs({ ...prefs, [champ]: valeur })
  const pret = Boolean(prefs.genre)

  return (
    <div className="ecran large">
      <EnTete theme={theme} setTheme={setTheme} zone={prefs.zone} />
      <div className="corps accueil">
        <div className="accueil-intro">
          <h1 className="titre">Parle à quelqu'un<br />au hasard.</h1>
          <div className="mt">Sans compte. Les messages disparaissent à la fin.</div>
          <ul className="atouts">
            <li><b>🤝 Garder contact</b><span>Fais une demande : si l’autre accepte, il t’envoie son contact.</span></li>
            <li><b>🎲 11 jeux à deux</b><span>Morpion, Puissance 4, Quiz Sénégal, Tu préfères…, Devine le nombre et plus.</span></li>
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

        <div className="lab">AVEC QUELQU'UN DE</div>
        <div className="seg">
          {ZONES.map((z) => (
            <button key={z.nom} className={prefs.zone === z.nom ? 'on' : ''} onClick={() => maj('zone', z.nom)}>{z.nom}</button>
          ))}
        </div>
        <div className="mt petit" style={{ marginTop: 6 }}>{ZONES.find((z) => z.nom === prefs.zone)?.detail}</div>

        <button className="lien interets" onClick={() => setInterets(true)}>
          ✦ Centres d'intérêt{' '}
          <span style={{ color: 'var(--tx)' }}>
            {prefs.interets.length ? prefs.interets.join(', ') : '(facultatif)'}
          </span>{' '}
          ›
        </button>
          <div className="cta-large">
            <button className="cta" disabled={!pret} onClick={() => { preparerSon(); onCommencer() }}>
              {pret ? 'Commencer' : 'Choisis « Je suis » pour commencer'}
            </button>
            <div className="mt petit centre" style={{ marginTop: 10 }}>En continuant, je confirme avoir 18 ans ou plus et j'accepte les règles.</div>
          </div>
        </div>
      </div>

      <div className="pied pied-mobile">
        <button
          className="cta"
          disabled={!pret}
          onClick={() => {
            preparerSon()
            onCommencer()
          }}
        >
          {pret ? 'Commencer' : 'Choisis « Je suis » pour commencer'}
        </button>
        <div className="mt petit centre" style={{ marginTop: 10 }}>En continuant, je confirme avoir 18 ans ou plus et j'accepte les règles.</div>
      </div>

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
