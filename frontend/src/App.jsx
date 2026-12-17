import { useEffect, useState } from 'react'
import { getGames } from './api.js'
import Board from './components/Board.jsx'
import GameHistory, { formatDuration } from './components/GameHistory.jsx'
import PlayerForm from './components/PlayerForm.jsx'
import { createEmptyBoard } from './game/logic.js'
import './App.css'

const STATUS_TEXT = {
  idle: 'Wpisz nazwę i kliknij „Graj”',
  playerTurn: 'Twój ruch',
  computerTurn: 'Komputer myśli…',
  WIN: 'Wygrałeś!',
  LOSE: 'Przegrałeś',
  DRAW: 'Remis',
}

export default function App() {
  const [username, setUsername] = useState('')
  const [board] = useState(createEmptyBoard)
  const [status] = useState('idle')
  const [elapsedSeconds] = useState(0)
  const [games, setGames] = useState([])
  const [apiError, setApiError] = useState(null)

  useEffect(() => {
    let ignore = false
    getGames()
      .then((data) => {
        if (!ignore) {
          setGames(data)
          setApiError(null)
        }
      })
      .catch(() => {
        if (!ignore) setApiError('Nie udało się pobrać historii gier.')
      })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className="app">
      <h1 className="app__title">Kółko i krzyżyk</h1>
      <main className="layout">
        <Board board={board} onSquareClick={() => {}} disabled />
        <aside className="panel">
          <PlayerForm
            username={username}
            onUsernameChange={setUsername}
            onPlay={() => {}}
            isPlaying={false}
            hasPlayed={false}
          />
          <div className="panel__info">
            <p className={`status status--${status.toLowerCase()}`}>{STATUS_TEXT[status]}</p>
            <p className="timer" aria-label="Czas partii">
              ⏱ {formatDuration(elapsedSeconds)}
            </p>
          </div>
          {apiError && <p className="panel__error">{apiError}</p>}
          <GameHistory games={games} />
        </aside>
      </main>
    </div>
  )
}
