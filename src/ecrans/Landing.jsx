import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { ZONES } from '../lib/zones.js'
import Panneau from '../Panneau.jsx'
import { Regles, Confidentialite } from './Reglages.jsx'
import BoutonInstaller from '../Installer.jsx'
import { SEUIL_EN_LIGNE } from './Accueil.jsx'

const ETAPES = [
  ['Dis qui tu es', 'Homme ou femme, et à qui tu veux parler : Dakar, Afrique ou Monde. Rien d’autre.'],
  ['On te trouve quelqu’un', 'En quelques secondes, tu es connecté à quelqu’un.'],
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
        {nb >= SEUIL_EN_LIGNE && (
          <div className="enligne"><i />{nb.toLocaleString('fr-FR')} personnes en ligne</div>
        )}
        <h1>Parle à quelqu’un<br />au hasard.</h1>
        <p>Ndakaru te met en relation avec un inconnu, à Dakar, en Afrique ou n’importe où dans le monde. Sans compte, sans nom.</p>
        <button className="cta" onClick={onCommencer}>Commencer à discuter</button>
        <div className="mt petit centre" style={{ marginTop: 10 }}>Gratuit · Réservé aux 18 ans et plus</div>
        <BoutonInstaller style={{ width: '100%', marginTop: 14 }} />

        <div className="l-apercu" aria-hidden="true">
          <div className="sys">Tu discutes avec une femme · Dakar</div>
          <div className="bulle lui">Salut ! Tu es de quel quartier ?</div>
          <div className="bulle moi">Parcelles, et toi ?</div>
          <div className="bulle lui">Mermoz. Tu as vu le match hier ?</div>
        </div>
      </section>

      <section className="l-bloc">
        <h2>Comment ça marche</h2>
        <div className="l-etapes">
          {ETAPES.map(([t, d], i) => (
            <div className="l-etape" key={t}>
              <span>{i + 1}</span>
              <div><b>{t}</b><p>{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="l-bloc">
        <h2>Dans chaque discussion</h2>
        <div className="l-grille">
          <div className="bloc"><b>🤝 Garder contact</b><p>Fais une demande : si l’autre accepte, il t’envoie son WhatsApp, Snap ou Insta.</p></div>
          <div className="bloc"><b>🎲 11 jeux à deux</b><p>Morpion, Puissance 4, Quiz Sénégal, Tu préfères…, Devine le nombre et plus.</p></div>
          <div className="bloc"><b>⏭ Suivant</b><p>Pas de feeling ? Une touche et tu tombes sur quelqu’un d’autre.</p></div>
        </div>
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
        <h2>Trois espaces</h2>
        <div className="l-grille">
          {ZONES.map((z) => (
            <div className="bloc" key={z.nom}><b>{z.nom}</b><p>{z.detail}</p></div>
          ))}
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
