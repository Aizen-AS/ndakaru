import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/api.js'
import { JEUX, CATEGORIES, NUMERO_JEU } from './Jeux.jsx'

// Dakar est à UTC+0 : les dates ISO correspondent à l'heure locale.
const jourIso = (d) => d.toISOString().slice(0, 10)
const decaler = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return jourIso(d)
}
const dureeTexte = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s` : `${Math.round(s)} s`)
const HEURES = Array.from({ length: 24 }, (_, i) => i)

const PERIODES = [
  ['auj', 'Aujourd’hui'],
  ['hier', 'Hier'],
  ['7j', '7 jours'],
  ['30j', '30 jours'],
  ['perso', 'Personnalisée'],
]

const MESURES = [
  ['discussion', 'Discussions'],
  ['visiteur', 'Visiteurs'],
  ['entree_homme', 'Hommes en discussion'],
  ['entree_femme', 'Femmes en discussion'],
  ['messages', 'Messages'],
  ['jeu', 'Parties de jeux'],
  ['contact_envoye', 'Contacts envoyés'],
]

const msgErreur = (e) => (e?.message === 'accès refusé' ? 'Ce compte n’est pas modérateur.' : e?.message || 'Erreur')

export default function TableauBord() {
  return (
    <>
      <Direct />
      <Periode />
    </>
  )
}

// ---------- En direct ----------
function Direct() {
  const [d, setD] = useState(null)
  const [erreur, setErreur] = useState('')
  const [maj, setMaj] = useState(0)

  useEffect(() => {
    let actif = true
    const charger = () =>
      supabase.rpc('mod_direct').then(({ data, error }) => {
        if (!actif) return
        if (error) setErreur(msgErreur(error))
        else {
          setErreur('')
          setD(data)
          setMaj(Date.now())
        }
      })
    charger()
    const t = setInterval(charger, 15000)
    return () => {
      actif = false
      clearInterval(t)
    }
  }, [])

  // petit compteur « il y a x s »
  const [, tic] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tic((x) => x + 1), 5000)
    return () => clearInterval(t)
  }, [])

  if (erreur) return <p className="mt">{erreur}</p>
  const v = (k) => (d ? d[k] ?? 0 : '…')
  const cartes = [
    ['En ligne', v('en_ligne'), 'Toutes les personnes actives sur le site'],
    ['Discussions en cours', v('discussions_en_cours'), `${v('discussion')} personnes en train de discuter`],
    ['En recherche', v('recherche'), 'Attendent un(e) partenaire'],
    ['Sur le site', v('site'), 'Accueil ou page de présentation'],
    ['Nouvelles discussions', v('debut_derniere_heure'), 'Dans la dernière heure'],
  ]
  const file = d?.file || {}
  const f = (k) => file[k] || 0
  const depuis = maj ? Math.round((Date.now() - maj) / 1000) : null
  return (
    <>
      <div className="lab tb-direct">
        <span className="point-direct" /> EN DIRECT
        <span className="mt petit" style={{ marginLeft: 'auto', fontWeight: 500, letterSpacing: 0 }}>
          {depuis === null ? 'chargement…' : depuis < 5 ? 'à l’instant' : `il y a ${depuis} s`} · actualisé toutes les 15 s
        </span>
      </div>
      <div className="stats-cartes">
        {cartes.map(([l, n, aide], i) => (
          <div key={l} className={`carte${i < 2 ? ' fort' : ''}`}>
            <div className="mt petit">{l}</div>
            <div className="stat-chiffre">{n}</div>
            <div className="mt mini">{aide}</div>
          </div>
        ))}
      </div>
      <div className="stats-cartes deux">
        <div className="carte">
          <div className="mt petit">Hommes en ligne</div>
          <div className="stat-chiffre">{v('hommes')}</div>
          <div className="mt mini">dont {v('hommes_discussion')} en discussion</div>
        </div>
        <div className="carte">
          <div className="mt petit">Femmes en ligne</div>
          <div className="stat-chiffre">{v('femmes')}</div>
          <div className="mt mini">dont {v('femmes_discussion')} en discussion</div>
        </div>
        <div className="carte">
          <div className="mt petit">Répartition</div>
          <Repartition h={d?.hommes || 0} f={d?.femmes || 0} />
          <div className="mt mini">{v('genre_inconnu')} visiteur(s) n’ont pas encore choisi</div>
        </div>
        <div className="carte">
          <div className="mt petit">Dans la file d’attente</div>
          <div className="file-liste">
            <span>Hommes → femme <b>{f('homme>femme')}</b></span>
            <span>Hommes → homme <b>{f('homme>homme')}</b></span>
            <span>Hommes → peu importe <b>{f('homme>tous')}</b></span>
            <span>Femmes → homme <b>{f('femme>homme')}</b></span>
            <span>Femmes → femme <b>{f('femme>femme')}</b></span>
            <span>Femmes → peu importe <b>{f('femme>tous')}</b></span>
          </div>
        </div>
      </div>
    </>
  )
}

function Repartition({ h, f }) {
  const t = h + f
  const ph = t ? Math.round((h / t) * 100) : 0
  return (
    <>
      <div className="repart">
        <div style={{ width: `${t ? ph : 50}%`, background: 'var(--h, #3b82f6)' }} />
        <div style={{ width: `${t ? 100 - ph : 50}%`, background: 'var(--f, #ec4899)' }} />
      </div>
      <div className="repart-leg"><span>{t ? ph : 0}% hommes</span><span>{t ? 100 - ph : 0}% femmes</span></div>
    </>
  )
}

// ---------- Période ----------
function Periode() {
  const auj = jourIso(new Date())
  const [periode, setPeriode] = useState('auj')
  const [du, setDu] = useState(auj)
  const [au, setAu] = useState(auj)
  const [hDe, setHDe] = useState(0)
  const [hA, setHA] = useState(23)
  const [pasChoisi, setPasChoisi] = useState(null) // null = automatique
  const [mesure, setMesure] = useState('discussion')
  const [lignes, setLignes] = useState(null)
  const [erreur, setErreur] = useState('')

  // bornes selon le raccourci choisi
  const [debut, fin] = useMemo(() => {
    if (periode === 'auj') return [auj, auj]
    if (periode === 'hier') return [decaler(auj, -1), decaler(auj, -1)]
    if (periode === '7j') return [decaler(auj, -6), auj]
    if (periode === '30j') return [decaler(auj, -29), auj]
    return du <= au ? [du, au] : [au, du]
  }, [periode, du, au, auj])

  const nbJours = Math.round((new Date(fin) - new Date(debut)) / 86400000) + 1
  const pas = pasChoisi || (nbJours <= 2 ? 'heure' : 'jour')
  const plageHoraire = hDe !== 0 || hA !== 23

  useEffect(() => {
    let actif = true
    setLignes(null)
    supabase
      .rpc('mod_periode', { p_debut: debut, p_fin: fin, p_pas: pas, p_h_debut: Math.min(hDe, hA), p_h_fin: Math.max(hDe, hA) })
      .then(({ data, error }) => {
        if (!actif) return
        if (error) setErreur(msgErreur(error))
        else {
          setErreur('')
          setLignes(data || [])
        }
      })
    return () => {
      actif = false
    }
  }, [debut, fin, pas, hDe, hA])

  const v = (l, t, k = 'n') => l.stats?.[t]?.[k] || 0
  const total = (t, k = 'n') => (lignes || []).reduce((a, l) => a + v(l, t, k), 0)
  const dureeMoy = total('fin') ? total('fin', 'somme') / total('fin') : 0
  const msgMoy = total('discussion') ? total('messages', 'somme') / total('discussion') : 0
  const valeurMesure = (l) => (mesure === 'messages' ? v(l, 'messages', 'somme') : v(l, mesure))
  const max = Math.max(1, ...(lignes || []).map(valeurMesure))
  const pic = (lignes || []).reduce((m, l) => (valeurMesure(l) > (m ? valeurMesure(m) : 0) ? l : m), null)

  const libelle = (t, court) => {
    const d = new Date(t)
    if (pas === 'heure') {
      const h = `${String(d.getUTCHours()).padStart(2, '0')}h`
      return court || nbJours === 1 ? h : `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })} ${h}`
    }
    return d.toLocaleDateString('fr-FR', court ? { day: 'numeric', month: 'numeric', timeZone: 'UTC' } : { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
  }

  const cartes = [
    ['Visiteurs', total('visiteur')],
    ['Discussions', total('discussion')],
    ['Hommes entrés en discussion', total('entree_homme')],
    ['Femmes entrées en discussion', total('entree_femme')],
    ['Durée moyenne', dureeTexte(dureeMoy)],
    ['Messages par discussion', msgMoy.toFixed(1)],
    ['Contacts demandés', total('contact_demande')],
    ['Contacts envoyés', total('contact_envoye')],
    ['Parties de jeux', total('jeu')],
    ['Reprises demandées', total('reprise_demande')],
    ['Reprises acceptées', total('reprise_acceptee')],
    ['Zaps (Suivant < 20 s)', total('zap')],
    ['Mis en fin de file', total('penalite')],
  ]

  return (
    <>
      <div className="lab">PÉRIODE</div>
      <div className="carte tb-filtres">
        <div className="puces">
          {PERIODES.map(([k, l]) => (
            <button key={k} className={`puce${periode === k ? ' on' : ''}`} onClick={() => setPeriode(k)}>{l}</button>
          ))}
        </div>
        {periode === 'perso' && (
          <div className="tb-ligne">
            <label>Du <input type="date" value={du} max={auj} onChange={(e) => setDu(e.target.value)} /></label>
            <label>Au <input type="date" value={au} max={auj} onChange={(e) => setAu(e.target.value)} /></label>
          </div>
        )}
        <div className="tb-ligne">
          <label>
            Heures de
            <select value={hDe} onChange={(e) => setHDe(Number(e.target.value))}>
              {HEURES.map((h) => <option key={h} value={h}>{h}h</option>)}
            </select>
          </label>
          <label>
            à
            <select value={hA} onChange={(e) => setHA(Number(e.target.value))}>
              {HEURES.map((h) => <option key={h} value={h}>{h}h59</option>)}
            </select>
          </label>
          {plageHoraire && <button className="lien" onClick={() => { setHDe(0); setHA(23) }}>Toute la journée</button>}
        </div>
        <div className="tb-ligne">
          <span className="mt petit">Afficher</span>
          <div className="seg mini-seg">
            {[['heure', 'Par heure'], ['jour', 'Par jour']].map(([k, l]) => (
              <button key={k} className={pas === k ? 'on' : ''} onClick={() => setPasChoisi(k)}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {erreur && <p className="mt">{erreur}</p>}
      {!lignes && !erreur && <p className="mt">Chargement…</p>}
      {lignes && (
        <>
          <div className="lab">
            TOTAL · {debut === fin ? libelleJour(debut) : `${libelleJour(debut)} → ${libelleJour(fin)}`}
            {plageHoraire ? ` · ${Math.min(hDe, hA)}h–${Math.max(hDe, hA)}h59` : ''}
          </div>
          <div className="stats-cartes">
            {cartes.map(([l, n]) => (
              <div key={l} className="carte"><div className="mt petit">{l}</div><div className="stat-chiffre">{n}</div></div>
            ))}
          </div>

          <div className="lab tb-direct">
            {pas === 'heure' ? 'PAR HEURE' : 'PAR JOUR'}
            <select className="tb-mesure" value={mesure} onChange={(e) => setMesure(e.target.value)}>
              {MESURES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <div className="carte">
            {lignes.length === 0 ? (
              <p className="mt">Aucune donnée sur cette période.</p>
            ) : (
              <>
                <div className="tb-barres">
                  {lignes.map((l) => (
                    <div key={l.t} className="tb-col" title={`${libelle(l.t)} : ${valeurMesure(l)}`}>
                      <span className="tb-val">{valeurMesure(l) || ''}</span>
                      <div className="tb-barre" style={{ height: `${(valeurMesure(l) / max) * 100}%` }} />
                      <span className="tb-lib">{libelle(l.t, true)}</span>
                    </div>
                  ))}
                </div>
                {pic && valeurMesure(pic) > 0 && (
                  <p className="mt petit" style={{ marginTop: 10 }}>
                    Pic : <b>{libelle(pic.t)}</b> avec {valeurMesure(pic)} {MESURES.find((m) => m[0] === mesure)[1].toLowerCase()}.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="carte" style={{ overflowX: 'auto' }}>
            <table className="stats-table">
              <thead>
                <tr><th>{pas === 'heure' ? 'Heure' : 'Jour'}</th><th>Visiteurs</th><th>Discussions</th><th>Hommes</th><th>Femmes</th><th>Durée moy.</th><th>Messages</th><th>Contacts</th><th>Jeux</th></tr>
              </thead>
              <tbody>
                {[...lignes].reverse().map((l) => (
                  <tr key={l.t}>
                    <td>{libelle(l.t)}</td>
                    <td>{v(l, 'visiteur')}</td>
                    <td>{v(l, 'discussion')}</td>
                    <td>{v(l, 'entree_homme')}</td>
                    <td>{v(l, 'entree_femme')}</td>
                    <td>{v(l, 'fin') ? dureeTexte(v(l, 'fin', 'somme') / v(l, 'fin')) : '–'}</td>
                    <td>{v(l, 'messages', 'somme')}</td>
                    <td>{v(l, 'contact_envoye')}</td>
                    <td>{v(l, 'jeu')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <StatsJeux lignes={lignes} />

          <p className="mt petit">
            Heures de Dakar. Le détail par heure existe depuis le 18 décembre 2026 ; avant cette date, seules les données par jour sont disponibles.
            Visiteurs par heure = premières visites du jour faites pendant cette heure. Hommes / femmes = personnes entrées en discussion (compté depuis le 19 décembre 2026 à 2h). Aucune donnée personnelle.
          </p>
        </>
      )}
    </>
  )
}

const libelleJour = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// ---------- Statistiques des jeux (mêmes filtres de période) ----------
function StatsJeux({ lignes }) {
  const [cat, setCat] = useState('tous')
  const somme = (type) => lignes.reduce((a, l) => a + (l.stats?.[type]?.n || 0), 0)
  const jeux = NUMERO_JEU.map((id, i) => ({
    id,
    nom: JEUX[id]?.nom || id,
    cat: JEUX[id]?.cat,
    lancees: somme(`jeu:${i + 1}`),
    invites: somme(`jeu_invite:${i + 1}`),
    refus: somme(`jeu_refus:${i + 1}`),
  }))
    .filter((j) => cat === 'tous' || j.cat === cat)
    .sort((a, b) => b.lancees - a.lancees || b.invites - a.invites)
  const tLancees = jeux.reduce((a, j) => a + j.lancees, 0)
  const tInvites = jeux.reduce((a, j) => a + j.invites, 0)
  const tRefus = jeux.reduce((a, j) => a + j.refus, 0)
  const max = Math.max(1, ...jeux.map((j) => j.lancees))
  const plusRefuse = [...jeux].filter((j) => j.invites >= 3).sort((a, b) => b.refus / b.invites - a.refus / a.invites)[0]
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : '–')

  return (
    <>
      <div className="lab tb-direct">
        JEUX
        <div className="puces jeux-cat" style={{ marginLeft: 'auto' }}>
          {[['tous', 'Tous'], ...CATEGORIES].map(([k, l]) => (
            <button key={k} className={`puce${cat === k ? ' on' : ''}`} onClick={() => setCat(k)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="stats-cartes">
        <div className="carte"><div className="mt petit">Parties lancées</div><div className="stat-chiffre">{tLancees}</div></div>
        <div className="carte"><div className="mt petit">Invitations envoyées</div><div className="stat-chiffre">{tInvites}</div></div>
        <div className="carte"><div className="mt petit">Taux d’acceptation</div><div className="stat-chiffre">{pct(tLancees, tInvites)}</div></div>
        <div className="carte"><div className="mt petit">Refus</div><div className="stat-chiffre">{tRefus}</div></div>
        <div className="carte"><div className="mt petit">Jeu préféré</div><div className="stat-chiffre petit-chiffre">{tLancees ? jeux[0].nom : '–'}</div></div>
        <div className="carte"><div className="mt petit">Le plus refusé</div><div className="stat-chiffre petit-chiffre">{plusRefuse ? plusRefuse.nom : '–'}</div></div>
      </div>
      <div className="carte" style={{ overflowX: 'auto' }}>
        {tLancees + tInvites === 0 ? (
          <p className="mt">Aucune partie sur cette période.</p>
        ) : (
          <table className="stats-table jeux-table">
            <thead>
              <tr><th>Jeu</th><th>Parties</th><th></th><th>Invitations</th><th>Acceptées</th><th>Refus</th></tr>
            </thead>
            <tbody>
              {jeux.map((j) => (
                <tr key={j.id}>
                  <td>{j.nom}</td>
                  <td><b>{j.lancees}</b></td>
                  <td className="jeu-barre-cel"><div className="jeu-barre" style={{ width: `${(j.lancees / max) * 100}%` }} /></td>
                  <td>{j.invites}</td>
                  <td>{pct(j.lancees, j.invites)}</td>
                  <td>{j.refus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt petit">Le détail par jeu est compté depuis le 19 décembre 2026 à 16h30. « Parties » = invitations acceptées.</p>
    </>
  )
}
