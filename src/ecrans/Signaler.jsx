import { useState } from 'react'
import Panneau from '../Panneau.jsx'

export const MOTIFS = [
  ['harcelement', 'Harcèlement ou insultes'],
  ['sexuel', 'Contenu sexuel'],
  ['arnaque', 'Arnaque ou demande d\'argent'],
  ['mineur', 'Semble avoir moins de 18 ans'],
  ['autre', 'Autre'],
]

export default function PanneauSignaler({ onFermer, onSignaler }) {
  const [envoi, setEnvoi] = useState(false)
  return (
    <Panneau onFermer={onFermer}>
      <h3>Signaler</h3>
      <div className="mt petit" style={{ margin: '6px 0 10px' }}>La discussion se termine et sera vérifiée.</div>
      {MOTIFS.map(([id, libelle]) => (
        <button
          key={id}
          className="option"
          disabled={envoi}
          onClick={async () => {
            setEnvoi(true)
            await onSignaler(id)
          }}
        >
          {libelle}
        </button>
      ))}
      <button className="sec" style={{ width: '100%', marginTop: 6 }} onClick={onFermer}>Annuler</button>
    </Panneau>
  )
}
