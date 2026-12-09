import type { ReactNode } from 'react'

interface PageHeadingProps {
  title: string
  description: string
  actions?: ReactNode
}

function PageHeading({ title, description, actions }: PageHeadingProps) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  )
}

export default PageHeading
