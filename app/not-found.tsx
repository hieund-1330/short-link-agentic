'use client';

import { Button } from '@/components/ui/button';
import { Home, Search } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="mx-4 w-full max-w-md">
        <div className="text-center">
          <div className="mb-8">
            <h1 className="text-9xl font-bold text-blue-600">404</h1>
            <h2 className="mb-2 mt-4 text-2xl font-semibold text-gray-900">Page Not Found</h2>
            <p className="text-gray-600">
              The short URL you're looking for doesn't exist or has been deactivated.
            </p>
          </div>

          <div className="mb-6 rounded-lg bg-white p-6 shadow-lg">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
              <Search className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">What could have happened?</h3>
            <ul className="space-y-1 text-left text-sm text-gray-600">
              <li>• The short URL might have expired</li>
              <li>• It could have been deactivated</li>
              <li>• You might have mistyped the URL</li>
              <li>• The link never existed</li>
            </ul>
          </div>

          <div className="space-y-3">
            <Link href="/">
              <Button className="w-full">
                <Home className="mr-2 h-4 w-4" />
                Go Back Home
              </Button>
            </Link>

            <Button variant="outline" className="w-full" onClick={() => window.history.back()}>
              Go Back
            </Button>
          </div>

          <p className="mt-6 text-xs text-gray-500">
            Need help? Contact support or create a new short URL.
          </p>
        </div>
      </div>
    </div>
  );
}
