import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { VILLES, INTERETS } from '../lib/villes.js'
import Panneau from '../Panneau.jsx'
import Reglages from './Reglages.jsx'

export function EnTete({ theme, setTheme, ville }) {
  const [nb, setNb] = useState(null)
  const [reglages, setReglages] = useState(false)
  useEffect(() => {
    let actif = true
    const lireNb = () =>
      api.enLigne(ville).then((r) => actif && setNb(r)).catch(() => {})
    lireNb()
    const t = setInterval(lireNb, 30000)
    return () => {
      actif = false
      clearInterval(t)
    }
  }, [ville])
  return (
    <div className="haut">
      <div>
        <div className="logo">Ndakaru<b>.</b></div>
        {nb && (
          <div className="enligne">
            <i />
            {Number(nb.total).toLocaleString('fr-FR')} en ligne{ville && nb.ville ? ` · ${nb.ville} à ${ville}` : ''}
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
    <div className="ecran">
      <EnTete theme={theme} setTheme={setTheme} ville={prefs.ville} />
      <div className="corps">
        <h1 className="titre">Parle à quelqu'un<br />de ta ville.</h1>
        <div className="mt">Sans compte. Les messages disparaissent à la fin.</div>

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

        <div className="lab">OÙ</div>
        <div className="seg">
          <label className={prefs.portee === 'ville' ? 'on' : ''} onClick={() => maj('portee', 'ville')}>
            {prefs.ville} ▾
            <select
              value={prefs.ville}
              aria-label="Ma ville"
              onChange={(e) => setPrefs({ ...prefs, ville: e.target.value, portee: 'ville' })}
            >
              {VILLES.map((v) => (
                <option key={v.nom} value={v.nom}>{v.nom}</option>
              ))}
            </select>
          </label>
          <button className={prefs.portee === 'senegal' ? 'on' : ''} onClick={() => maj('portee', 'senegal')}>Tout le Sénégal</button>
        </div>

        <button className="lien" style={{ marginTop: 10, paddingLeft: 0, textDecoration: 'none' }} onClick={() => setInterets(true)}>
          ✦ Centres d'intérêt{' '}
          <span style={{ color: 'var(--tx)' }}>
            {prefs.interets.length ? prefs.interets.join(', ') : '(facultatif)'}
          </span>{' '}
          ›
        </button>
      </div>

      <div className="pied">
        <button className="cta" disabled={!pret} onClick={onCommencer}>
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
