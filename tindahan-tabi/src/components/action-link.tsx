import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './action-link.css'

type ActionLinkProps = {
  children: ReactNode
  to: string
  variant?: 'primary' | 'secondary'
}

function ActionLink({ children, to, variant = 'primary' }: ActionLinkProps) {
  return (
    <Link className={`action-link action-link--${variant}`} to={to}>
      {children}
    </Link>
  )
}

export default ActionLink
