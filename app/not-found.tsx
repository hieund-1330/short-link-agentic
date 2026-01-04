import { Button } from '@/components/ui/button'
import { Home, Search } from 'lucide-react'
import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="text-center">
          <div className="mb-8">
            <h1 className="text-9xl font-bold text-blue-600">404</h1>
            <h2 className="text-2xl font-semibold text-gray-900 mt-4 mb-2">
              Page Not Found
            </h2>
            <p className="text-gray-600">
              The short URL you're looking for doesn't exist or has been deactivated.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mx-auto mb-4">
              <Search className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              What could have happened?
            </h3>
            <ul className="text-sm text-gray-600 text-left space-y-1">
              <li>• The short URL might have expired</li>
              <li>• It could have been deactivated</li>
              <li>• You might have mistyped the URL</li>
              <li>• The link never existed</li>
            </ul>
          </div>

          <div className="space-y-3">
            <Link href="/">
              <Button className="w-full">
                <Home className="w-4 h-4 mr-2" />
                Go Back Home
              </Button>
            </Link>
            
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => window.history.back()}
            >
              Go Back
            </Button>
          </div>

          <p className="text-xs text-gray-500 mt-6">
            Need help? Contact support or create a new short URL.
          </p>
        </div>
      </div>
    </div>
  )
}
