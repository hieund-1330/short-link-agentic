import { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Link Not Found | Short Link',
  description: 'This short link does not exist',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
}

export default function MobileNotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      {/* Mobile-optimized icon */}
      <div className="mb-8">
        <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center">
          <svg
            className="w-12 h-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.47-.881-6.08-2.33"
            />
          </svg>
        </div>
      </div>

      {/* Error message */}
      <h1 className="text-3xl font-bold text-gray-900 mb-3 text-center">
        Link Not Found
      </h1>
      
      <p className="text-lg text-gray-600 mb-8 text-center">
        The short link you scanned doesn't exist or has been removed.
      </p>

      {/* Action buttons optimized for mobile */}
      <div className="w-full max-w-sm space-y-3">
        <Link
          href="/"
          className="block w-full px-6 py-4 bg-blue-600 text-white text-center font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-lg"
        >
          Create Short Link
        </Link>
        
        <button
          onClick={() => window.history.back()}
          className="block w-full px-6 py-4 bg-white border-2 border-gray-300 text-gray-700 text-center font-medium rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-lg"
        >
          Go Back
        </button>
      </div>

      {/* Helpful tips for mobile users */}
      <div className="mt-12 p-4 bg-blue-50 rounded-lg max-w-sm w-full">
        <h2 className="font-semibold text-gray-900 mb-2">💡 Tips:</h2>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• Make sure you scanned the entire QR code</li>
          <li>• Check if the link has expired</li>
          <li>• Try typing the link manually</li>
        </ul>
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 text-center">
        <p className="text-xs text-gray-500">
          Powered by Short Link
        </p>
      </div>
    </div>
  )
}
