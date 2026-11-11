import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_VIDEO_AD_SETTINGS, type VideoAdTrigger } from '@simtest/shared';
import VideoAdModal from '@/components/VideoAdModal';
import Spinner from '@/components/Spinner';
import { useAdsConfig } from '@/hooks/useAdsConfig';
import { useVideoInterstitial } from '@/hooks/useVideoInterstitial';

interface Props {
  trigger: VideoAdTrigger;
  children: ReactNode;
}

/**
 * Enforces the video interstitial before ad-gated pages (exam review, practice
 * session) render when opened directly via URL/bookmark instead of through the
 * in-app button that already played the ad. In-app navigations pass
 * `location.state.adCleared` so the ad is not re-evaluated.
 */
export default function VideoAdGate({ trigger, children }: Props) {
  const location = useLocation();
  const { config, loaded } = useAdsConfig();
  const interstitial = useVideoInterstitial();
  const adCleared = (location.state as { adCleared?: boolean } ?? {}).adCleared ?? false;

  const [resolved, setResolved] = useState(adCleared);
  const [videoOpen, setVideoOpen] = useState(false);
  const decidedRef = useRef(false);

  useEffect(() => {
    if (decidedRef.current || resolved) return;
    if (adCleared) {
      decidedRef.current = true;
      setResolved(true);
      return;
    }
    // Wait for ads config so a cold bookmark load can't slip through while enabled/consent are unknown.
    if (!loaded) return;
    decidedRef.current = true;
    if (interstitial.shouldShow(trigger)) {
      interstitial.markShown();
      setVideoOpen(true);
    } else {
      setResolved(true);
    }
  }, [adCleared, loaded, resolved, interstitial, trigger]);

  if (resolved) return <>{children}</>;

  return (
    <>
      <VideoAdModal
        open={videoOpen}
        trigger={trigger}
        config={config.video ?? DEFAULT_VIDEO_AD_SETTINGS}
        testMode={config.testMode}
        onClose={() => {
          setVideoOpen(false);
          setResolved(true);
        }}
      />
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner />
      </div>
    </>
  );
}
