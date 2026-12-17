export default function PlayerForm({ username, onUsernameChange, onPlay, isPlaying, hasPlayed }) {
  const canStart = username.trim().length > 0 && !isPlaying

  function handleSubmit(event) {
    event.preventDefault()
    if (canStart) onPlay()
  }

  return (
    <form onSubmit={handleSubmit}>
      <label
        htmlFor="username"
        className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-violet-200/80"
      >
        Nazwa gracza
      </label>
      <div className="flex gap-3">
        <input
          id="username"
          type="text"
          value={username}
          onChange={(event) => onUsernameChange(event.target.value)}
          maxLength={50}
          disabled={isPlaying}
          placeholder="np. Ala"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-lg border border-neon-cyan/40 bg-space-950/70 px-3 py-2 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-neon-cyan focus:shadow-glow focus:shadow-neon-cyan/35 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!canStart}
          className="cursor-pointer whitespace-nowrap rounded-lg bg-linear-to-r from-neon-cyan to-neon-magenta px-5 py-2 font-bold uppercase tracking-wider text-space-950 transition hover:shadow-glow hover:shadow-neon-magenta/50 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none disabled:hover:brightness-100"
        >
          {hasPlayed ? 'Zagraj ponownie' : 'Graj'}
        </button>
      </div>
    </form>
  )
}
