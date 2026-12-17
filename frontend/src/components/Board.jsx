import Square from './Square.jsx'

export default function Board({ board, onSquareClick, disabled, winningLine = [] }) {
  return (
    <div
      aria-label="Plansza"
      className="grid grid-cols-3 gap-3 rounded-2xl border border-neon-violet/40 bg-space-900/60 p-3 shadow-glow-lg shadow-neon-violet/20 backdrop-blur-md"
    >
      {board.map((value, index) => (
        <Square
          key={index}
          value={value}
          onClick={() => onSquareClick(index)}
          locked={disabled}
          highlighted={winningLine.includes(index)}
        />
      ))}
    </div>
  )
}
