import { useEffect, useState } from 'react';
import { HERO_INTRO_IMAGE } from '../config';
import { useI18n } from '../i18n';
import type { StoreSettings } from '../types';

interface IntroProps {
  settings: StoreSettings;
  onEnter: () => void;
}

export function Intro({ settings, onEnter }: IntroProps) {
  const { lang, setLang, t } = useI18n();
  const [mediaReady, setMediaReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const bgImage = settings.introImageUrl || HERO_INTRO_IMAGE;
  const videoUrl = settings.introVideoUrl?.trim() || '';
  const brandText = lang === 'hi' && settings.brandNameHi ? settings.brandNameHi : settings.brandName;
  const estLabel = lang === 'hi' ? settings.estLabelHi || 'नया कलेक्शन' : settings.estLabelEn || 'ESTD · NEW COLLECTION';
  const tagline = lang === 'hi' ? settings.taglineHi : settings.taglineEn;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handle = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handle);
    return () => mq.removeEventListener('change', handle);
  }, []);

  useEffect(() => {
    if (videoUrl) {
      setMediaReady(true);
      return;
    }
    const img = new Image();
    img.src = bgImage;
    if (img.complete) {
      setMediaReady(true);
      return;
    }
    img.onload = () => setMediaReady(true);
    img.onerror = () => setMediaReady(true);
  }, [bgImage, videoUrl]);

  const handleEnter = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => {
      onEnter();
    }, reducedMotion ? 80 : 680);
  };

  // Split words cleanly so multi-word names and Hindi matras render and wrap naturally
  const brandWords = brandText.trim().split(/\s+/);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-black text-[#F7F4EF] overflow-hidden select-none transition-opacity duration-700 ${
        leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Loading bar while background media loads */}
      {!mediaReady && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
          <div className="w-40 h-[2px] bg-white/15 overflow-hidden rounded-full">
            <div className="w-1/2 h-full bg-[#B8893B] loading-sweep" />
          </div>
        </div>
      )}

      {/* Background photo / looping muted video */}
      <div className="absolute inset-0">
        {videoUrl ? (
          <video
            src={videoUrl}
            autoPlay
            muted
            loop
            playsInline
            onCanPlay={() => setMediaReady(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={bgImage}
            alt={settings.brandName}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${mediaReady && !reducedMotion ? 'intro-ken-burns' : ''}`}
          />
        )}
      </div>

      {/* Bottom-to-top dark cinematic scrim + subtle vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.48) 45%, rgba(0,0,0,0.38) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at center, transparent 42%, rgba(0,0,0,0.62) 100%)',
        }}
      />

      {/* Subtle SVG film grain overlay */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none mix-blend-overlay"
      >
        <filter id="filmGrainFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#filmGrainFilter)" />
      </svg>

      {/* Thin cinematic letterbox bars that open when intro starts */}
      {mediaReady && !reducedMotion && (
        <>
          <div className="intro-letterbox-top absolute top-0 left-0 right-0 h-[10vh] bg-black z-30 pointer-events-none" />
          <div className="intro-letterbox-bottom absolute bottom-0 left-0 right-0 h-[10vh] bg-black z-30 pointer-events-none" />
        </>
      )}

      {/* Top controls: Language toggle + Skip button (NO owner login on intro) */}
      <div className="absolute top-0 left-0 right-0 z-40 flex items-center justify-between px-5 sm:px-8 pt-5 sm:pt-7">
        <div
          className="inline-flex items-center rounded-lg bg-black/45 backdrop-blur-sm border border-white/15 p-0.5 text-xs font-medium"
          role="group"
          aria-label="Language"
        >
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
              lang === 'en' ? 'bg-[#B8893B] text-white' : 'text-white/75 hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('hi')}
            className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
              lang === 'hi' ? 'bg-[#B8893B] text-white' : 'text-white/75 hover:text-white'
            }`}
          >
            हिं
          </button>
        </div>

        <button
          type="button"
          onClick={handleEnter}
          className="min-h-[40px] px-3 text-sm text-white/80 hover:text-white tracking-wide transition-colors whitespace-nowrap"
        >
          {t('skip')}
        </button>
      </div>

      {/* Centered staggered typography sequence */}
      <div className="relative z-20 h-full flex flex-col items-center justify-center text-center px-6">
        <p
          className={`text-xs sm:text-sm tracking-[0.26em] text-[#E4C994] mb-5 ${
            reducedMotion ? '' : 'intro-fade-up'
          }`}
          style={reducedMotion || !mediaReady ? undefined : { animationDelay: '0.5s' }}
        >
          {estLabel}
        </p>

        <h1
          className="font-display text-white font-semibold tracking-tight mb-4 max-w-4xl flex flex-wrap items-center justify-center gap-x-[0.28em]"
          style={{
            fontSize: brandText.length > 14 ? 'clamp(2.15rem, 6.4vw, 4.9rem)' : 'clamp(2.6rem, 8.5vw, 6.2rem)',
            lineHeight: lang === 'hi' ? 1.32 : 1.12,
            textWrap: 'balance',
          }}
        >
          {brandWords.map((word, wIdx) => (
            <span
              key={`${lang}-${wIdx}-${word}`}
              className={reducedMotion || !mediaReady ? 'inline-block' : 'intro-letter inline-block'}
              style={
                reducedMotion || !mediaReady
                  ? undefined
                  : { animationDelay: `${1.2 + wIdx * 0.18}s` }
              }
            >
              {word}
            </span>
          ))}
        </h1>

        <p
          className={`max-w-lg text-base sm:text-xl text-white/85 font-normal mb-10 ${
            reducedMotion ? '' : 'intro-fade-up'
          }`}
          style={reducedMotion || !mediaReady ? undefined : { animationDelay: '2.6s' }}
        >
          {tagline}
        </p>

        <div
          className={reducedMotion ? '' : 'intro-fade-up'}
          style={reducedMotion || !mediaReady ? undefined : { animationDelay: '3.4s' }}
        >
          <button
            type="button"
            onClick={handleEnter}
            className="intro-gold-btn min-h-[50px] px-9 py-3 rounded-xl border border-[#B8893B] bg-black/45 backdrop-blur-sm text-[#F7F4EF] font-medium tracking-wide hover:bg-[#B8893B] hover:text-white active:scale-[0.98] transition-all whitespace-nowrap"
          >
            {t('enterStore')}
          </button>
        </div>
      </div>
    </div>
  );
}
