import { useState } from 'react'
import Panneau from '../Panneau.jsx'
import { lire, ecrire } from '../lib/api.js'

export const TYPES_CONTACT = [
  { id: 'whatsapp', nom: 'WhatsApp', aide: 'Ton numéro, ex. 77 123 45 67' },
  { id: 'snap', nom: 'Snapchat', aide: 'Ton pseudo Snap' },
  { id: 'insta', nom: 'Instagram', aide: 'Ton pseudo Insta' },
  { id: 'tiktok', nom: 'TikTok', aide: 'Ton pseudo TikTok' },
]

// Lien direct vers le contact (ouvre l'appli correspondante)
export function lienContact(c) {
  const v = String(c?.valeur || '').trim()
  if (!v) return null
  const pseudo = encodeURIComponent(v.replace(/^@/, ''))
  if (c.type === 'whatsapp') {
    let n = v.replace(/\D/g, '')
    if (n.startsWith('00')) n = n.slice(2)
    if (n.length === 9 && n.startsWith('7')) n = `221${n}` // numéro sénégalais sans indicatif
    return n.length >= 8 ? `https://wa.me/${n}` : null
  }
  if (c.type === 'snap') return `https://snapchat.com/add/${pseudo}`
  if (c.type === 'insta') return `https://instagram.com/${pseudo}`
  if (c.type === 'tiktok') return `https://www.tiktok.com/@${pseudo}`
  return null
}

// Fiche du contact reçu (dans la discussion et sur l'écran de fin)
export function FicheContact({ contact }) {
  const [copie, setCopie] = useState(false)
  const type = TYPES_CONTACT.find((t) => t.id === contact.type)
  const lien = lienContact(contact)
  const copier = () => {
    navigator.clipboard?.writeText(contact.valeur).then(() => {
      setCopie(true)
      setTimeout(() => setCopie(false), 1500)
    }).catch(() => {})
  }
  return (
    <div className="carte-action contact">
      <div className="mt petit">Son {type?.nom || 'contact'}</div>
      <div className="contact-valeur">{contact.valeur}</div>
      <div className="ligne" style={{ marginTop: 10 }}>
        <button className="sec petit-bt" onClick={copier}>{copie ? 'Copié ✓' : 'Copier'}</button>
        {lien && (
          <a className="cta petit-bt" href={lien} target="_blank" rel="noopener noreferrer">Ouvrir {type?.nom}</a>
        )}
      </div>
    </div>
  )
}

// Panneau pour saisir son contact avant de le proposer / d'accepter
export function PanneauContact({ accepter, onValider, onFermer }) {
  const [c, setC] = useState(() => lire('ndk-contact', { type: 'whatsapp', valeur: '' }))
  const type = TYPES_CONTACT.find((t) => t.id === c.type) || TYPES_CONTACT[0]
  const pret = c.valeur.trim().length >= 3
  return (
    <Panneau onFermer={onFermer}>
      <h3>{accepter ? 'Accepter de garder contact' : 'Garder contact'}</h3>
      <div className="mt petit" style={{ margin: '6px 0 12px' }}>
        Ton contact n’est envoyé que si vous acceptez tous les deux. L’autre fait pareil de son côté.
      </div>
      <div className="seg" style={{ flexWrap: 'wrap' }}>
        {TYPES_CONTACT.map((t) => (
          <button key={t.id} className={c.type === t.id ? 'on' : ''} style={{ flexBasis: '45%' }} onClick={() => setC({ ...c, type: t.id })}>{t.nom}</button>
        ))}
      </div>
      <input
        className="champ"
        value={c.valeur}
        maxLength={60}
        inputMode={c.type === 'whatsapp' ? 'tel' : 'text'}
        placeholder={type.aide}
        onChange={(e) => setC({ ...c, valeur: e.target.value })}
      />
      <div className="mt petit" style={{ marginTop: 8 }}>Ne partage jamais un code reçu par SMS, ni un code Wave ou Orange Money.</div>
      <button
        className="cta"
        style={{ marginTop: 14 }}
        disabled={!pret}
        onClick={() => {
          const v = { type: c.type, valeur: c.valeur.trim() }
          ecrire('ndk-contact', v)
          onValider(v)
        }}
      >
        {accepter ? 'Accepter et partager' : 'Proposer'}
      </button>
    </Panneau>
  )
}
