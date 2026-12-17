import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { RauthKlipsView } from '../components/RauthKlipsView';
import { ThemeConfig } from '../types';

interface ShortsPageProps {
  config: ThemeConfig;
  onSelectCategory: (cat: string) => void;
}

export const ShortsPage: React.FC<ShortsPageProps> = ({ config, onSelectCategory }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialShortId = searchParams.get('id') || undefined;

  return (
    <RauthKlipsView
      config={config}
      initialShortId={initialShortId}
      onSelectPost={(post) => navigate(`/watch/${post.id}`)}
      onSelectCategory={(cat) => {
        onSelectCategory(cat);
        navigate('/');
      }}
    />
  );
};
