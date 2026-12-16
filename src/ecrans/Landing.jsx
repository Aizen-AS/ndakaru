import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { VILLES } from '../lib/villes.js'
import Panneau from '../Panneau.jsx'
import { Regles, Confidentialite } from './Reglages.jsx'

const ETAPES = [
  ['Dis qui tu es', 'Homme ou femme, ta ville, et à qui tu veux parler. Rien d’autre.'],
  ['On te trouve quelqu’un', 'D’abord dans ta ville. Si personne n’est libre, dans tout le Sénégal.'],
  ['Discute ou passe', 'Si le courant passe, continuez. Sinon, «\u00a0Suivant\u00a0».'],
]

const PROMESSES = [
  ['Anonyme', 'Pas de compte, pas de nom, pas de photo.'],
  ['Rien n’est gardé', 'Les messages disparaissent à la fin de la discussion.'],
  ['Respect', 'Les insultes sont masquées. Un signalement suffit pour agir.'],
]

export default function Landing({ onCommencer }) {
  const [nb, setNb] = useState(null)
  const [texte, setTexte] = useState(null)

  useEffect(() => {
    api.enLigne(null).then((r) => setNb(Number(r?.total) || 0)).catch(() => {})
  }, [])

  return (
    <div className="landing">
      <header className="l-haut">
        <div className="logo">Ndakaru<b>.</b></div>
        <button className="l-mini" onClick={onCommencer}>Commencer</button>
      </header>

      <section className="l-hero">
        {nb >= 10 && (
          <div className="enligne"><i />{nb.toLocaleString('fr-FR')} personnes en ligne</div>
        )}
        <h1>Parle à quelqu’un<br />de ta ville.</h1>
        <p>Ndakaru te met en relation avec une personne au hasard, à Dakar, Thiès, Ziguinchor ou ailleurs au Sénégal. Sans compte, sans nom.</p>
        <button className="cta" onClick={onCommencer}>Commencer à discuter</button>
        <div className="mt petit centre" style={{ marginTop: 10 }}>Gratuit · Réservé aux 18 ans et plus</div>

        <div className="l-apercu" aria-hidden="true">
          <div className="sys">Tu discutes avec une femme · Dakar</div>
          <div className="bulle lui">Salut ! Tu es de quel quartier ?</div>
          <div className="bulle moi">Parcelles, et toi ?</div>
          <div className="bulle lui">Mermoz. Tu as vu le match hier ?</div>
        </div>
      </section>

      <section className="l-bloc">
        <h2>Comment ça marche</h2>
        {ETAPES.map(([t, d], i) => (
          <div className="l-etape" key={t}>
            <span>{i + 1}</span>
            <div><b>{t}</b><p>{d}</p></div>
          </div>
        ))}
      </section>

      <section className="l-bloc">
        <h2>Ce qu’on te promet</h2>
        <div className="l-grille">
          {PROMESSES.map(([t, d]) => (
            <div className="bloc" key={t}><b>{t}</b><p>{d}</p></div>
          ))}
        </div>
      </section>

      <section className="l-bloc">
        <h2>Partout au Sénégal</h2>
        <div>
          {VILLES.slice(0, 14).map((v) => <span className="chip" key={v.nom}>{v.nom}</span>)}
          <span className="chip mt">et {VILLES.length - 14} autres</span>
        </div>
      </section>

      <section className="l-fin">
        <h2>Prêt ?</h2>
        <button className="cta" onClick={onCommencer}>Commencer à discuter</button>
      </section>

      <footer className="l-pied">
        <button className="lien" onClick={() => setTexte('regles')}>Règles</button>
        <button className="lien" onClick={() => setTexte('confid')}>Confidentialité</button>
        <div className="mt petit">Sois correct avec la personne en face.</div>
      </footer>

      {texte && (
        <Panneau onFermer={() => setTexte(null)}>
          <h3>{texte === 'regles' ? 'Règles' : 'Confidentialité'}</h3>
          {texte === 'regles' ? <Regles /> : <Confidentialite />}
          <button className="sec" style={{ width: '100%', marginTop: 12 }} onClick={() => setTexte(null)}>Fermer</button>
        </Panneau>
      )}
    </div>
  )
}
