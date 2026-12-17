import Square from './Square.jsx'

export default function Board({ board, onSquareClick, disabled, winningLine = [] }) {
  return (
    <div className={`board${disabled ? ' board--disabled' : ''}`}>
      {board.map((value, index) => (
        <Square
          key={index}
          value={value}
          onClick={() => onSquareClick(index)}
          disabled={disabled}
          highlighted={winningLine.includes(index)}
        />
      ))}
    </div>
  )
}
