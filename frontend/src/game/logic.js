export const PLAYER = 'X'
export const COMPUTER = 'O'

// Board: array of 9 cells (index 0–8, row by row), each 'X', 'O' or null.
export const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function createEmptyBoard() {
  return Array(9).fill(null)
}

/** Returns { winner: 'X' | 'O', line: [a, b, c] } or null when nobody has won. */
export function checkWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line }
    }
  }
  return null
}

/** True when the board is full and nobody has won. */
export function isDraw(board) {
  return board.every((cell) => cell !== null) && checkWinner(board) === null
}
