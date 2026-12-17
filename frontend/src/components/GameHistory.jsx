const RESULTS = {
  WIN: { label: 'Wygrana', className: 'border-neon-green/60 bg-neon-green/10 text-neon-green' },
  LOSE: { label: 'Przegrana', className: 'border-neon-red/60 bg-neon-red/10 text-neon-red' },
  DRAW: { label: 'Remis', className: 'border-neon-violet/60 bg-neon-violet/10 text-neon-violet' },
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

const TH = 'border-b border-white/10 px-2 py-2 text-left text-xs font-semibold uppercase tracking-wider text-violet-300/70'
const TD = 'border-b border-white/5 px-2 py-2'

export default function GameHistory({ games }) {
  return (
    <section>
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-violet-200/80">
        Ostatnie gry
      </h2>
      {games.length === 0 ? (
        <p className="text-sm text-slate-400">Brak rozegranych gier.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className={TH}>Gracz</th>
                <th className={TH}>Wynik</th>
                <th className={TH}>Czas</th>
                <th className={TH}>Data</th>
              </tr>
            </thead>
            <tbody>
              {games.map((game) => {
                const result = RESULTS[game.result]
                return (
                  <tr key={game.id} className="transition hover:bg-white/5">
                    <td className={`${TD} max-w-36 truncate font-medium text-slate-100`}>
                      {game.username}
                    </td>
                    <td className={TD}>
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${result.className}`}
                      >
                        {result.label}
                      </span>
                    </td>
                    <td className={`${TD} font-mono tabular-nums text-neon-cyan/90`}>
                      {formatDuration(game.duration_seconds)}
                    </td>
                    <td className={`${TD} whitespace-nowrap text-xs text-slate-400`}>
                      {formatDate(game.played_at)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
