export default function Square({ value, onClick, disabled, highlighted }) {
  const classes = ['square']
  if (value) classes.push(`square--${value.toLowerCase()}`)
  if (highlighted) classes.push('square--win')

  return (
    <button
      type="button"
      className={classes.join(' ')}
      onClick={onClick}
      disabled={disabled || value !== null}
      aria-label={value ? `Pole: ${value}` : 'Puste pole'}
    >
      {value}
    </button>
  )
}
