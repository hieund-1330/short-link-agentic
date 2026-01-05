'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { LinkDetail } from '@/lib/db/links-queries';
import { ArrowLeft, Calendar, Copy, ExternalLink, Eye, MousePointer, Users } from 'lucide-react';
import { useState } from 'react';

interface LinkDetailProps {
  link: LinkDetail;
  onBack: () => void;
  onToggleActive: (linkId: string, isActive: boolean) => Promise<void>;
  onDelete: (linkId: string) => Promise<void>;
}

export function LinkDetail({ link, onBack, onToggleActive, onDelete }: LinkDetailProps) {
  const [copied, setCopied] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentLink, setCurrentLink] = useState(link);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleToggleActive = async () => {
    setIsUpdating(true);
    try {
      await onToggleActive(currentLink.id, !currentLink.isActive);
      // Update local state immediately for better UX
      setCurrentLink(prev => ({
        ...prev,
        isActive: !prev.isActive,
        updatedAt: new Date()
      }));
    } catch (error) {
      console.error('Failed to update link status:', error);
      // Don't show error to user since redirect might happen
    } finally {
      setIsUpdating(false);
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'Never';
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const shortUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/${currentLink.shortCode}`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack} className="p-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Link Details</h1>
            <p className="text-gray-600">/{currentLink.shortCode}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={currentLink.isActive ? "destructive" : "default"}
            onClick={handleToggleActive}
            disabled={isUpdating}
          >
            {isUpdating ? (
              <>
                <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Updating...
              </>
            ) : (
              <>
                {currentLink.isActive ? 'Deactivate' : 'Activate'}
              </>
            )}
          </Button>
          <Button variant="outline" onClick={() => onDelete(currentLink.id)} className="text-red-600">
            Delete
          </Button>
        </div>
      </div>

      {/* Link Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            Link Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Short URL</label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="text"
                value={shortUrl}
                readOnly
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(shortUrl)}
              >
                {copied ? 'Copied!' : <Copy className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(shortUrl, '_blank')}
              >
                Visit
              </Button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Original URL</label>
            <div className="mt-1 p-3 bg-gray-50 rounded-md break-all">
              <a
                href={currentLink.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800"
              >
                {currentLink.originalUrl}
              </a>
            </div>
          </div>

          {currentLink.title && (
            <div>
              <label className="text-sm font-medium text-gray-700">Title</label>
              <p className="mt-1 text-gray-900">{currentLink.title}</p>
            </div>
          )}

          {currentLink.description && (
            <div>
              <label className="text-sm font-medium text-gray-700">Description</label>
              <p className="mt-1 text-gray-900">{currentLink.description}</p>
            </div>
          )}

          {currentLink.tags && (
            <div>
              <label className="text-sm font-medium text-gray-700">Tags</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {currentLink.tags.split(',').map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    {tag.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Status</label>
              <div className="mt-1">
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    currentLink.isActive
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {currentLink.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Activity</label>
              <div className="mt-1">
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    currentLink.activityStatus === 'active'
                      ? 'bg-green-100 text-green-800'
                      : currentLink.activityStatus === 'recent'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {currentLink.activityStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Created
              </label>
              <p className="mt-1 text-sm text-gray-900">{formatDate(currentLink.createdAt)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                <Eye className="h-4 w-4" />
                Last Clicked
              </label>
              <p className="mt-1 text-sm text-gray-900">{formatDate(currentLink.lastClickedAt)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Expires</label>
              <p className="mt-1 text-sm text-gray-900">{formatDate(currentLink.expiresAt)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Card */}
      {currentLink.analytics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MousePointer className="h-5 w-5" />
              Analytics Summary
            </CardTitle>
            <CardDescription>
              Click performance and user engagement metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {currentLink.analytics.summary.totalClicks}
                </div>
                <div className="text-sm text-gray-600">Total Clicks</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {currentLink.analytics.summary.uniqueClicks}
                </div>
                <div className="text-sm text-gray-600">Unique Clicks</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {currentLink.analytics.summary.averageClicksPerDay.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600">Avg/Day</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {currentLink.analytics.summary.peakDay}
                </div>
                <div className="text-sm text-gray-600">Peak Day</div>
              </div>
            </div>

            {/* Device Breakdown */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-1">
                <Users className="h-4 w-4" />
                Device Breakdown
              </h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    {currentLink.analytics.deviceBreakdown.mobile}
                  </div>
                  <div className="text-sm text-gray-600">Mobile</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    {currentLink.analytics.deviceBreakdown.desktop}
                  </div>
                  <div className="text-sm text-gray-600">Desktop</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    {currentLink.analytics.deviceBreakdown.tablet}
                  </div>
                  <div className="text-sm text-gray-600">Tablet</div>
                </div>
              </div>
            </div>

            {/* Time Series - Simple visualization */}
            {currentLink.analytics?.timeSeries && currentLink.analytics.timeSeries.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">Recent Activity</h4>
                <div className="space-y-2">
                  {currentLink.analytics.timeSeries.slice(-7).map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">{item.date}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${Math.min((item.clicks / Math.max(...currentLink.analytics!.timeSeries.map(d => d.clicks))) * 100, 100)}%`
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900 w-8 text-right">
                          {item.clicks}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
