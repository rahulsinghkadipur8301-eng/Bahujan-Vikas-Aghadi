import { BvaVideoRecord } from '../data/dossier/bvaVideos';

export interface AutoplayEligibilityInput {
  isInViewport: boolean;
  isTabVisible: boolean;
  prefersReducedMotion: boolean;
  saveData: boolean;
  userManuallyPaused: boolean;
}

export interface VideoGallerySelectionState {
  activeVideoId: string;
  isMuted: boolean;
  userManuallyPaused: boolean;
  embedError: boolean;
}

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Validates that every video in the BVA video catalog has a unique ID,
 * a valid 11-character YouTube video ID, unique authentic thumbnail URL,
 * and matching canonical watch URL.
 */
export function validateBvaVideoCatalog(videos: BvaVideoRecord[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenYoutubeIds = new Set<string>();
  const seenThumbs = new Set<string>();

  if (videos.length === 0) {
    errors.push('Video catalog must not be empty');
  }

  for (const v of videos) {
    if (seenIds.has(v.id)) errors.push(`Duplicate video record id: ${v.id}`);
    seenIds.add(v.id);

    if (!YOUTUBE_ID_REGEX.test(v.youtubeId)) {
      errors.push(`Invalid YouTube ID format for ${v.id}: "${v.youtubeId}"`);
    }
    if (seenYoutubeIds.has(v.youtubeId)) {
      errors.push(`Duplicate YouTube ID: ${v.youtubeId}`);
    }
    seenYoutubeIds.add(v.youtubeId);

    if (!v.youtubeUrl.includes(v.youtubeId)) {
      errors.push(`YouTube URL mismatch for ${v.id}`);
    }

    if (!v.thumbnailUrl.includes(v.youtubeId)) {
      errors.push(`Thumbnail URL must match video ID ${v.youtubeId}`);
    }
    if (seenThumbs.has(v.thumbnailUrl)) {
      errors.push(`Duplicate thumbnail URL: ${v.thumbnailUrl}`);
    }
    seenThumbs.add(v.thumbnailUrl);

    if (!v.officialTitle.trim()) {
      errors.push(`Missing official title for ${v.id}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Determines whether the single featured YouTube player should automatically
 * play (muted) based on viewport visibility, browser tab visibility,
 * reduced-motion/data-saver preferences, and explicit user pause state.
 */
export function shouldAllowMutedAutoplay(input: AutoplayEligibilityInput): boolean {
  if (!input.isInViewport) return false;
  if (!input.isTabVisible) return false;
  if (input.prefersReducedMotion) return false;
  if (input.saveData) return false;
  if (input.userManuallyPaused) return false;
  return true;
}

/**
 * Pure state transition when a visitor selects another video card:
 * - Switches activeVideoId
 * - Always resets newly selected video to MUTED by default
 * - Clears manual pause & prior embed error so the new video can load cleanly
 */
export function selectVideoTransition(
  current: VideoGallerySelectionState,
  nextVideoId: string
): VideoGallerySelectionState {
  if (current.activeVideoId === nextVideoId && !current.embedError) {
    return current;
  }
  return {
    activeVideoId: nextVideoId,
    isMuted: true,
    userManuallyPaused: false,
    embedError: false
  };
}

/**
 * Returns the guaranteed YouTube HQ thumbnail fallback for any valid video ID.
 */
export function getYouTubeFallbackThumbnail(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}
