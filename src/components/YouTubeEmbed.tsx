import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  buildYouTubeWatchUrl,
  type WorkoutVideo,
} from '../utils/youtube';

interface YouTubeEmbedProps {
  video: WorkoutVideo;
  autoLoad?: boolean;
  compact?: boolean;
}

export const YouTubeEmbed: React.FC<YouTubeEmbedProps> = ({
  video,
  autoLoad = false,
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(autoLoad);
  const [thumbFailed, setThumbFailed] = useState(false);

  const embedUrl = buildYouTubeEmbedUrl(video.id, !autoLoad && isPlaying);
  const watchUrl = buildYouTubeWatchUrl(video.id);
  const thumbUrl = buildYouTubeThumbnailUrl(video.id);

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-carbon-700 bg-carbon-950">
      <div className="relative aspect-video w-full bg-carbon-900">
        {isPlaying ? (
          <iframe
            src={embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`Play video: ${video.title}`}
            className="group relative flex h-full w-full items-center justify-center text-left focus-visible:outline-2 focus-visible:outline-volt-400"
          >
            {!thumbFailed ? (
              <img
                src={thumbUrl}
                alt={video.title}
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="h-full w-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-carbon-850 to-carbon-950" />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15"
              aria-hidden="true"
            />
            <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full bg-volt-400 text-carbon-950 shadow-lg group-hover:scale-105 transition-transform">
              <Play className="h-6 w-6 fill-current ml-0.5" aria-hidden="true" />
            </span>
            <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 text-white">
              <p className="text-xs font-semibold line-clamp-1">{video.title}</p>
              <p className="text-[11px] text-zinc-300 mt-0.5">YouTube · {video.channel}</p>
            </div>
          </button>
        )}
      </div>

      <div
        className={`flex items-center justify-between gap-3 bg-slate-50 dark:bg-carbon-900 border-t border-slate-200 dark:border-carbon-700 text-xs ${
          compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
        }`}
      >
        <div className="min-w-0">
          <p className="font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{video.title}</p>
          {!compact && (
            <p className="text-[11px] text-slate-500 dark:text-[#9BA1A6] truncate">{video.channel}</p>
          )}
        </div>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-volt-800 dark:text-volt-400 hover:underline whitespace-nowrap shrink-0"
        >
          YouTube
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
};
