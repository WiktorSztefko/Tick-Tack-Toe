const RESULT_LABELS = {
  WIN: 'Wygrana',
  LOSE: 'Przegrana',
  DRAW: 'Remis',
}

export function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function GameHistory({ games }) {
  return (
    <section className="history">
      <h2>Ostatnie gry</h2>
      {games.length === 0 ? (
        <p className="history__empty">Brak rozegranych gier.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Gracz</th>
              <th>Wynik</th>
              <th>Czas</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            {games.map((game) => (
              <tr key={game.id}>
                <td className="history__name">{game.username}</td>
                <td>
                  <span className={`badge badge--${game.result.toLowerCase()}`}>
                    {RESULT_LABELS[game.result]}
                  </span>
                </td>
                <td>{formatDuration(game.duration_seconds)}</td>
                <td>{formatDate(game.played_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
