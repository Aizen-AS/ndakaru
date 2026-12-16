import { useState } from 'react'
import Panneau from './Panneau.jsx'
import { api } from './lib/api.js'

export const lienInvitation = (code) => `${window.location.origin}/?i=${code}`

const texteInvitation = (url) => `Viens discuter et jouer avec moi sur Ndakaru 🎲 (morpion, puissance 4, quiz…). Ouvre ce lien : ${url}`

// Bouton « Inviter un ami » pendant la recherche
export default function BoutonInviter({ className = 'sec', style }) {
  const [lien, setLien] = useState(null)
  const [etat, setEtat] = useState('')
  const [copie, setCopie] = useState(false)

  const ouvrir = async () => {
    setEtat('chargement')
    try {
      const r = await api.creerInvitation()
      if (r?.statut !== 'ok') throw new Error(r?.statut)
      const url = lienInvitation(r.code)
      setLien(url)
      setEtat('')
      // Partage natif du téléphone si disponible
      if (navigator.share) {
        navigator.share({ title: 'Ndakaru', text: texteInvitation(url).replace(` Ouvre ce lien : ${url}`, ''), url }).catch(() => {})
      }
    } catch (e) {
      setEtat(e?.message === 'limite' ? 'Trop d’invitations en peu de temps. Réessaie plus tard.' : 'Impossible de créer l’invitation. Réessaie.')
    }
  }

  return (
    <>
      <button className={className} style={style} onClick={ouvrir} disabled={etat === 'chargement'}>
        👥 Inviter un ami en attendant
      </button>
      {etat && etat !== 'chargement' && <div className="mt petit centre" style={{ marginTop: 8, color: 'var(--err)' }}>{etat}</div>}
      {lien && (
        <Panneau onFermer={() => setLien(null)}>
          <h3>Invite un ami</h3>
          <div className="mt petit" style={{ margin: '6px 0 14px' }}>
            Envoie-lui ce lien et <b>reste sur cette page</b> : dès qu’il l’ouvre, vous êtes connectés pour discuter et jouer. Le lien marche 30 minutes, une seule fois.
          </div>
          <div className="lien-invit">{lien}</div>
          <div className="ligne" style={{ marginTop: 12 }}>
            <button className="sec petit-bt" style={{ flex: 1 }} onClick={() => {
              navigator.clipboard?.writeText(lien).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1500) }).catch(() => {})
            }}>{copie ? 'Copié ✓' : 'Copier le lien'}</button>
            <a className="cta petit-bt" style={{ flex: 1 }} href={`https://wa.me/?text=${encodeURIComponent(texteInvitation(lien))}`} target="_blank" rel="noopener noreferrer">Envoyer sur WhatsApp</a>
          </div>
        </Panneau>
      )}
    </>
  )
}
