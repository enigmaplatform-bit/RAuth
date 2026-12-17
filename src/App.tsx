import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal';
import { CreatePostModal } from './components/CreatePostModal';
import { UploadVideoModal } from './components/UploadVideoModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { HomeFeedPage } from './pages/HomeFeedPage';
import { WatchPage } from './pages/WatchPage';
import { BattlesPage } from './pages/BattlesPage';
import { StreamsPage } from './pages/StreamsPage';
import { ShortsPage } from './pages/ShortsPage';
import { ExplorePage } from './pages/ExplorePage';
import { ArticlesPage } from './pages/ArticlesPage';
import { PlatformInfoPage } from './pages/PlatformInfoPage';
import { LibrarySectionPage } from './pages/LibrarySectionPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ChannelPage } from './pages/ChannelPage';
import { StudioPage } from './pages/StudioPage';
import { StudioUploadPage } from './pages/studio/StudioUploadPage';
import { StudioGoLivePage } from './pages/studio/StudioGoLivePage';
import { StudioPostPage } from './pages/studio/StudioPostPage';
import { StudioBattlePage } from './pages/studio/StudioBattlePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { UpdatePasswordPage } from './pages/UpdatePasswordPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MessagesPage } from './pages/MessagesPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SearchPage } from './pages/SearchPage';
import { HashtagPage } from './pages/HashtagPage';
import { AdminPage } from './pages/AdminPage';
import { ReportModal } from './components/ReportModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { AgeGatePromptModal } from './components/AgeGatePromptModal';
import { useAuthStore, consumePostAuthRedirect } from './stores/useAuthStore';
import { ThemeConfig, VideoPost } from './types';
import { addPost } from './data/api';

const DEFAULT_CONFIG: ThemeConfig = {
  appName: 'Rauth',
  appDescription: 'Rauth — Next-Gen Video, Live Streaming & Social Arena Platform',
  themeMode: 'dark',
  accentColor: '#FF6A39',
  gridColumns: 3,
  showSubscriptions: true,
  showComments: true,
  enableMonetization: true,
  creatorRevSharePercent: 70,
  enableLiveGifting: true,
  channelName: 'Code With Antonio',
  channelHandle: '@codewithantonio',
  enableVideoModal: true,
  sidebarCollapsed: false
};

export default function App() {
  const navigate = useNavigate();
  const [config, setConfig] = useState<ThemeConfig>(DEFAULT_CONFIG);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Initialize Auth session on app load
  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  // Restore exact route after OAuth redirects that land on /
  useEffect(() => {
    if (isAuthenticated && location.pathname !== '/update-password') {
      const target = consumePostAuthRedirect();
      if (target && target !== `${location.pathname}${location.search}`) {
        navigate(target, { replace: true });
      }
    }
  }, [isAuthenticated, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (location.pathname === '/setting' || location.pathname === '/settings') {
      setIsCustomizerOpen(true);
    }
  }, [location.pathname]);

  const requireAuthForAction = (action: () => void) => {
    if (!useAuthStore.getState().isAuthenticated) {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return;
    }
    action();
  };

  const isDark = config.themeMode === 'dark';

  const handleUpdateConfig = (newConfig: Partial<ThemeConfig>) => {
    setConfig((prev) => ({ ...prev, ...newConfig }));
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const handleAddPost = async (newPost: VideoPost) => {
    const saved = await addPost(newPost);
    setSelectedCategory('All');
    navigate(`/watch/${saved.id}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/');
    }
  };

  return (
    <div
      className={`min-h-screen font-sans transition-colors duration-200 ${
        isDark ? 'bg-[#0f0f0f] text-white' : 'bg-[#f9f9f9] text-gray-900'
      }`}
    >
      {/* Main Top App Header */}
      <Header
        config={config}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onOpenUploadModal={() => requireAuthForAction(() => setIsUploadModalOpen(true))}
        onOpenCreateModal={() => requireAuthForAction(() => setIsCreateModalOpen(true))}
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
        onOpenAiModal={() => setIsAiModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
      />

      {/* Main App Layout Shell */}
      <div className="flex pt-14">
        {/* Navigation Sidebar */}
        <Sidebar
          config={config}
          isOpen={isSidebarOpen}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
          }}
          onOpenCustomizer={() => setIsCustomizerOpen(true)}
          onOpenAiModal={() => setIsAiModalOpen(true)}
        />

        {/* Dynamic Route Content Area */}
        <main
          className={`flex-1 transition-all duration-200 ${
            isSidebarOpen ? 'md:ml-60' : 'md:ml-18'
          } min-w-0`}
        >
          <Routes>
            <Route
              path="/"
              element={
                <HomeFeedPage
                  config={config}
                  searchQuery={searchQuery}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  onOpenCreateModal={() => requireAuthForAction(() => setIsCreateModalOpen(true))}
                />
              }
            />
            <Route
              path="/feed"
              element={
                <HomeFeedPage
                  config={config}
                  searchQuery={searchQuery}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  onOpenCreateModal={() => requireAuthForAction(() => setIsCreateModalOpen(true))}
                />
              }
            />
            <Route path="/watch/:id" element={<WatchPage config={config} />} />
            <Route path="/video/:id" element={<WatchPage config={config} />} />
            <Route path="/battles" element={<BattlesPage config={config} />} />
            <Route path="/battle/:id" element={<BattlesPage config={config} />} />
            <Route path="/streams" element={<StreamsPage config={config} />} />
            <Route path="/stream/:id" element={<StreamsPage config={config} />} />
            <Route path="/lives" element={<StreamsPage config={config} />} />
            <Route
              path="/shorts"
              element={<ShortsPage config={config} onSelectCategory={setSelectedCategory} />}
            />
            <Route
              path="/for-me"
              element={<ShortsPage config={config} onSelectCategory={setSelectedCategory} />}
            />
            <Route path="/explore" element={<ExplorePage config={config} />} />
            <Route path="/articles" element={<ArticlesPage config={config} />} />
            <Route path="/articles/:slug" element={<ArticlesPage config={config} />} />
            <Route path="/read" element={<ArticlesPage config={config} />} />
            <Route path="/info" element={<PlatformInfoPage config={config} />} />
            <Route path="/info/:topic" element={<PlatformInfoPage config={config} />} />
            <Route path="/library/:section" element={<LibrarySectionPage config={config} />} />
            {/* Public Creator Channel Page */}
            <Route path="/channel/:handle" element={<ChannelPage />} />
            {/* Creator Studio Dashboard & Sub-routes (Protected) */}
            <Route path="/studio" element={<ProtectedRoute><StudioPage /></ProtectedRoute>} />
            <Route path="/studio/upload" element={<ProtectedRoute><StudioUploadPage /></ProtectedRoute>} />
            <Route path="/studio/go-live" element={<ProtectedRoute><StudioGoLivePage /></ProtectedRoute>} />
            <Route path="/studio/post" element={<ProtectedRoute><StudioPostPage /></ProtectedRoute>} />
            <Route path="/studio/battle" element={<ProtectedRoute><StudioBattlePage /></ProtectedRoute>} />

            {/* Authentication & Social Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/update-password" element={<UpdatePasswordPage />} />
            <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
            <Route path="/bookmarks" element={<ProtectedRoute><BookmarksPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/search" element={<SearchPage config={config} />} />
            <Route path="/hashtag/:tag" element={<HashtagPage />} />
            <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
            <Route path="/setting" element={<div />} />
            <Route path="/settings" element={<div />} />
            <Route path="*" element={<NotFoundPage config={config} />} />
          </Routes>
        </main>
      </div>

      {/* Platform Privacy & Settings Modal (matching user screenshots) */}
      <ThemeCustomizerModal
        config={config}
        isOpen={isCustomizerOpen}
        onClose={() => {
          setIsCustomizerOpen(false);
          if (location.pathname === '/setting' || location.pathname === '/settings') {
            navigate(-1);
          }
        }}
        onUpdateConfig={handleUpdateConfig}
        onResetDefaults={handleResetDefaults}
      />

      {/* Upload Video Modal */}
      <UploadVideoModal
        config={config}
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onAddPost={handleAddPost}
      />

      {/* Create Post / Link Modal */}
      <CreatePostModal
        config={config}
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onAddPost={handleAddPost}
      />

      {/* Gemini Powered Rauth AI Assistant Modal */}
      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        config={config}
      />

      {/* Global Trust & Safety UI */}
      <ReportModal />
      <CookieConsentBanner />
      <AgeGatePromptModal />
    </div>
  );
}
