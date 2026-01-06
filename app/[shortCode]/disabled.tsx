import { Metadata } from 'next'
import Link from 'next/link'

interface DisabledPageProps {
  params: {
    shortCode: string
  }
}

export const metadata: Metadata = {
  title: 'Link Disabled | Short Link',
  description: 'This short link has been disabled or is no longer active',
}

export default function DisabledPage({ params }: DisabledPageProps) {
  const { shortCode } = params

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <svg
            className="mx-auto h-16 w-16 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Link No Longer Available
        </h1>
        
        <p className="text-gray-600 mb-6">
          The short link <span className="font-mono bg-gray-100 px-2 py-1 rounded">{shortCode}</span> has been disabled or has expired.
        </p>

        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 w-full"
          >
            Create New Short Link
          </Link>
          
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 w-full"
          >
            Go Back
          </button>
        </div>

        <p className="mt-6 text-xs text-gray-500">
          If you believe this is an error, please contact the link creator.
        </p>
      </div>
    </div>
  )
}
