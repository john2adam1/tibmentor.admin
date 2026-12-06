'use client';

import React from 'react';
import { BannerBackground, BannerTarget, MultilangText } from '@/types';
import { getMediaUrl } from '@/lib/mediaUtils';
import { getMultilangValue } from '@/lib/utils/multilang';

interface BannerPreviewProps {
  label?: MultilangText;
  title: MultilangText;
  ctaText?: MultilangText;
  background?: BannerBackground;
  artworkUrl?: string;
  targetType?: BannerTarget['type'];
  lang?: 'uz' | 'ru' | 'en';
  compact?: boolean;
}

const DEFAULT_GRADIENT: BannerBackground = {
  type: 'gradient',
  colors: ['#0B1D4F', '#1E56D6', '#31D0FC'],
  angle: 120,
};

export function BannerPreview({
  label,
  title,
  ctaText,
  background = DEFAULT_GRADIENT,
  artworkUrl,
  targetType = 'course',
  lang = 'uz',
  compact = false,
}: BannerPreviewProps) {
  const labelText = getMultilangValue(label, lang).trim();
  const titleText = getMultilangValue(title, lang).trim() || 'Banner sarlavhasi';
  const ctaValue = getMultilangValue(ctaText, lang).trim();
  const showCta = targetType !== 'none' && ctaValue.length > 0;

  const style: React.CSSProperties =
    background.type === 'image' && background.image_url
      ? {
          backgroundImage: `linear-gradient(90deg, rgba(8,15,35,0.82) 0%, rgba(8,15,35,0.45) 100%), url(${getMediaUrl(background.image_url)})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : {
          backgroundImage: `linear-gradient(${background.type === 'gradient' ? background.angle : 120}deg, ${(
            (background.type === 'gradient' && background.colors.length >= 2
              ? background.colors
              : ['#0B1D4F', '#1E56D6', '#31D0FC'])
          ).join(', ')})`,
        };

  if (compact) {
    return (
      <div
        className="w-36 h-16 rounded-lg p-2 relative overflow-hidden flex items-center justify-between text-white border border-white/10 shadow-sm"
        style={style}
      >
        <div className="min-w-0 flex-1 pr-1">
          {labelText && (
            <p className="text-[9px] uppercase tracking-wide text-white/80 truncate">{labelText}</p>
          )}
          <p className="text-[11px] font-semibold leading-tight line-clamp-2">{titleText}</p>
        </div>
        {artworkUrl && (
          <img
            src={getMediaUrl(artworkUrl)}
            alt="Bezak"
            className="w-9 h-9 object-contain shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="w-full rounded-2xl p-5 min-h-[144px] relative overflow-hidden flex items-center justify-between gap-4 text-white shadow-lg border border-white/10"
      style={style}
    >
      <div className="min-w-0 flex-1 relative z-10 space-y-1.5">
        {labelText && (
          <span className="inline-block text-[11px] font-semibold tracking-wide uppercase text-white/85 bg-white/15 backdrop-blur-sm px-2.5 py-0.5 rounded-full">
            {labelText}
          </span>
        )}
        <h4 className="text-base sm:text-lg font-bold leading-snug line-clamp-3">{titleText}</h4>
        {showCta && (
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-slate-900 px-3 py-1 text-xs font-semibold shadow-sm">
              {ctaValue} <span>→</span>
            </span>
          </div>
        )}
      </div>

      {artworkUrl && (
        <div className="shrink-0 relative z-10">
          <img
            src={getMediaUrl(artworkUrl)}
            alt="Banner bezagi"
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-md"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}
    </div>
  );
}
