import { COMPUTER, PLAYER, WIN_LINES } from './logic.js'

/** Index of the empty cell that completes a line for `mark`, or null. */
function findWinningMove(board, mark) {
  for (const line of WIN_LINES) {
    const marks = line.filter((i) => board[i] === mark)
    const empty = line.filter((i) => board[i] === null)
    if (marks.length === 2 && empty.length === 1) {
      return empty[0]
    }
  }
  return null
}

function getFreeCells(board) {
  return board.flatMap((cell, i) => (cell === null ? [i] : []))
}

/**
 * Computer move (O): 1) win if possible, 2) block the player, 3) random free cell.
 * Returns a cell index 0–8, or null when the board is full.
 * `random` can be injected for deterministic tests.
 */
export function getComputerMove(board, random = Math.random) {
  const winningMove = findWinningMove(board, COMPUTER)
  if (winningMove !== null) return winningMove

  const blockingMove = findWinningMove(board, PLAYER)
  if (blockingMove !== null) return blockingMove

  const free = getFreeCells(board)
  if (free.length === 0) return null
  return free[Math.floor(random() * free.length)]
}
