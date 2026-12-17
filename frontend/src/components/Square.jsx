const MARK_STYLES = {
  X: 'text-neon-cyan',
  O: 'text-neon-magenta',
}

function squareClasses({ value, locked, highlighted }) {
  const base =
    'flex size-24 items-center justify-center rounded-xl border text-6xl font-black transition duration-200 sm:size-28 sm:text-7xl'

  if (highlighted) {
    return `${base} border-neon-green bg-neon-green/10 cursor-default animate-win-pulse`
  }
  if (locked) {
    return `${base} border-white/5 bg-space-900/70 opacity-45 cursor-not-allowed`
  }
  if (value) {
    return `${base} border-neon-violet/25 bg-space-800/70 cursor-not-allowed`
  }
  return `${base} border-neon-cyan/20 bg-space-800/70 cursor-pointer hover:border-neon-cyan/70 hover:bg-space-700/60 hover:shadow-glow hover:shadow-neon-cyan/35 focus-visible:outline-2 focus-visible:outline-neon-cyan`
}

export default function Square({ value, onClick, locked, highlighted }) {
  return (
    <button
      type="button"
      className={squareClasses({ value, locked, highlighted })}
      onClick={onClick}
      disabled={locked || value !== null}
      aria-label={value ? `Pole: ${value}` : 'Puste pole'}
      data-winning={highlighted || undefined}
    >
      {value && (
        <span className={`neon-text animate-pop ${MARK_STYLES[value]}`}>{value}</span>
      )}
    </button>
  )
}
