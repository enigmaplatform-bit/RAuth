import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Film,
  CheckCircle2,
  Image as ImageIcon,
  Globe,
  EyeOff,
  Lock,
  Calendar,
  Loader2,
  AlertCircle,
  Link2,
  ChevronDown,
  ChevronUp,
  Plus,
  Check,
  Copy,
  Users,
  MapPin,
  Sparkles,
  Subtitles,
  Video,
  ShieldCheck,
  Tag
} from 'lucide-react';
import { VideoPost, ThemeConfig } from '../types';
import { useAuthStore } from '../stores/useAuthStore';
import { getPosts } from '../data/api';

interface UploadVideoModalProps {
  config: ThemeConfig;
  isOpen: boolean;
  onClose: () => void;
  onAddPost: (post: VideoPost) => void;
}

type WizardStep = 'details' | 'elements' | 'checks' | 'visibility';

const VIDEO_CATEGORIES = [
  'Autos & Vehicles',
  'Comedy',
  'Education',
  'Entertainment',
  'Film & Animation',
  'Gaming',
  'Howto & Style',
  'Music',
  'News & Politics',
  'Nonprofits & Activism',
  'People & Blogs',
  'Pets & Animals',
  'Science & Technology',
  'Sports',
  'Travel & Events'
];

const VIDEO_LANGUAGES = [
  'Not applicable',
  'English',
  'English (United States)',
  'English (United Kingdom)',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Japanese',
  'Korean',
  'Arabic',
  'Hindi'
];

const CAPTION_CERTIFICATIONS = [
  'None',
  'This content has never aired on television in the U.S.',
  'This content has only aired on television in the U.S. without captions',
  'This content has not aired on U.S. television with captions since September 30, 2012',
  'This content does not fall within a category of online programming that requires captions under FCC rules (47 CFR § 79)'
];

const INITIAL_PLAYLISTS = [
  'Favorites',
  'Gaming & Live Highlights',
  'Creator Tutorials',
  'Stream Replays',
  'Watch Later'
];

const formatDuration = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const UploadVideoModal: React.FC<UploadVideoModalProps> = ({
  config,
  isOpen,
  onClose,
  onAddPost
}) => {
  const { user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const subtitleInputRef = useRef<HTMLInputElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const audienceRef = useRef<HTMLDivElement>(null);

  const [stage, setStage] = useState<'select' | 'studio'>('select');
  const [wizardStep, setWizardStep] = useState<WizardStep>('details');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selected video state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoObjectUrl, setVideoObjectUrl] = useState<string>('');
  const [externalVideoUrl, setExternalVideoUrl] = useState<string>('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [videoIdSlug] = useState(() => `rauth_${Date.now().toString(36)}`);

  // Basic Details
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('0:00');
  const [thumbnailUrl, setThumbnailUrl] = useState('');

  // Playlists
  const [availablePlaylists, setAvailablePlaylists] = useState<string[]>(INITIAL_PLAYLISTS);
  const [selectedPlaylists, setSelectedPlaylists] = useState<string[]>([]);
  const [isPlaylistDropdownOpen, setIsPlaylistDropdownOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  // Audience (COPPA) & Age restriction
  const [madeForKids, setMadeForKids] = useState<'yes' | 'no' | null>('no');
  const [audienceError, setAudienceError] = useState(false);
  const [showAgeRestriction, setShowAgeRestriction] = useState(false);
  const [ageRestricted, setAgeRestricted] = useState(false);

  // Show more advanced options toggle
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  // Paid promotion & Brand partnerships
  const [paidPromotion, setPaidPromotion] = useState(false);
  const [brandAccessCode, setBrandAccessCode] = useState<string | null>(null);
  const [copiedBrandCode, setCopiedBrandCode] = useState(false);

  // AI use disclosure
  const [aiContentUsed, setAiContentUsed] = useState<'yes' | 'no'>('no');

  // Collaboration
  const [collaboratorInput, setCollaboratorInput] = useState('');
  const [collaborators, setCollaborators] = useState<string[]>([]);

  // Automatic features
  const [allowAutoChapters, setAllowAutoChapters] = useState(true);
  const [allowAutoPlaces, setAllowAutoPlaces] = useState(true);
  const [allowAutoConcepts, setAllowAutoConcepts] = useState(true);

  // Tags (500 char limit)
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Language & captions certification
  const [videoLanguage, setVideoLanguage] = useState('');
  const [captionCertification, setCaptionCertification] = useState('None');

  // Recording date and location
  const [recordingDate, setRecordingDate] = useState('');
  const [videoLocation, setVideoLocation] = useState('');

  // License & distribution
  const [license, setLicense] = useState('Standard Rauth License');
  const [allowEmbedding, setAllowEmbedding] = useState(true);
  const [notifySubscribers, setNotifySubscribers] = useState(true);

  // Klips / Shorts remixing
  const [remixPermission, setRemixPermission] = useState<'video_audio' | 'audio_only' | 'none'>('video_audio');

  // Category
  const [category, setCategory] = useState('People & Blogs');

  // Comments and ratings
  const [commentsMode, setCommentsMode] = useState<'on' | 'pause' | 'off'>('on');
  const [moderationLevel, setModerationLevel] = useState<'none' | 'basic' | 'strict' | 'hold_all'>('basic');
  const [whoCanComment, setWhoCanComment] = useState<'anyone' | 'subscribers'>('anyone');
  const [commentSortBy, setCommentSortBy] = useState<'top' | 'newest'>('top');
  const [showLikesCount, setShowLikesCount] = useState(true);

  // Video Elements (Step 2)
  const [availableVideos, setAvailableVideos] = useState<VideoPost[]>([]);
  const [showRelatedPicker, setShowRelatedPicker] = useState(false);
  const [relatedVideoId, setRelatedVideoId] = useState<string>('');
  const [relatedVideoTitle, setRelatedVideoTitle] = useState<string>('');
  const [subtitlesFileName, setSubtitlesFileName] = useState<string>('');
  const [showSubtitlesEditor, setShowSubtitlesEditor] = useState(false);
  const [subtitlesManualText, setSubtitlesManualText] = useState('');

  // Visibility (Step 4)
  const [visibility, setVisibility] = useState<'private' | 'unlisted' | 'public'>('public');
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('12:00');
  const [copiedLink, setCopiedLink] = useState(false);

  // Publishing progress
  const [isPublishing, setIsPublishing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const resetModal = () => {
    setStage('select');
    setWizardStep('details');
    setIsDragging(false);
    setErrorMsg(null);
    setSelectedFile(null);
    setVideoObjectUrl('');
    setExternalVideoUrl('');
    setShowUrlInput(false);
    setTitle('');
    setDescription('');
    setDuration('0:00');
    setThumbnailUrl('');
    setSelectedPlaylists([]);
    setIsPlaylistDropdownOpen(false);
    setNewPlaylistName('');
    setMadeForKids('no');
    setAudienceError(false);
    setShowAgeRestriction(false);
    setAgeRestricted(false);
    setShowMoreOptions(false);
    setPaidPromotion(false);
    setBrandAccessCode(null);
    setAiContentUsed('no');
    setCollaboratorInput('');
    setCollaborators([]);
    setAllowAutoChapters(true);
    setAllowAutoPlaces(true);
    setAllowAutoConcepts(true);
    setTags([]);
    setTagInput('');
    setVideoLanguage('');
    setCaptionCertification('None');
    setRecordingDate('');
    setVideoLocation('');
    setLicense('Standard Rauth License');
    setAllowEmbedding(true);
    setNotifySubscribers(true);
    setRemixPermission('video_audio');
    setCategory('People & Blogs');
    setCommentsMode('on');
    setModerationLevel('basic');
    setWhoCanComment('anyone');
    setCommentSortBy('top');
    setShowLikesCount(true);
    setShowRelatedPicker(false);
    setRelatedVideoId('');
    setRelatedVideoTitle('');
    setSubtitlesFileName('');
    setShowSubtitlesEditor(false);
    setSubtitlesManualText('');
    setVisibility('public');
    setIsScheduled(false);
    setScheduledDate('');
    setScheduledTime('12:00');
    setIsPublishing(false);
    setUploadProgress(0);
  };

  useEffect(() => {
    if (!isOpen) {
      resetModal();
    } else {
      getPosts().then((posts) => setAvailableVideos(posts.slice(0, 12)));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalTagsCharCount = tags.join(',').length + tagInput.length;

  const handleVideoFile = (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v|mkv|ogg)$/i.test(file.name)) {
      setErrorMsg('Please select a valid video file (MP4, WebM, MOV, M4V, MKV).');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');

    setSelectedFile(file);
    setVideoObjectUrl(objectUrl);
    setExternalVideoUrl('');
    setTitle(cleanTitle.slice(0, 100) || 'Untitled Video');
    setStage('studio');
    setWizardStep('details');
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleVideoFile(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleVideoFile(files[0]);
    }
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setThumbnailUrl(url);
  };

  const handleSubtitleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubtitlesFileName(file.name);
    setShowSubtitlesEditor(false);
  };

  const handleUseExternalUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!externalVideoUrl.trim()) return;
    setErrorMsg(null);
    setSelectedFile(null);
    setVideoObjectUrl(externalVideoUrl.trim());
    setTitle('New Rauth Video Upload');
    setDuration('10:00');
    setStage('studio');
    setWizardStep('details');
  };

  const handleLoadedMetadata = () => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    if (vid.duration && Number.isFinite(vid.duration)) {
      setDuration(formatDuration(vid.duration));
      if (vid.currentTime === 0 && vid.duration > 1) {
        vid.currentTime = Math.min(1.5, vid.duration / 3);
      }
    }
  };

  const handleSeeked = () => {
    const vid = previewVideoRef.current;
    if (!vid || thumbnailUrl) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = vid.videoWidth || 1280;
      canvas.height = vid.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        if (dataUrl && dataUrl.length > 100) {
          setThumbnailUrl(dataUrl);
        }
      }
    } catch {
      // Cross-origin video fallback
    }
  };

  const togglePlaylist = (playlist: string) => {
    setSelectedPlaylists((prev) =>
      prev.includes(playlist) ? prev.filter((p) => p !== playlist) : [...prev, playlist]
    );
  };

  const handleCreatePlaylist = () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    if (!availablePlaylists.includes(trimmed)) {
      setAvailablePlaylists((prev) => [...prev, trimmed]);
    }
    if (!selectedPlaylists.includes(trimmed)) {
      setSelectedPlaylists((prev) => [...prev, trimmed]);
    }
    setNewPlaylistName('');
  };

  const handleAddTag = (raw: string) => {
    const cleaned = raw.replace(/,/g, '').trim();
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    if (tags.join(',').length + cleaned.length + 1 > 500) return;
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ',' || e.key === 'Enter') {
      e.preventDefault();
      handleAddTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleAddCollaborator = () => {
    const handle = collaboratorInput.trim();
    if (!handle) return;
    const normalized = handle.startsWith('@') ? handle : `@${handle}`;
    if (!collaborators.includes(normalized)) {
      setCollaborators((prev) => [...prev, normalized]);
    }
    setCollaboratorInput('');
  };

  const handleGenerateBrandCode = () => {
    const code = `RAUTH-BP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    setBrandAccessCode(code);
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedBrandCode(true);
    setTimeout(() => setCopiedBrandCode(false), 2500);
  };

  const goToStep = (nextStep: WizardStep) => {
    if (wizardStep === 'details' && nextStep !== 'details' && !madeForKids) {
      setAudienceError(true);
      audienceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setAudienceError(false);
    setWizardStep(nextStep);
  };

  const handleNext = () => {
    if (wizardStep === 'details') {
      goToStep('elements');
    } else if (wizardStep === 'elements') {
      goToStep('checks');
    } else if (wizardStep === 'checks') {
      goToStep('visibility');
    }
  };

  const handleBack = () => {
    if (wizardStep === 'visibility') setWizardStep('checks');
    else if (wizardStep === 'checks') setWizardStep('elements');
    else if (wizardStep === 'elements') setWizardStep('details');
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isPublishing) return;
    if (!madeForKids) {
      setAudienceError(true);
      setWizardStep('details');
      return;
    }

    setIsPublishing(true);
    setUploadProgress(20);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 120);

    setTimeout(() => {
      clearInterval(interval);
      setUploadProgress(100);

      const finalThumbnail =
        thumbnailUrl ||
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80';

      const newPost: VideoPost = {
        id: `upload-${Date.now()}`,
        title: title.trim(),
        url: videoObjectUrl,
        videoUrl: videoObjectUrl,
        thumbnail: finalThumbnail,
        duration: duration || '0:30',
        author: {
          name: user?.displayName || config.channelName || 'Creator',
          avatar:
            user?.avatarUrl ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
          verified: user?.verified ?? true,
          subscribers: '125K'
        },
        views: '1 view',
        publishedTime: isScheduled && scheduledDate ? `Scheduled (${scheduledDate})` : 'Just now',
        category: category || 'People & Blogs',
        description:
          description.trim() ||
          `Published on Rauth • ${category}${tags.length ? ` • ${tags.map((t) => `#${t}`).join(' ')}` : ''}`,
        likes: 1,
        commentsCount: 0,
        playlists: selectedPlaylists,
        tags,
        visibility: isScheduled ? 'scheduled' : visibility,
        scheduledDate: isScheduled && scheduledDate ? `${scheduledDate} ${scheduledTime}` : undefined,
        madeForKids: madeForKids === 'yes',
        ageRestricted,
        isMature: ageRestricted,
        paidPromotion,
        aiContentDisclosure: aiContentUsed === 'yes',
        license,
        allowEmbedding,
        showLikeCount: showLikesCount,
        relatedVideoId: relatedVideoId || undefined,
        subtitlesName: subtitlesFileName || (subtitlesManualText.trim() ? 'Custom Subtitles' : undefined),
        comments: []
      };

      onAddPost(newPost);
      onClose();
    }, 620);
  };

  const stepsOrder: Array<{ id: WizardStep; label: string; number: number }> = [
    { id: 'details', label: 'Details', number: 1 },
    { id: 'elements', label: 'Video elements', number: 2 },
    { id: 'checks', label: 'Checks', number: 3 },
    { id: 'visibility', label: 'Visibility', number: 4 }
  ];

  const shareableWatchUrl = `https://rauth.tv/watch/${videoIdSlug}`;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1040px] bg-[#212121] border border-[#343434] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-white h-[90vh] max-h-[820px]"
      >
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#343434] flex items-center justify-between shrink-0 bg-[#212121]">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-lg font-bold text-white truncate">
              {stage === 'select' ? 'Upload videos' : title || 'Untitled video'}
            </h2>
            {selectedFile && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-medium text-gray-300 shrink-0">
                {formatFileSize(selectedFile.size)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {stage === 'studio' && (
              <span className="hidden md:inline-block px-2.5 py-1 rounded bg-[#2c2c2c] text-[11px] text-gray-300 font-medium">
                Saved as draft
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upload dialog"
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stage 1: Drag and Drop / Select Files */}
        {stage === 'select' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex-1 flex flex-col items-center justify-between px-6 py-10 transition-colors ${
              isDragging ? 'bg-[#FF6A39]/10 ring-2 ring-inset ring-[#FF6A39]' : 'bg-[#212121]'
            }`}
          >
            <div />

            <div className="flex flex-col items-center text-center max-w-md space-y-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-32 h-32 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isDragging
                    ? 'bg-[#FF6A39] text-white scale-105'
                    : 'bg-[#161616] hover:bg-[#1b1b1b] text-gray-400 hover:text-white'
                }`}
                aria-label="Select video file"
              >
                <Upload className="w-12 h-12 stroke-[2.2]" />
              </button>

              <div className="space-y-1.5">
                <p className="text-[15px] font-medium text-white">
                  Drag and drop video files to upload
                </p>
                <p className="text-xs text-gray-400">
                  Your videos will be private until you publish them.
                </p>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2.5 rounded-full bg-white hover:bg-gray-200 text-[#0f0f0f] text-sm font-semibold transition-all active:scale-95 cursor-pointer shadow"
                >
                  Select files
                </button>

                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#FF6A39] transition-colors cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{showUrlInput ? 'Hide video URL option' : 'Or import from direct video URL'}</span>
                </button>

                {showUrlInput && (
                  <form onSubmit={handleUseExternalUrl} className="flex items-center gap-2 w-full max-w-sm pt-1">
                    <input
                      type="url"
                      required
                      value={externalVideoUrl}
                      onChange={(e) => setExternalVideoUrl(e.target.value)}
                      placeholder="https://example.com/video.mp4"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#121212] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Continue
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="text-center text-[11px] text-gray-400 leading-relaxed max-w-xl pt-8">
              <p>
                By submitting your videos to Rauth, you acknowledge that you agree to Rauth&apos;s{' '}
                <span className="text-sky-400 hover:underline cursor-pointer">Terms of Service</span> and{' '}
                <span className="text-sky-400 hover:underline cursor-pointer">Community Guidelines</span>.
              </p>
              <p>
                Please ensure your videos don&apos;t violate anyone else&apos;s privacy or copyright.{' '}
                <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
              </p>
            </div>
          </div>
        ) : (
          /* Stage 2: Full 4-Step Studio Upload Wizard */
          <form onSubmit={handlePublish} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Stepper Progress Header */}
            <div className="px-6 py-3 border-b border-[#343434] bg-[#1c1c1c] shrink-0">
              <div className="flex items-center justify-between max-w-2xl mx-auto">
                {stepsOrder.map((stepObj, idx) => {
                  const isActive = wizardStep === stepObj.id;
                  const currentIdx = stepsOrder.findIndex((s) => s.id === wizardStep);
                  const isCompleted = idx < currentIdx;

                  return (
                    <React.Fragment key={stepObj.id}>
                      <button
                        type="button"
                        onClick={() => goToStep(stepObj.id)}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer focus:outline-none"
                      >
                        <span
                          className={`text-xs font-bold transition-colors ${
                            isActive
                              ? 'text-[#FF6A39]'
                              : isCompleted
                              ? 'text-white'
                              : 'text-gray-400 group-hover:text-gray-200'
                          }`}
                        >
                          {stepObj.label}
                        </span>
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-2 transition-all ${
                            isActive
                              ? 'border-[#FF6A39] bg-[#FF6A39] text-white'
                              : isCompleted
                              ? 'border-[#FF6A39] bg-[#212121] text-[#FF6A39]'
                              : 'border-[#555] bg-[#212121] text-gray-400'
                          }`}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" /> : stepObj.number}
                        </div>
                      </button>

                      {idx < stepsOrder.length - 1 && (
                        <div
                          className={`flex-1 h-[2px] mx-2 sm:mx-4 rounded transition-colors ${
                            idx < currentIdx ? 'bg-[#FF6A39]' : 'bg-[#3a3a3a]'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Body: Left Scrollable Form + Right Sticky Video Preview */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT COLUMN (7 cols): Step Content */}
                <div className="lg:col-span-7 space-y-6">
                  {/* ================= STEP 1: DETAILS ================= */}
                  {wizardStep === 'details' && (
                    <>
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-white">Details</h3>
                        <button
                          type="button"
                          onClick={() => setStage('select')}
                          className="text-xs font-semibold text-sky-400 hover:underline cursor-pointer"
                        >
                          Replace video file
                        </button>
                      </div>

                      {/* Title */}
                      <div className="rounded-xl border border-[#3a3a3a] focus-within:border-[#FF6A39] bg-[#161616] p-3 transition-colors">
                        <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                          <span className="font-semibold">Title (required)</span>
                          <span className="font-mono">{title.length}/100</span>
                        </div>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Add a title that describes your video"
                          className="w-full bg-transparent text-sm text-white outline-none"
                        />
                      </div>

                      {/* Description */}
                      <div className="rounded-xl border border-[#3a3a3a] focus-within:border-[#FF6A39] bg-[#161616] p-3 transition-colors">
                        <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                          <span className="font-semibold">Description</span>
                          <span className="font-mono">{description.length}/5000</span>
                        </div>
                        <textarea
                          rows={4}
                          maxLength={5000}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Tell viewers about your video (type @ to mention a channel)"
                          className="w-full bg-transparent text-sm text-white outline-none resize-y"
                        />
                      </div>

                      {/* Thumbnail */}
                      <div className="space-y-2">
                        <div>
                          <h4 className="text-sm font-bold text-white">Thumbnail</h4>
                          <p className="text-xs text-gray-400">
                            Set a thumbnail that stands out and draws viewers&apos; attention.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            ref={thumbInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleThumbnailUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => thumbInputRef.current?.click()}
                            className="h-22 w-40 rounded-xl border border-dashed border-[#4a4a4a] hover:border-[#FF6A39] bg-[#161616] flex flex-col items-center justify-center gap-1 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <ImageIcon className="w-5 h-5" />
                            <span>Upload file</span>
                          </button>

                          {thumbnailUrl && (
                            <div className="h-22 w-40 rounded-xl overflow-hidden border-2 border-[#FF6A39] relative">
                              <img
                                src={thumbnailUrl}
                                alt="Thumbnail preview"
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white">
                                {duration}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Playlists */}
                      <div className="space-y-2 relative">
                        <div>
                          <h4 className="text-sm font-bold text-white">Playlists</h4>
                          <p className="text-xs text-gray-400">
                            Add your video to one or more playlists to organize your content for viewers.{' '}
                            <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsPlaylistDropdownOpen((prev) => !prev)}
                          className="w-full sm:w-80 px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#3a3a3a] hover:border-[#555] flex items-center justify-between text-xs text-gray-200 cursor-pointer"
                        >
                          <span className="truncate">
                            {selectedPlaylists.length > 0
                              ? `${selectedPlaylists.length} selected (${selectedPlaylists.join(', ')})`
                              : 'Select'}
                          </span>
                          <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                        </button>

                        {isPlaylistDropdownOpen && (
                          <div className="w-full sm:w-80 rounded-xl bg-[#282828] border border-[#444] shadow-2xl p-2 space-y-1 z-30">
                            <div className="max-h-40 overflow-y-auto space-y-1">
                              {availablePlaylists.map((pl) => {
                                const checked = selectedPlaylists.includes(pl);
                                return (
                                  <button
                                    key={pl}
                                    type="button"
                                    onClick={() => togglePlaylist(pl)}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-left cursor-pointer"
                                  >
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                                        checked
                                          ? 'bg-[#FF6A39] border-[#FF6A39] text-white'
                                          : 'border-gray-500'
                                      }`}
                                    >
                                      {checked && <Check className="w-3 h-3" />}
                                    </span>
                                    <span className="text-gray-200 truncate">{pl}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <div className="pt-2 border-t border-[#3a3a3a] flex items-center gap-1.5">
                              <input
                                type="text"
                                value={newPlaylistName}
                                onChange={(e) => setNewPlaylistName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleCreatePlaylist();
                                  }
                                }}
                                placeholder="New playlist name..."
                                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#161616] border border-[#3a3a3a] text-xs text-white outline-none focus:border-[#FF6A39]"
                              />
                              <button
                                type="button"
                                onClick={handleCreatePlaylist}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Audience (COPPA Required) */}
                      <div
                        ref={audienceRef}
                        className={`space-y-3 p-4 rounded-xl border ${
                          audienceError
                            ? 'border-red-500 bg-red-500/5'
                            : 'border-[#343434] bg-[#181818]'
                        }`}
                      >
                        <div>
                          <h4 className="text-sm font-bold text-white">Audience</h4>
                          <p className="text-xs font-semibold text-gray-200 mt-1">
                            Is this video made for kids? <span className="text-[#FF6A39]">(required)</span>
                          </p>
                          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                            Regardless of your location, you&apos;re legally required to comply with the Children&apos;s Online Privacy Protection Act (COPPA) and/or other laws. You&apos;re required to tell us whether your videos are made for kids.{' '}
                            <span className="text-sky-400 hover:underline cursor-pointer">What&apos;s content made for kids?</span>
                          </p>
                        </div>

                        <div className="p-2.5 rounded-lg bg-[#242424] text-[11px] text-gray-300 leading-relaxed">
                          Features like personalized ads and notifications won&apos;t be available on videos made for kids. Videos that are set as made for kids by you are more likely to be recommended alongside other kids&apos; videos.{' '}
                          <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                        </div>

                        <div className="space-y-2 text-xs">
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="radio"
                              name="madeForKids"
                              checked={madeForKids === 'yes'}
                              onChange={() => {
                                setMadeForKids('yes');
                                setAudienceError(false);
                              }}
                              className="mt-0.5 accent-[#FF6A39]"
                            />
                            <span className="text-gray-200 font-medium">
                              Yes, it&apos;s made for kids.
                            </span>
                          </label>

                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="radio"
                              name="madeForKids"
                              checked={madeForKids === 'no'}
                              onChange={() => {
                                setMadeForKids('no');
                                setAudienceError(false);
                              }}
                              className="mt-0.5 accent-[#FF6A39]"
                            />
                            <span className="text-gray-200 font-medium">
                              No, it&apos;s not made for kids
                            </span>
                          </label>
                        </div>

                        {audienceError && (
                          <p className="text-xs text-red-400 font-semibold">
                            Please select whether this video is made for kids to continue.
                          </p>
                        )}

                        {/* Mature Content / 18+ Age Restriction */}
                        <div className="pt-3 border-t border-[#2e2e2e] space-y-2">
                          <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={ageRestricted}
                              onChange={(e) => {
                                setAgeRestricted(e.target.checked);
                                if (e.target.checked) setMadeForKids('no');
                              }}
                              className="mt-0.5 accent-[#FF6A39] w-4 h-4 rounded"
                            />
                            <div>
                              <span className="font-bold text-white block">
                                Mature / 18+ Content
                              </span>
                              <span className="text-[11px] text-gray-400">
                                Flag if this video includes adult themes or sensitive content. Restricted for viewers under 18.
                              </span>
                            </div>
                          </label>

                          <button
                            type="button"
                            onClick={() => setShowAgeRestriction((prev) => !prev)}
                            className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
                          >
                            {showAgeRestriction ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                            <span>Age restriction details (advanced)</span>
                          </button>

                          {showAgeRestriction && (
                            <div className="mt-2 pl-2 space-y-2 text-xs text-gray-300">
                              <p className="text-[11px] text-gray-400">
                                Do you want to restrict your video to an adult audience?
                              </p>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="ageRestriction"
                                  checked={ageRestricted}
                                  onChange={() => {
                                    setAgeRestricted(true);
                                    setMadeForKids('no');
                                  }}
                                  className="accent-[#FF6A39]"
                                />
                                <span>Yes, restrict my video to viewers over 18</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="ageRestriction"
                                  checked={!ageRestricted}
                                  onChange={() => setAgeRestricted(false)}
                                  className="accent-[#FF6A39]"
                                />
                                <span>No, don&apos;t restrict my video to viewers over 18 only</span>
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* SHOW MORE / SHOW LESS TOGGLE */}
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowMoreOptions((prev) => !prev)}
                          className="px-4 py-2 rounded-full bg-[#2b2b2b] hover:bg-[#383838] text-xs font-bold text-white flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>{showMoreOptions ? 'Show less' : 'Show more'}</span>
                          {showMoreOptions ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        {!showMoreOptions && (
                          <p className="text-[11px] text-gray-400 mt-1.5">
                            Paid promotion, brand partnerships, AI disclosure, tags, chapters, language, category, comments &amp; more
                          </p>
                        )}
                      </div>

                      {/* ================= ADVANCED ("SHOW MORE") OPTIONS ================= */}
                      {showMoreOptions && (
                        <div className="space-y-6 pt-2 border-t border-[#343434]">
                          {/* Paid promotion */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">Paid promotion</h4>
                            <p className="text-xs text-gray-400">
                              You&apos;re required to tell us if your video has a paid promotion, like product placement or sponsorships, and we&apos;ll let viewers know.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                            </p>
                            <div className="space-y-1.5 text-xs pt-1">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="paidPromotion"
                                  checked={paidPromotion}
                                  onChange={() => setPaidPromotion(true)}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-gray-200">Yes, my video includes paid promotion</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="paidPromotion"
                                  checked={!paidPromotion}
                                  onChange={() => setPaidPromotion(false)}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-gray-200">No, my video doesn&apos;t include paid promotion</span>
                              </label>
                            </div>
                          </div>

                          {/* Brand partnerships */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">Brand partnerships</h4>
                            <p className="text-xs text-gray-400">
                              Share access to your video and its metrics with brand partners, and allow them to promote the video.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={handleGenerateBrandCode}
                                className="px-4 py-2 rounded-full bg-[#2a2a2a] hover:bg-[#383838] border border-[#444] text-xs font-semibold text-white transition-colors cursor-pointer"
                              >
                                {brandAccessCode ? 'Regenerate access code' : 'Share access code'}
                              </button>
                              {brandAccessCode && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161616] border border-[#FF6A39]/50 text-xs font-mono text-[#FF6A39]">
                                  <span>{brandAccessCode}</span>
                                  {copiedBrandCode ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* AI use */}
                          <div className="space-y-2 p-4 rounded-xl bg-[#181818] border border-[#343434]">
                            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-[#FF6A39]" />
                              <span>AI use</span>
                            </h4>
                            <p className="text-xs text-gray-300 font-medium">
                              Was AI used to generate or edit your content in any of the following ways?
                            </p>
                            <ul className="text-xs text-gray-400 list-disc pl-5 space-y-1">
                              <li>Make a real person appear to say or do something they didn&apos;t say or do</li>
                              <li>Alter footage of a real event or place</li>
                              <li>Generate a realistic-looking scene that didn&apos;t actually occur</li>
                              <li>Create music that&apos;s the main focus of the video</li>
                            </ul>
                            <div className="flex items-center gap-6 pt-1 text-xs">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="aiUse"
                                  checked={aiContentUsed === 'yes'}
                                  onChange={() => setAiContentUsed('yes')}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-white font-semibold">Yes</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="aiUse"
                                  checked={aiContentUsed === 'no'}
                                  onChange={() => setAiContentUsed('no')}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-white font-semibold">No</span>
                              </label>
                            </div>
                            <p className="text-[11px] text-gray-400 leading-relaxed pt-1">
                              To follow Rauth&apos;s policy, you&apos;re required to tell us about your use of AI. This includes realistic sounds or visuals made or edited with AI.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">View examples</span>. Selecting &ldquo;yes&rdquo; adds a label to your content.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                            </p>
                          </div>

                          {/* Collaboration */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">Collaboration</h4>
                            <p className="text-xs text-gray-400">
                              Grow your audience by collaborating with other creators and expand your video&apos;s reach to their audiences.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                            </p>
                            <div className="flex items-center gap-2 max-w-md">
                              <div className="relative flex-1">
                                <Users className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  value={collaboratorInput}
                                  onChange={(e) => setCollaboratorInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddCollaborator();
                                    }
                                  }}
                                  placeholder="Invite a collaborator (@handle)"
                                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={handleAddCollaborator}
                                className="px-3.5 py-2 rounded-xl bg-[#2a2a2a] hover:bg-[#383838] text-xs font-semibold text-white cursor-pointer"
                              >
                                Invite
                              </button>
                            </div>
                            {collaborators.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {collaborators.map((handle) => (
                                  <span
                                    key={handle}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF6A39]/15 border border-[#FF6A39]/40 text-xs text-[#FF6A39] font-medium"
                                  >
                                    <span>{handle}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCollaborators((prev) => prev.filter((c) => c !== handle))
                                      }
                                      className="hover:text-white cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Automatic chapters / Featured places / Automatic concepts */}
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <h4 className="text-sm font-bold text-white">Automatic chapters</h4>
                              <p className="text-xs text-gray-400">
                                Chapters make your video easier to watch. You can overwrite automatic suggestions by creating your own chapters in the video description.{' '}
                                <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                              </p>
                              <label className="flex items-center gap-2.5 text-xs text-gray-200 cursor-pointer pt-0.5">
                                <input
                                  type="checkbox"
                                  checked={allowAutoChapters}
                                  onChange={(e) => setAllowAutoChapters(e.target.checked)}
                                  className="accent-[#FF6A39] w-4 h-4 rounded"
                                />
                                <span>Allow automatic chapters</span>
                              </label>
                            </div>

                            <div className="space-y-1.5">
                              <h4 className="text-sm font-bold text-white">Featured places</h4>
                              <p className="text-xs text-gray-400">
                                Help viewers explore key places in your video. These are public places like restaurants and shops – we don&apos;t display your current location or other private info.{' '}
                                <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                              </p>
                              <label className="flex items-center gap-2.5 text-xs text-gray-200 cursor-pointer pt-0.5">
                                <input
                                  type="checkbox"
                                  checked={allowAutoPlaces}
                                  onChange={(e) => setAllowAutoPlaces(e.target.checked)}
                                  className="accent-[#FF6A39] w-4 h-4 rounded"
                                />
                                <span>Allow automatic places</span>
                              </label>
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-white">Automatic concepts</h4>
                                <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-semibold text-gray-300">
                                  Experiment
                                </span>
                              </div>
                              <p className="text-xs text-gray-400">
                                Help viewers learn more about unfamiliar terms without leaving the video. Concepts mentioned in your video may automatically appear in the description.
                              </p>
                              <label className="flex items-center gap-2.5 text-xs text-gray-200 cursor-pointer pt-0.5">
                                <input
                                  type="checkbox"
                                  checked={allowAutoConcepts}
                                  onChange={(e) => setAllowAutoConcepts(e.target.checked)}
                                  className="accent-[#FF6A39] w-4 h-4 rounded"
                                />
                                <span>Allow automatic concepts</span>
                              </label>
                            </div>
                          </div>

                          {/* Tags */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                              <Tag className="w-4 h-4 text-[#FF6A39]" />
                              <span>Tags</span>
                            </h4>
                            <p className="text-xs text-gray-400">
                              Tags can be useful if content in your video is commonly misspelled. Otherwise, tags play a minimal role in helping viewers find your video.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                            </p>
                            <div className="rounded-xl border border-[#3a3a3a] focus-within:border-[#FF6A39] bg-[#161616] p-2.5 flex flex-wrap items-center gap-1.5">
                              {tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2c2c2c] text-xs text-gray-100"
                                >
                                  <span>{tag}</span>
                                  <button
                                    type="button"
                                    onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                                    className="text-gray-400 hover:text-white cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                              <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => {
                                  if (e.target.value.includes(',')) {
                                    handleAddTag(e.target.value);
                                  } else {
                                    setTagInput(e.target.value);
                                  }
                                }}
                                onKeyDown={handleTagKeyDown}
                                placeholder="Add tag"
                                className="flex-1 min-w-[120px] bg-transparent text-xs text-white outline-none py-1 px-1"
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-gray-400">
                              <span>Enter a comma after each tag</span>
                              <span className="font-mono">{totalTagsCharCount}/500</span>
                            </div>
                          </div>

                          {/* Language and captions certification */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">
                              Language and captions certification
                            </h4>
                            <p className="text-xs text-gray-400">
                              Select your video&apos;s language and, if needed, a caption certification
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Video language
                                </label>
                                <select
                                  value={videoLanguage}
                                  onChange={(e) => setVideoLanguage(e.target.value)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                >
                                  <option value="">Select</option>
                                  {VIDEO_LANGUAGES.map((lang) => (
                                    <option key={lang} value={lang}>
                                      {lang}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Caption certification
                                </label>
                                <select
                                  value={captionCertification}
                                  onChange={(e) => setCaptionCertification(e.target.value)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                >
                                  {CAPTION_CERTIFICATIONS.map((cert) => (
                                    <option key={cert} value={cert}>
                                      {cert}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          {/* Recording date and location */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">
                              Recording date and location
                            </h4>
                            <p className="text-xs text-gray-400">
                              Add when and where your video was recorded. Viewers can search for videos by location.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Recording date
                                </label>
                                <input
                                  type="date"
                                  value={recordingDate}
                                  onChange={(e) => setRecordingDate(e.target.value)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Video location
                                </label>
                                <div className="relative">
                                  <MapPin className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                  <input
                                    type="text"
                                    value={videoLocation}
                                    onChange={(e) => setVideoLocation(e.target.value)}
                                    placeholder="None"
                                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* License & Distribution */}
                          <div className="space-y-2.5">
                            <h4 className="text-sm font-bold text-white">License</h4>
                            <p className="text-xs text-sky-400 hover:underline cursor-pointer">
                              Learn about license types.
                            </p>
                            <select
                              value={license}
                              onChange={(e) => setLicense(e.target.value)}
                              className="w-full sm:w-80 px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none block"
                            >
                              <option value="Standard Rauth License">Standard Rauth License</option>
                              <option value="Creative Commons - Attribution">
                                Creative Commons - Attribution
                              </option>
                            </select>

                            <div className="space-y-2 pt-1 text-xs text-gray-200">
                              <label className="flex items-center gap-2.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={allowEmbedding}
                                  onChange={(e) => setAllowEmbedding(e.target.checked)}
                                  className="accent-[#FF6A39] w-4 h-4 rounded"
                                />
                                <span>Allow embedding</span>
                              </label>
                              <label className="flex items-center gap-2.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={notifySubscribers}
                                  onChange={(e) => setNotifySubscribers(e.target.checked)}
                                  className="accent-[#FF6A39] w-4 h-4 rounded"
                                />
                                <span>Publish to subscriptions feed and notify subscribers</span>
                              </label>
                            </div>
                          </div>

                          {/* Rauth Klips / Shorts remixing */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">Rauth Klips remixing</h4>
                            <p className="text-xs text-gray-400">
                              Let others create Klips using content from this video.{' '}
                              <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                            </p>
                            <div className="space-y-1.5 text-xs">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="remixPermission"
                                  checked={remixPermission === 'video_audio'}
                                  onChange={() => setRemixPermission('video_audio')}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-gray-200">Allow video and audio remixing</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="remixPermission"
                                  checked={remixPermission === 'audio_only'}
                                  onChange={() => setRemixPermission('audio_only')}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-gray-200">Allow only audio remixing</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="remixPermission"
                                  checked={remixPermission === 'none'}
                                  onChange={() => setRemixPermission('none')}
                                  className="accent-[#FF6A39]"
                                />
                                <span className="text-gray-200">Don&apos;t allow remixing</span>
                              </label>
                            </div>
                          </div>

                          {/* Category (All 15 categories requested) */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-bold text-white">Category</h4>
                            <p className="text-xs text-gray-400">
                              Add your video to a category so viewers can find it more easily
                            </p>
                            <select
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              className="w-full sm:w-80 px-3 py-2.5 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                            >
                              {VIDEO_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Comments and ratings */}
                          <div className="space-y-3">
                            <div>
                              <h4 className="text-sm font-bold text-white">Comments and ratings</h4>
                              <p className="text-xs text-gray-400">
                                Choose if and how you want to show comments
                              </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Comments
                                </label>
                                <select
                                  value={commentsMode}
                                  onChange={(e) => setCommentsMode(e.target.value as any)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                >
                                  <option value="on">On</option>
                                  <option value="pause">Pause</option>
                                  <option value="off">Off</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Moderation
                                </label>
                                <select
                                  value={moderationLevel}
                                  onChange={(e) => setModerationLevel(e.target.value as any)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                >
                                  <option value="none">None</option>
                                  <option value="basic">Basic</option>
                                  <option value="strict">Strict</option>
                                  <option value="hold_all">Hold all</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Who can comment
                                </label>
                                <select
                                  value={whoCanComment}
                                  onChange={(e) => setWhoCanComment(e.target.value as any)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                >
                                  <option value="anyone">Anyone</option>
                                  <option value="subscribers">Subscribers only</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] text-gray-400 mb-1">
                                  Sort by
                                </label>
                                <select
                                  value={commentSortBy}
                                  onChange={(e) => setCommentSortBy(e.target.value as any)}
                                  className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                                >
                                  <option value="top">Top</option>
                                  <option value="newest">Newest</option>
                                </select>
                              </div>
                            </div>

                            <label className="flex items-center gap-2.5 text-xs text-gray-200 cursor-pointer pt-1">
                              <input
                                type="checkbox"
                                checked={showLikesCount}
                                onChange={(e) => setShowLikesCount(e.target.checked)}
                                className="accent-[#FF6A39] w-4 h-4 rounded"
                              />
                              <span>Show how many viewers like this video</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* ================= STEP 2: VIDEO ELEMENTS ================= */}
                  {wizardStep === 'elements' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-xl font-bold text-white">Video elements</h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Use cards and an end screen to show viewers related videos, websites, and calls to action.{' '}
                          <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                        </p>
                      </div>

                      {/* Related video */}
                      <div className="p-4 rounded-xl bg-[#181818] border border-[#343434] space-y-3">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-[#262626] flex items-center justify-center text-[#FF6A39] shrink-0">
                              <Video className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">Related video</h4>
                              <p className="text-xs text-gray-400">
                                {relatedVideoTitle
                                  ? `Connected: ${relatedVideoTitle}`
                                  : 'Connect another of your videos to your video'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowRelatedPicker((prev) => !prev)}
                            className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
                          >
                            {relatedVideoId ? 'Change' : 'Add'}
                          </button>
                        </div>

                        {showRelatedPicker && (
                          <div className="pt-2 border-t border-[#2e2e2e] space-y-1.5 max-h-48 overflow-y-auto">
                            {availableVideos.map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => {
                                  setRelatedVideoId(v.id);
                                  setRelatedVideoTitle(v.title);
                                  setShowRelatedPicker(false);
                                }}
                                className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors cursor-pointer ${
                                  relatedVideoId === v.id ? 'bg-[#FF6A39]/20' : 'hover:bg-white/5'
                                }`}
                              >
                                <img
                                  src={v.thumbnail}
                                  alt={v.title}
                                  className="w-14 h-8 rounded object-cover shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-white truncate">{v.title}</p>
                                  <p className="text-[10px] text-gray-400">{v.duration}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Subtitles */}
                      <div className="p-4 rounded-xl bg-[#181818] border border-[#343434] space-y-3">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-[#262626] flex items-center justify-center text-[#FF6A39] shrink-0">
                              <Subtitles className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">Subtitles</h4>
                              <p className="text-xs text-gray-400">
                                {subtitlesFileName
                                  ? `Uploaded: ${subtitlesFileName}`
                                  : subtitlesManualText.trim()
                                  ? 'Custom captions added'
                                  : 'Reach a broader audience by adding subtitles to your video'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <input
                              ref={subtitleInputRef}
                              type="file"
                              accept=".srt,.vtt,.sbv,.txt"
                              onChange={handleSubtitleFileUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => subtitleInputRef.current?.click()}
                              className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors cursor-pointer"
                            >
                              {subtitlesFileName ? 'Replace file' : 'Add'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowSubtitlesEditor((prev) => !prev)}
                              className="px-3 py-1.5 rounded-full bg-[#2a2a2a] hover:bg-[#383838] text-xs font-medium text-gray-200 cursor-pointer"
                            >
                              Type manually
                            </button>
                          </div>
                        </div>

                        {showSubtitlesEditor && (
                          <textarea
                            rows={3}
                            value={subtitlesManualText}
                            onChange={(e) => setSubtitlesManualText(e.target.value)}
                            placeholder="Paste .SRT / .VTT captions or type transcript lines..."
                            className="w-full p-2.5 rounded-xl bg-[#121212] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none resize-y"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* ================= STEP 3: CHECKS ================= */}
                  {wizardStep === 'checks' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-xl font-bold text-white">Checks</h3>
                        <p className="text-xs text-gray-400 mt-1">
                          We&apos;ll check your video for issues that may restrict its visibility and then you will have the opportunity to fix issues before publishing your video.{' '}
                          <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#181818] border border-[#343434] space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-start gap-3">
                            <ShieldCheck className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
                            <div>
                              <h4 className="text-sm font-bold text-white">Copyright</h4>
                              <p className="text-xs text-emerald-400 font-medium mt-0.5">
                                No issues found
                              </p>
                            </div>
                          </div>
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        </div>

                        <div className="pt-3 border-t border-[#2e2e2e] flex items-center justify-between">
                          <div>
                            <h4 className="text-xs font-bold text-gray-200">Rauth Content Safety</h4>
                            <p className="text-[11px] text-gray-400">
                              Audio, visual, and metadata scan completed
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                            Passed
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-gray-400 leading-relaxed">
                        Remember: These check results aren&apos;t final. Issues may come up in the future that impact your video.{' '}
                        <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                      </p>
                    </div>
                  )}

                  {/* ================= STEP 4: VISIBILITY ================= */}
                  {wizardStep === 'visibility' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-xl font-bold text-white">Visibility</h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Choose when to publish and who can see your video
                        </p>
                      </div>

                      {/* Save or publish card */}
                      <div
                        className={`p-4 rounded-xl border space-y-3 transition-colors ${
                          !isScheduled
                            ? 'bg-[#181818] border-[#FF6A39]/60'
                            : 'bg-[#161616] border-[#343434]'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="radio"
                            name="publishMode"
                            checked={!isScheduled}
                            onChange={() => setIsScheduled(false)}
                            className="accent-[#FF6A39]"
                          />
                          <div>
                            <h4 className="text-sm font-bold text-white">Save or publish</h4>
                            <p className="text-xs text-gray-400">
                              Make your video public, unlisted, or private
                            </p>
                          </div>
                        </label>

                        {!isScheduled && (
                          <div className="pl-6 space-y-3 pt-1">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                              <input
                                type="radio"
                                name="visibilityType"
                                checked={visibility === 'private'}
                                onChange={() => setVisibility('private')}
                                className="mt-0.5 accent-[#FF6A39]"
                              />
                              <div>
                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                  <Lock className="w-3.5 h-3.5 text-gray-400" />
                                  <span>Private</span>
                                </div>
                                <p className="text-[11px] text-gray-400">
                                  Only you and people you choose can watch your video
                                </p>
                              </div>
                            </label>

                            <label className="flex items-start gap-2.5 cursor-pointer">
                              <input
                                type="radio"
                                name="visibilityType"
                                checked={visibility === 'unlisted'}
                                onChange={() => setVisibility('unlisted')}
                                className="mt-0.5 accent-[#FF6A39]"
                              />
                              <div>
                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                  <EyeOff className="w-3.5 h-3.5 text-gray-400" />
                                  <span>Unlisted</span>
                                </div>
                                <p className="text-[11px] text-gray-400">
                                  Anyone with the video link can watch your video
                                </p>
                              </div>
                            </label>

                            <label className="flex items-start gap-2.5 cursor-pointer">
                              <input
                                type="radio"
                                name="visibilityType"
                                checked={visibility === 'public'}
                                onChange={() => setVisibility('public')}
                                className="mt-0.5 accent-[#FF6A39]"
                              />
                              <div>
                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                  <Globe className="w-3.5 h-3.5 text-[#FF6A39]" />
                                  <span>Public</span>
                                </div>
                                <p className="text-[11px] text-gray-400">
                                  Everyone can watch your video
                                </p>
                              </div>
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Schedule card */}
                      <div
                        className={`p-4 rounded-xl border space-y-3 transition-colors ${
                          isScheduled
                            ? 'bg-[#181818] border-[#FF6A39]/60'
                            : 'bg-[#161616] border-[#343434]'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="radio"
                            name="publishMode"
                            checked={isScheduled}
                            onChange={() => setIsScheduled(true)}
                            className="accent-[#FF6A39]"
                          />
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#FF6A39]" />
                              <span>Schedule</span>
                            </h4>
                            <p className="text-xs text-gray-400">
                              Select a date to make your video public.
                            </p>
                          </div>
                        </label>

                        {isScheduled && (
                          <div className="pl-6 flex flex-wrap items-center gap-3 pt-1">
                            <input
                              type="date"
                              value={scheduledDate}
                              onChange={(e) => setScheduledDate(e.target.value)}
                              className="px-3 py-2 rounded-xl bg-[#121212] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                            />
                            <input
                              type="time"
                              value={scheduledTime}
                              onChange={(e) => setScheduledTime(e.target.value)}
                              className="px-3 py-2 rounded-xl bg-[#121212] border border-[#3a3a3a] focus:border-[#FF6A39] text-xs text-white outline-none"
                            />
                          </div>
                        )}
                      </div>

                      {/* Before you publish safety checklist */}
                      <div className="p-4 rounded-xl bg-[#181818] border border-[#343434] space-y-2.5 text-xs">
                        <h4 className="font-bold text-white">Before you publish, check the following:</h4>
                        <div>
                          <p className="font-semibold text-gray-200">Do kids appear in this video?</p>
                          <p className="text-gray-400 mt-0.5 leading-relaxed">
                            Make sure you follow our policies to protect minors from harm, exploitation, bullying, and violations of labor law.{' '}
                            <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-200">Looking for overall content guidance?</p>
                          <p className="text-gray-400 mt-0.5 leading-relaxed">
                            Our Community Guidelines can help you avoid trouble and ensure that Rauth remains a safe and vibrant community.{' '}
                            <span className="text-sky-400 hover:underline cursor-pointer">Learn more</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN (5 cols): Sticky Video Preview Card */}
                <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-3">
                  <div className="rounded-xl overflow-hidden bg-[#181818] border border-[#343434] shadow-xl">
                    <div className="aspect-video bg-black relative">
                      <video
                        ref={previewVideoRef}
                        src={videoObjectUrl}
                        controls
                        muted
                        playsInline
                        onLoadedMetadata={handleLoadedMetadata}
                        onSeeked={handleSeeked}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-gray-400">Video link</p>
                          <p className="text-sky-400 font-medium truncate">{shareableWatchUrl}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(shareableWatchUrl).catch(() => {});
                            setCopiedLink(true);
                            setTimeout(() => setCopiedLink(false), 2000);
                          }}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer shrink-0"
                          title="Copy video link"
                        >
                          {copiedLink ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <div>
                        <p className="text-[11px] text-gray-400">Filename</p>
                        <p className="text-white font-medium truncate">
                          {selectedFile ? selectedFile.name : 'Direct Video URL'}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#2e2e2e] flex flex-wrap gap-1.5 text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-white/10 text-gray-200 font-semibold">
                          {category}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/10 text-gray-200 font-mono">
                          {duration}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/10 text-gray-200 capitalize">
                          {isScheduled ? 'Scheduled' : visibility}
                        </span>
                        {aiContentUsed === 'yes' && (
                          <span className="px-2 py-0.5 rounded bg-[#FF6A39]/20 text-[#FF6A39] font-semibold">
                            Altered / AI
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Wizard Navigation Bar */}
            <div className="px-6 py-3.5 border-t border-[#343434] bg-[#1a1a1a] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {isPublishing ? (
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#FF6A39] shrink-0" />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-gray-300">
                        <span>Publishing to Rauth...</span>
                        <span className="font-mono">{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#333] overflow-hidden">
                        <div
                          className="h-full bg-[#FF6A39] transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-gray-300 truncate">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="truncate">Checks complete. No issues found.</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {wizardStep !== 'details' && (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={isPublishing}
                    className="px-4 py-2 rounded-full text-xs font-semibold text-gray-200 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Back
                  </button>
                )}

                {wizardStep !== 'visibility' ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2 rounded-full text-xs font-bold bg-white hover:bg-gray-200 text-[#0f0f0f] transition-all active:scale-95 cursor-pointer"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isPublishing || !title.trim()}
                    className="px-6 py-2 rounded-full text-xs font-bold bg-[#FF6A39] hover:bg-[#ff7e54] text-white shadow-lg shadow-[#FF6A39]/25 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {isPublishing
                      ? 'Publishing...'
                      : isScheduled
                      ? 'Schedule'
                      : visibility === 'public'
                      ? 'Publish'
                      : 'Save'}
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
