'use server';

import { LinkService } from '@/lib/services/link-service';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function toggleLinkActive(linkId: string, isActive: boolean) {
  try {
    await LinkService.updateLinkStatus(linkId, isActive);
    revalidatePath('/manage');
    revalidatePath(`/manage/${linkId}`);

    return { success: true };
  } catch (error) {
    console.error('Failed to toggle link status:', error);
    throw new Error('Failed to update link status');
  }
}

export async function deleteLink(linkId: string, shortCode: string) {
  try {
    await LinkService.deleteLink(linkId);
    revalidatePath('/manage');
    redirect('/manage');
  } catch (error) {
    console.error('Failed to delete link:', error);
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error;
    }
    throw new Error('Failed to delete link');
  }
}
