'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { LinkSummary } from '@/lib/db/links-queries';
import { formatDistanceToNow } from 'date-fns';
import {
  BarChart3,
  Copy,
  ExternalLink,
  Eye,
  MoreVertical,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface LinkCardProps {
  link: LinkSummary;
  onUpdate: (link: LinkSummary) => void;
  onDelete: (linkId: string) => void;
}

export function LinkCard({ link, onUpdate, onDelete }: LinkCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const handleCopy = async () => {
    const fullUrl = `${window.location.origin}/${link.shortCode}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success('Link copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleVisit = () => {
    window.open(`/${link.shortCode}`, '_blank');
  };

  const handleViewDetails = () => {
    window.open(`/manage/${link.shortCode}`, '_blank');
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/links/${link.shortCode}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Link scheduled for deletion');
        onDelete(link.id);
        setShowDeleteDialog(false);
      } else {
        toast.error('Failed to delete link');
      }
    } catch (error) {
      toast.error('Failed to delete link');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActive = async () => {
    setIsToggling(true);
    try {
      const response = await fetch(`/api/links/${link.shortCode}/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ active: !link.isActive }),
      });

      if (response.ok) {
        const updatedLink = await response.json();
        onUpdate(updatedLink);
        toast.success(`Link ${updatedLink.isActive ? 'activated' : 'deactivated'}`);
      } else {
        toast.error('Failed to update link status');
      }
    } catch (error) {
      toast.error('Failed to update link status');
    } finally {
      setIsToggling(false);
    }
  };

  const getActivityColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'recent':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTags = (tags: string | null) => {
    if (!tags) return [];
    return tags
      .split(',')
      .filter((tag) => tag.trim())
      .slice(0, 3);
  };

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="mb-1 truncate text-lg font-medium text-gray-900">
              {link.title || link.shortCode}
            </h3>
            <p className="mb-2 truncate text-sm text-gray-500">{link.originalUrl}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-gray-100 px-2 py-1 font-mono text-xs">
                /{link.shortCode}
              </span>
              {formatTags(link.tags).map((tag, index) => (
                <span key={index} className="rounded bg-blue-100 px-2 py-1 text-xs text-blue-800">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Actions Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="ml-4">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={handleViewDetails}>
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleVisit}>
                <ExternalLink className="mr-2 h-4 w-4" />
                Visit Link
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopy}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Link
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => window.open(`/analytics/${link.shortCode}`, '_blank')}
              >
                <BarChart3 className="mr-2 h-4 w-4" />
                Analytics
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleToggleActive} disabled={isToggling}>
                {link.isActive ? (
                  <ToggleLeft className="mr-2 h-4 w-4" />
                ) : (
                  <ToggleRight className="mr-2 h-4 w-4" />
                )}
                {link.isActive ? 'Deactivate' : 'Activate'}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setShowDeleteDialog(true)}
                className="text-red-600 focus:text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6 text-sm text-gray-500">
            <div className="flex items-center">
              <span className="font-medium text-gray-900">{link.totalClicks}</span>
              <span className="ml-1">clicks</span>
            </div>
            <div className="flex items-center">
              <span className="font-medium text-gray-900">{link.uniqueClicks}</span>
              <span className="ml-1">unique</span>
            </div>
            <div>Created {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}</div>
          </div>

          {/* Status Badges */}
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                link.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}
            >
              {link.isActive ? 'Active' : 'Inactive'}
            </span>
            <span
              className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getActivityColor(link.activityStatus)}`}
            >
              {link.activityStatus}
            </span>
          </div>
        </div>

        {/* Last clicked info */}
        {link.lastClickedAt && (
          <div className="mt-3 text-xs text-gray-500">
            Last clicked {formatDistanceToNow(new Date(link.lastClickedAt), { addSuffix: true })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Link</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{link.title || link.shortCode}"? The link will be
              scheduled for permanent deletion in 24 hours. You can restore it within this period.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
