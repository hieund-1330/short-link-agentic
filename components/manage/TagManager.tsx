'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { LinkSummary } from '@/lib/db/links-queries';
import { Tag, X } from 'lucide-react';
import { useState } from 'react';

interface TagManagerProps {
  link: LinkSummary;
  onUpdateTags: (linkId: string, tags: string) => Promise<void>;
}

export function TagManager({ link, onUpdateTags }: TagManagerProps) {
  const [tags, setTags] = useState<string[]>(() => {
    return link.tags ? link.tags.split(',').filter(tag => tag.trim()) : [];
  });
  const [newTag, setNewTag] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const addTag = () => {
    const trimmedTag = newTag.trim().toLowerCase();
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 10) {
      const updatedTags = [...tags, trimmedTag];
      setTags(updatedTags);
      setNewTag('');
      saveTags(updatedTags);
    }
  };

  const removeTag = (tagToRemove: string) => {
    const updatedTags = tags.filter(tag => tag !== tagToRemove);
    setTags(updatedTags);
    saveTags(updatedTags);
  };

  const saveTags = async (tagsToSave: string[]) => {
    setIsUpdating(true);
    try {
      await onUpdateTags(link.id, tagsToSave.join(','));
    } catch (error) {
      console.error('Failed to update tags:', error);
      // Revert tags on error
      setTags(link.tags ? link.tags.split(',').filter(tag => tag.trim()) : []);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  const getTagColor = (index: number) => {
    const colors = [
      'bg-blue-100 text-blue-800',
      'bg-green-100 text-green-800',
      'bg-yellow-100 text-yellow-800',
      'bg-purple-100 text-purple-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800',
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">Tags</span>
        <span className="text-xs text-gray-500">({tags.length}/10)</span>
      </div>

      {/* Current Tags */}
      <div className="flex flex-wrap gap-2">
        {tags.map((tag, index) => (
          <span
            key={tag}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getTagColor(index)}`}
          >
            {tag}
            <button
              onClick={() => removeTag(tag)}
              className="hover:opacity-70 transition-opacity"
              disabled={isUpdating}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      {/* Add New Tag */}
      {tags.length < 10 && (
        <div className="flex gap-2">
          <Input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Add a tag..."
            className="flex-1"
            disabled={isUpdating}
            maxLength={20}
          />
          <Button
            onClick={addTag}
            disabled={!newTag.trim() || isUpdating}
            size="sm"
          >
            Add
          </Button>
        </div>
      )}

      {/* Tag Suggestions */}
      {tags.length === 0 && (
        <div className="text-xs text-gray-500">
          Suggested tags: marketing, social, blog, portfolio, business, personal
        </div>
      )}

      {/* Loading State */}
      {isUpdating && (
        <div className="text-xs text-blue-600 flex items-center gap-1">
          <div className="h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
          Updating tags...
        </div>
      )}
    </div>
  );
}

interface TagFilterProps {
  availableTags: string[];
  selectedTags: Set<string>;
  onTagSelectionChange: (selectedTags: Set<string>) => void;
}

export function TagFilter({ availableTags, selectedTags, onTagSelectionChange }: TagFilterProps) {
  const handleTagToggle = (tag: string) => {
    const newSelected = new Set(selectedTags);
    if (newSelected.has(tag)) {
      newSelected.delete(tag);
    } else {
      newSelected.add(tag);
    }
    onTagSelectionChange(newSelected);
  };

  const clearAll = () => {
    onTagSelectionChange(new Set());
  };

  if (availableTags.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500 text-sm">
        No tags available. Add tags to links to enable filtering.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">Filter by Tags</span>
        {selectedTags.size > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAll}
            className="text-xs text-gray-500 hover:text-gray-700"
          >
            Clear all
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {availableTags.map((tag, index) => {
          const isSelected = selectedTags.has(tag);
          const colors = [
            'bg-blue-100 text-blue-800 hover:bg-blue-200',
            'bg-green-100 text-green-800 hover:bg-green-200',
            'bg-yellow-100 text-yellow-800 hover:bg-yellow-200',
            'bg-purple-100 text-purple-800 hover:bg-purple-200',
            'bg-pink-100 text-pink-800 hover:bg-pink-200',
            'bg-indigo-100 text-indigo-800 hover:bg-indigo-200',
          ];
          
          return (
            <button
              key={tag}
              onClick={() => handleTagToggle(tag)}
              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                isSelected
                  ? colors[index % colors.length].replace('hover:', 'ring-2 ring-offset-2 ring-')
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tag}
              {isSelected && <span className="ml-1">✓</span>}
            </button>
          );
        })}
      </div>

      {selectedTags.size > 0 && (
        <div className="text-xs text-gray-500">
          {selectedTags.size} tag{selectedTags.size > 1 ? 's' : ''} selected
        </div>
      )}
    </div>
  );
}
