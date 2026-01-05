'use client'

import { Button } from '@/components/ui/button'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { ArrowDown, ArrowUp } from 'lucide-react'

interface SortOptionsProps {
  sortBy: string
  sortOrder: 'asc' | 'desc'
  onSort: (sort: string, order: 'asc' | 'desc') => void
}

const sortOptions = [
  { value: 'createdAt', label: 'Created Date' },
  { value: 'totalClicks', label: 'Click Count' },
  { value: 'lastClickedAt', label: 'Last Clicked' },
  { value: 'title', label: 'Title' },
]

export function SortOptions({ sortBy, sortOrder, onSort }: SortOptionsProps) {
  const handleSortByChange = (value: string) => {
    onSort(value, sortOrder)
  }

  const toggleSortOrder = () => {
    onSort(sortBy, sortOrder === 'asc' ? 'desc' : 'asc')
  }

  const getSortIcon = () => {
    if (sortOrder === 'asc') {
      return <ArrowUp className="h-4 w-4" />
    }
    return <ArrowDown className="h-4 w-4" />
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={sortBy} onValueChange={handleSortByChange}>
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          {sortOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      <Button
        variant="outline"
        size="icon"
        onClick={toggleSortOrder}
        className="h-10 w-10"
        title={`Sort order: ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}
      >
        {getSortIcon()}
      </Button>
    </div>
  )
}
