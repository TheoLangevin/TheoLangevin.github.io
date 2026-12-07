import * as rules from '../../domain/coop.js'
import Dialog from '../account/Dialog.jsx'

function Lines({ title, lines, note }) {
  if (!lines.length) return null
  return (
    <section className="bonus-sheet__group">
      <h3>{title}</h3>
      {note && <p className="muted">{note}</p>}
      <ul>
        {lines.map((line) => (
          <li key={line.label}>
            <span>
              {line.label}
              {line.detail && <small>{line.detail}</small>}
            </span>
            <b>{line.value}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Every bonus the coop stacks, in one sheet. */
export default function BonusSheet({ coop, onClose }) {
  const all = rules.bonusSummary(coop, Date.now())
  return (
    <Dialog title="Mes bonus" onClose={onClose}>
      <div className="bonus-sheet">
        <p className="bonus-sheet__total">
          Production totale <b>{all.total}</b>
        </p>
        <Lines title="Multiplient toute la production" lines={all.production} note={all.production.length ? null : 'Pas encore de bonus global.'} />
        <Lines title="Ce que tes mondes apportent à la ferme" lines={all.worlds} note="Chaque monde a son bonus, qui grandit à chaque puissance de dix produite là-bas." />
        <Lines title="En ce moment" lines={all.events} />
        <Lines title="Par bâtiment" lines={all.buildings} note="Paliers à 50, 100, 200 et 400. Effet de masse : les petits bâtiments rapportent plus au-delà de 25." />
        <Lines title="Le reste" lines={all.others} />
      </div>
    </Dialog>
  )
}
