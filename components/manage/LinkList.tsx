'use client'

import type { LinkSummary } from '@/lib/db/links-queries'
import { LinkCard } from './LinkCard'

interface LinkListProps {
  links: LinkSummary[]
  onLinkUpdate: (link: LinkSummary) => void
  onLinkDelete: (linkId: string) => void
}

export function LinkList({ links, onLinkUpdate, onLinkDelete }: LinkListProps) {
  if (links.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      {links.map((link) => (
        <LinkCard
          key={link.id}
          link={link}
          onUpdate={onLinkUpdate}
          onDelete={onLinkDelete}
        />
      ))}
    </div>
  )
}
