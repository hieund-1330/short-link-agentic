'use client';

import { Button } from '@/components/ui/button';
import type { LinkSummary } from '@/lib/db/links-queries';
import { Download, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface BulkActionsProps {
  links: LinkSummary[];
  selectedLinks: Set<string>;
  onSelectionChange: (selectedIds: Set<string>) => void;
  onDeleteSelected: (linkIds: string[]) => Promise<void>;
  onToggleSelected: (linkIds: string[], isActive: boolean) => Promise<void>;
  onExportSelected: (linkIds: string[]) => Promise<void>;
}

export function BulkActions({
  links,
  selectedLinks,
  onSelectionChange,
  onDeleteSelected,
  onToggleSelected,
  onExportSelected
}: BulkActionsProps) {
  const [isIndeterminate, setIsIndeterminate] = useState(false);
  const [selectAll, setSelectAll] = useState(false);

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      const allIds = new Set(links.map(link => link.id));
      onSelectionChange(allIds);
    } else {
      onSelectionChange(new Set());
    }
    setIsIndeterminate(false);
  };

  const handleSelectOne = (linkId: string, checked: boolean) => {
    const newSelected = new Set(selectedLinks);
    if (checked) {
      newSelected.add(linkId);
    } else {
      newSelected.delete(linkId);
    }
    onSelectionChange(newSelected);

    // Update select all state
    if (newSelected.size === 0) {
      setSelectAll(false);
      setIsIndeterminate(false);
    } else if (newSelected.size === links.length) {
      setSelectAll(true);
      setIsIndeterminate(false);
    } else {
      setSelectAll(false);
      setIsIndeterminate(true);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedLinks.size === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedLinks.size} link(s)?`)) {
      await onDeleteSelected(Array.from(selectedLinks));
      onSelectionChange(new Set());
      setSelectAll(false);
      setIsIndeterminate(false);
    }
  };

  const handleBulkActivate = async (isActive: boolean) => {
    if (selectedLinks.size === 0) return;
    
    await onToggleSelected(Array.from(selectedLinks), isActive);
    onSelectionChange(new Set());
    setSelectAll(false);
    setIsIndeterminate(false);
  };

  const handleBulkExport = async () => {
    if (selectedLinks.size === 0) return;
    
    await onExportSelected(Array.from(selectedLinks));
  };

  const selectedCount = selectedLinks.size;
  const hasSelection = selectedCount > 0;

  return (
    <div className="space-y-4">
      {/* Selection Controls */}
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border">
        <div className="flex items-center space-x-4">
          <input
            type="checkbox"
            checked={selectAll}
            ref={(ref: HTMLInputElement | null) => {
              if (ref) {
                ref.indeterminate = isIndeterminate;
              }
            }}
            onChange={(e) => handleSelectAll(e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <span className="text-sm font-medium text-gray-700">
            {hasSelection ? `${selectedCount} selected` : 'Select all'}
          </span>
        </div>

        {/* Bulk Action Buttons */}
        {hasSelection && (
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkActivate(true)}
              className="text-green-600 hover:text-green-700"
            >
              <ToggleRight className="h-4 w-4 mr-1" />
              Activate ({selectedCount})
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkActivate(false)}
              className="text-orange-600 hover:text-orange-700"
            >
              <ToggleLeft className="h-4 w-4 mr-1" />
              Deactivate ({selectedCount})
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkExport}
            >
              <Download className="h-4 w-4 mr-1" />
              Export ({selectedCount})
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkDelete}
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete ({selectedCount})
            </Button>
          </div>
        )}
      </div>

      {/* Individual Link Selection */}
      <div className="divide-y divide-gray-200">
        {links.map((link) => (
          <div key={link.id} className="flex items-center p-4 hover:bg-gray-50">
            <input
              type="checkbox"
              checked={selectedLinks.has(link.id)}
              onChange={(e) => handleSelectOne(link.id, e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-4"
            />
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {link.title || link.shortCode}
                  </p>
                  <p className="text-sm text-gray-500 truncate">
                    {link.originalUrl}
                  </p>
                </div>
                
                <div className="flex items-center space-x-4 ml-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{link.totalClicks}</p>
                    <p className="text-xs text-gray-500">clicks</p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        link.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {link.isActive ? 'Active' : 'Inactive'}
                    </span>
                    
                    <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                      /{link.shortCode}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {links.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No links available for bulk operations.</p>
        </div>
      )}
    </div>
  );
}
