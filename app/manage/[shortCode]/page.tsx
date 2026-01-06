import { LinkService } from '@/lib/services/link-service';
import { notFound } from 'next/navigation';
import { LinkDetailClient } from './LinkDetailClient';

interface PageProps {
  params: {
    shortCode: string;
  };
}

export default async function LinkDetailPage({ params }: PageProps) {
  const { shortCode } = params;

  try {
    const link = await LinkService.getLink(shortCode);

    if (!link) {
      notFound();
    }

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <LinkDetailClient link={link} />
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error loading link details:', error);
    throw error;
  }
}
