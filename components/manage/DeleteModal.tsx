'use client';

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { LinkSummary } from '@/lib/db/links-queries';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

interface DeleteModalProps {
  link: LinkSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (linkId: string) => Promise<void>;
}

export function DeleteModal({ link, isOpen, onClose, onConfirm }: DeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    if (!link) return;
    
    setIsDeleting(true);
    try {
      await onConfirm(link.id);
      onClose();
    } catch (error) {
      console.error('Failed to delete link:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-red-500" />
            Delete Link
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete the link <strong>{link?.shortCode}</strong>?
            {link?.title && (
              <>
                <br />
                <span className="text-sm text-gray-600">{link.title}</span>
              </>
            )}
            <br />
            <br />
            This action will:
            <ul className="mt-2 list-disc list-inside text-sm">
              <li>Immediately deactivate the link</li>
              <li>Stop all redirects</li>
              <li>Keep analytics data for 30 days</li>
              <li>Allow restoration within 24 hours</li>
            </ul>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            {isDeleting ? 'Deleting...' : 'Delete Link'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface DeleteButtonProps {
  link: LinkSummary;
  onDelete: (linkId: string) => Promise<void>;
}

export function DeleteButton({ link, onDelete }: DeleteButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="text-red-600 hover:text-red-700 hover:bg-red-50"
      >
        <Trash2 className="h-4 w-4 mr-1" />
        Delete
      </Button>
      
      <DeleteModal
        link={link}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={onDelete}
      />
    </>
  );
}
