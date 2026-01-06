'use client';

import { Button } from '@/components/ui/button';
import type { LinkSummary } from '@/lib/db/links-queries';
import type { PaginationResult } from '@/lib/utils/pagination';
import { Download, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LinkList } from './LinkList';
import { SearchBar } from './SearchBar';
import { SortOptions } from './SortOptions';

interface LinkManagementDashboardProps {
  initialData: PaginationResult<LinkSummary>;
}

export function LinkManagementDashboard({ initialData }: LinkManagementDashboardProps) {
  const [links, setLinks] = useState(initialData.items);
  const [nextCursor, setNextCursor] = useState(initialData.nextCursor);
  const [hasMore, setHasMore] = useState(initialData.hasMore);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setIsLoading(true);

    try {
      const response = await fetch(`/api/links/search?q=${encodeURIComponent(query)}&limit=20`);
      const data = await response.json();

      setLinks(data.items);
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSort = async (sort: string, order: 'asc' | 'desc') => {
    setSortBy(sort);
    setSortOrder(order);
    setIsLoading(true);

    try {
      const url = searchQuery
        ? `/api/links/search?q=${encodeURIComponent(searchQuery)}&sort=${sort}&order=${order}&limit=20`
        : `/api/links?sort=${sort}&order=${order}&limit=20`;

      const response = await fetch(url);
      const data = await response.json();

      setLinks(data.items);
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error('Sort failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (!nextCursor || isLoading) return;

    setIsLoading(true);

    try {
      const url = searchQuery
        ? `/api/links/search?q=${encodeURIComponent(searchQuery)}&cursor=${encodeURIComponent(nextCursor)}&limit=20`
        : `/api/links?cursor=${encodeURIComponent(nextCursor)}&limit=20`;

      const response = await fetch(url);
      const data = await response.json();

      setLinks((prev) => [...prev, ...data.items]);
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error('Load more failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLinkUpdate = (updatedLink: LinkSummary) => {
    setLinks((prev) => prev.map((link) => (link.id === updatedLink.id ? updatedLink : link)));
  };

  const handleLinkDelete = (deletedLinkId: string) => {
    setLinks((prev) => prev.filter((link) => link.id !== deletedLinkId));
  };

  const refreshLinks = async () => {
    setIsLoading(true);
    
    try {
      const url = searchQuery
        ? `/api/links/search?q=${encodeURIComponent(searchQuery)}&sort=${sortBy}&order=${sortOrder}&limit=20`
        : `/api/links?sort=${sortBy}&order=${sortOrder}&limit=20`;

      const response = await fetch(url);
      const data = await response.json();

      setLinks(data.items);
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh data when window gains focus (user might have created a link in another tab)
  useEffect(() => {
    const handleFocus = () => {
      refreshLinks();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [searchQuery, sortBy, sortOrder]);

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-4 sm:flex-row">
          <SearchBar onSearch={handleSearch} isLoading={isLoading} />
          <SortOptions sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={refreshLinks} disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Create Link
          </Button>
        </div>
      </div>

      {/* Links list */}
      <LinkList links={links} onLinkUpdate={handleLinkUpdate} onLinkDelete={handleLinkDelete} />

      {/* Load more button */}
      {hasMore && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="min-w-32"
          >
            {isLoading ? 'Loading...' : 'Load More'}
          </Button>
        </div>
      )}

      {/* Empty state */}
      {links.length === 0 && !isLoading && (
        <div className="py-12 text-center">
          <div className="mb-4 text-gray-400">
            <svg
              className="mx-auto h-12 w-12"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">No links found</h3>
          <p className="mb-4 text-gray-500">
            {searchQuery
              ? 'Try adjusting your search terms'
              : 'Get started by creating your first short link'}
          </p>
          {!searchQuery && (
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Link
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
