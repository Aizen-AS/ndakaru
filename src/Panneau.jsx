export default function Panneau({ onFermer, children }) {
  return (
    <div className="voile" onClick={onFermer}>
      <div className="panneau" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="poignee" />
        {children}
      </div>
    </div>
  )
}
