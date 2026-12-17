import React from 'react';
import { useNavigate } from 'react-router-dom';
import { InstagramExploreView } from '../components/InstagramExploreView';
import { ThemeConfig } from '../types';

interface ExplorePageProps {
  config: ThemeConfig;
}

export const ExplorePage: React.FC<ExplorePageProps> = ({ config }) => {
  const navigate = useNavigate();

  return (
    <InstagramExploreView
      config={config}
      onOpenShorts={() => navigate('/shorts')}
    />
  );
};
