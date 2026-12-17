import { useEffect, useRef, useState } from 'react'
import { getGames, saveGame } from './api.js'
import Board from './components/Board.jsx'
import GameHistory, { formatDuration } from './components/GameHistory.jsx'
import PlayerForm from './components/PlayerForm.jsx'
import { getComputerMove } from './game/ai.js'
import { COMPUTER, PLAYER, checkWinner, createEmptyBoard, isDraw } from './game/logic.js'

const COMPUTER_DELAY_MS = 400
const HISTORY_LIMIT = 5

const STATUS_STYLE = {
  idle: 'text-violet-200',
  playerTurn: 'text-neon-cyan neon-text-sm',
  computerTurn: 'text-neon-magenta neon-text-sm animate-pulse',
  WIN: 'text-neon-green neon-text',
  LOSE: 'text-neon-red neon-text',
  DRAW: 'text-neon-violet neon-text',
}

const ERROR_CLASS =
  'rounded-lg border border-neon-red/50 bg-neon-red/10 px-3 py-2 text-sm text-rose-200'

const STATUS_TEXT = {
  idle: 'Wpisz nazwę i kliknij „Graj”',
  playerTurn: 'Twój ruch',
  computerTurn: 'Komputer myśli…',
  WIN: 'Wygrałeś!',
  LOSE: 'Przegrałeś',
  DRAW: 'Remis',
}

/** Result from the player's perspective, or null while the game is still on. */
function getResult(board) {
  const win = checkWinner(board)
  if (win) return { result: win.winner === PLAYER ? 'WIN' : 'LOSE', line: win.line }
  if (isDraw(board)) return { result: 'DRAW', line: [] }
  return null
}

function secondsSince(startTime) {
  return Math.floor((Date.now() - startTime) / 1000)
}

export default function App() {
  const [username, setUsername] = useState('')
  const [board, setBoard] = useState(createEmptyBoard)
  const [status, setStatus] = useState('idle')
  const [winningLine, setWinningLine] = useState([])
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [hasPlayed, setHasPlayed] = useState(false)
  const [games, setGames] = useState([])
  const [historyError, setHistoryError] = useState(null)
  const [saveError, setSaveError] = useState(null)
  const startTimeRef = useRef(0)

  const isPlaying = status === 'playerTurn' || status === 'computerTurn'

  function loadHistory() {
    getGames(HISTORY_LIMIT)
      .then((data) => {
        setGames(data)
        setHistoryError(null)
      })
      .catch(() => setHistoryError('Nie udało się pobrać historii gier.'))
  }

  useEffect(loadHistory, [])

  // Timer: ticks only while a game is in progress.
  useEffect(() => {
    if (!isPlaying) return undefined
    const id = setInterval(() => setElapsedSeconds(secondsSince(startTimeRef.current)), 250)
    return () => clearInterval(id)
  }, [isPlaying])

  function startGame() {
    setBoard(createEmptyBoard())
    setWinningLine([])
    setSaveError(null)
    setElapsedSeconds(0)
    startTimeRef.current = Date.now()
    setStatus('playerTurn')
  }

  function finishGame(result, line) {
    const durationSeconds = secondsSince(startTimeRef.current)
    setStatus(result)
    setWinningLine(line)
    setElapsedSeconds(durationSeconds)
    setHasPlayed(true)

    saveGame({ username: username.trim(), result, duration_seconds: durationSeconds })
      .then(loadHistory)
      .catch(() => setSaveError('Nie udało się zapisać wyniku gry.'))
  }

  /** Puts `mark` on the board and either ends the game or hands the turn over. */
  function makeMove(index, mark, nextStatus) {
    const nextBoard = [...board]
    nextBoard[index] = mark
    setBoard(nextBoard)

    const outcome = getResult(nextBoard)
    if (outcome) {
      finishGame(outcome.result, outcome.line)
    } else {
      setStatus(nextStatus)
    }
  }

  function handleSquareClick(index) {
    if (status !== 'playerTurn' || board[index] !== null) return
    makeMove(index, PLAYER, 'computerTurn')
  }

  // Computer answers after a short delay; the board stays locked meanwhile.
  useEffect(() => {
    if (status !== 'computerTurn') return undefined
    const id = setTimeout(() => {
      makeMove(getComputerMove(board), COMPUTER, 'playerTurn')
    }, COMPUTER_DELAY_MS)
    return () => clearTimeout(id)
  }, [status, board])

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <header className="mb-10 text-center md:text-left">
        <h1 className="text-3xl font-extrabold uppercase tracking-[0.12em] sm:text-4xl">
          <span className="neon-text text-neon-cyan">Galaktyczne</span>{' '}
          <span className="neon-text text-neon-magenta">kółko i krzyżyk</span>
        </h1>
        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-violet-200/60">
          Ty (X) kontra komputer (O)
        </p>
      </header>
      <main className="grid items-start justify-items-center gap-8 md:grid-cols-[auto_1fr] md:justify-items-stretch">
        <Board
          board={board}
          onSquareClick={handleSquareClick}
          disabled={status !== 'playerTurn'}
          winningLine={winningLine}
        />
        <aside className="flex w-full flex-col gap-6 rounded-2xl border border-neon-magenta/30 bg-space-900/60 p-6 shadow-glow-lg shadow-neon-magenta/15 backdrop-blur-md">
          <PlayerForm
            username={username}
            onUsernameChange={setUsername}
            onPlay={startGame}
            isPlaying={isPlaying}
            hasPlayed={hasPlayed}
          />
          <div className="flex items-center justify-between gap-3">
            <p role="status" className={`text-xl font-bold ${STATUS_STYLE[status]}`}>
              {STATUS_TEXT[status]}
            </p>
            <p
              aria-label="Czas partii"
              className="neon-text-sm rounded-lg border border-neon-cyan/30 bg-space-950/70 px-3 py-1 font-mono text-lg tabular-nums text-neon-cyan"
            >
              ⏱ {formatDuration(elapsedSeconds)}
            </p>
          </div>
          {saveError && (
            <p role="alert" className={ERROR_CLASS}>
              {saveError}
            </p>
          )}
          {historyError && (
            <p role="alert" className={ERROR_CLASS}>
              {historyError}
            </p>
          )}
          <GameHistory games={games} />
        </aside>
      </main>
    </div>
  )
}
