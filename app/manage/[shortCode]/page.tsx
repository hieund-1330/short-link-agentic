import { LinkDetail } from '@/components/manage/LinkDetail';
import { LinkService } from '@/lib/services/link-service';
import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';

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

    // Server actions for link management
    async function toggleLinkActive(linkId: string, isActive: boolean) {
      'use server';
      
      try {
        await LinkService.updateLinkStatus(linkId, isActive);
        // Use revalidatePath instead of redirect for better UX
        revalidatePath(`/manage/${shortCode}`);
        revalidatePath('/manage');
      } catch (error) {
        console.error('Failed to toggle link status:', error);
        // Don't throw error for redirect issues
        if (error instanceof Error && !error.message.includes('NEXT_REDIRECT')) {
          throw error;
        }
      }
    }

    async function deleteLink(linkId: string) {
      'use server';
      
      try {
        await LinkService.deleteLink(linkId);
        revalidatePath('/manage');
        redirect('/manage');
      } catch (error) {
        console.error('Failed to delete link:', error);
        // Don't throw error for redirect issues
        if (error instanceof Error && !error.message.includes('NEXT_REDIRECT')) {
          throw error;
        }
      }
    }

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <LinkDetail
            link={link}
            onBack={() => redirect('/manage')}
            onToggleActive={toggleLinkActive}
            onDelete={deleteLink}
          />
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error loading link details:', error);
    throw error;
  }
}
