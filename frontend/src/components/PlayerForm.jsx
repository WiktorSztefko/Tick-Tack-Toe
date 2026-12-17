export default function PlayerForm({ username, onUsernameChange, onPlay, isPlaying, hasPlayed }) {
  const canStart = username.trim().length > 0 && !isPlaying

  function handleSubmit(event) {
    event.preventDefault()
    if (canStart) onPlay()
  }

  return (
    <form className="player-form" onSubmit={handleSubmit}>
      <label htmlFor="username">Nazwa gracza</label>
      <div className="player-form__row">
        <input
          id="username"
          type="text"
          value={username}
          onChange={(event) => onUsernameChange(event.target.value)}
          maxLength={50}
          disabled={isPlaying}
          placeholder="np. Ala"
          autoComplete="off"
        />
        <button type="submit" disabled={!canStart}>
          {hasPlayed ? 'Zagraj ponownie' : 'Graj'}
        </button>
      </div>
    </form>
  )
}
