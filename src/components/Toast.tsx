import './Toast.css'

interface Props {
  message: string
  actionLabel?: string
  onAction?: () => void
}

export function Toast({ message, actionLabel, onAction }: Props) {
  return (
    <div className="toast" role="status">
      <span>{message}</span>
      {actionLabel && onAction && (
        <button className="toast__action" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
