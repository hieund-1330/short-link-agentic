import { LinkManagementDashboard } from '@/components/manage/LinkManagementDashboard'
import { LinkService } from '@/lib/services/link-service'

interface PageProps {
  searchParams: {
    limit?: string
    cursor?: string
    sort?: string
    order?: string
    active?: string
  }
}

export default async function ManagePage({ searchParams }: PageProps) {
  // Convert string params to proper types
  const options = {
    limit: searchParams.limit ? parseInt(searchParams.limit) : undefined,
    cursor: searchParams.cursor,
    sort: searchParams.sort,
    order: searchParams.order as 'asc' | 'desc' | undefined,
    active: searchParams.active ? searchParams.active === 'true' : undefined,
  }
  
  const links = await LinkService.getLinks(options)
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Link Management</h1>
          <p className="mt-2 text-gray-600">Manage and track your shortened URLs</p>
        </div>
        
        <LinkManagementDashboard initialData={links} />
      </div>
    </div>
  )
}
