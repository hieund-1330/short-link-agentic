'use client';

import { LinkDetail } from '@/components/manage/LinkDetail';
import type { LinkDetail as LinkDetailType } from '@/lib/db/links-queries';
import { useRouter } from 'next/navigation';
import { deleteLink, toggleLinkActive } from './actions';

interface LinkDetailClientProps {
  link: LinkDetailType;
}

export function LinkDetailClient({ link }: LinkDetailClientProps) {
  const router = useRouter();

  const handleBack = () => {
    router.push('/manage');
  };

  const handleToggleActive = async (linkId: string, isActive: boolean) => {
    try {
      await toggleLinkActive(linkId, isActive);
    } catch (error) {
      console.error('Failed to toggle link status:', error);
      throw error;
    }
  };

  const handleDelete = async (linkId: string) => {
    try {
      await deleteLink(linkId, link.shortCode);
    } catch (error) {
      console.error('Failed to delete link:', error);
      if (error instanceof Error && !error.message.includes('NEXT_REDIRECT')) {
        throw error;
      }
    }
  };

  return (
    <LinkDetail
      link={link}
      onBack={handleBack}
      onToggleActive={handleToggleActive}
      onDelete={handleDelete}
    />
  );
}
