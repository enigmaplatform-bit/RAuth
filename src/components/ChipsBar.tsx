import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { CHIP_CATEGORIES } from '../data/categories';
import { ThemeConfig } from '../types';

interface ChipsBarProps {
  config: ThemeConfig;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onAddCustomFeed: () => void;
}

export const ChipsBar: React.FC<ChipsBarProps> = ({
  config,
  selectedCategory,
  onSelectCategory,
  onAddCustomFeed
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDark = config.themeMode === 'dark';

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -250 : 250;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div
      id="yt-chips-container"
      className={`sticky top-14 z-30 flex items-center gap-3 py-3 px-3 md:px-6 transition-colors border-b ${
        isDark ? 'bg-[#0f0f0f] border-[#2a2a2a]' : 'bg-[#f9f9f9] border-gray-200'
      }`}
    >
      {/* "Add custom feed" button as shown in screenshot */}
      <button
        id="btn-add-custom-feed"
        onClick={onAddCustomFeed}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium shrink-0 transition-colors ${
          isDark
            ? 'bg-[#272727] hover:bg-[#3f3f3f] text-white'
            : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
        }`}
        title="Add a custom category or Rauth playlist feed"
      >
        <Plus className="w-4 h-4" />
        <span>Your custom feed</span>
      </button>

      {/* Left Scroll Chevron */}
      <button
        onClick={() => handleScroll('left')}
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          isDark ? 'hover:bg-[#272727] text-white' : 'hover:bg-gray-200 text-gray-800'
        }`}
        title="Scroll left"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Scrollable Chips List */}
      <div
        ref={scrollContainerRef}
        className="flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {CHIP_CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              id={`chip-${category.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
              onClick={() => onSelectCategory(category)}
              className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-white text-black font-medium'
                  : isDark
                  ? 'bg-[#272727] text-white hover:bg-[#3f3f3f]'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Right Scroll Chevron */}
      <button
        onClick={() => handleScroll('right')}
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          isDark ? 'hover:bg-[#272727] text-white' : 'hover:bg-gray-200 text-gray-800'
        }`}
        title="Scroll right"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};
