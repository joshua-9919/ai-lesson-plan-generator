'use client';
import { useEffect } from 'react';
import siteConfig from '../lib/site-config.json';

type Tags = {
  ga4?: string; gtm?: string; clarity?: string; cloudflare?: string;
  plausible?: { src: string; domain: string };
};
type Queue = ((...args: unknown[]) => void) & { q?: IArguments[] };

export default function Measurement() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return;
    const tags = (siteConfig as { analyticsTags?: Tags }).analyticsTags;
    if (!tags) return;
    const w = window as Window & { dataLayer?: unknown[]; gtag?: Queue; clarity?: Queue };
    function load(src: string, setup?: (script: HTMLScriptElement) => void) {
      if (Array.from(document.scripts).some(script => script.src === src)) return;
      const script = document.createElement('script');
      script.async = true;
      script.src = src;
      setup?.(script);
      document.head.appendChild(script);
    }
    const { ga4, gtm, clarity, cloudflare, plausible } = tags;
    // Start the container before other integrations can touch its shared queue.
    if (gtm) load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`, () => {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    });
    if (ga4) load(`https://www.googletagmanager.com/gtag/js?id=${ga4}`, () => {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () { w.dataLayer!.push(arguments); };
      w.gtag('js', new Date());
      w.gtag('config', ga4);
    });
    if (clarity) load(`https://www.clarity.ms/tag/${clarity}`, () => {
      w.clarity = w.clarity || function () {
        (w.clarity!.q = w.clarity!.q || []).push(arguments);
      };
    });
    if (cloudflare) load('https://static.cloudflareinsights.com/beacon.min.js', script => {
      script.setAttribute('data-cf-beacon', JSON.stringify({ token: cloudflare }));
    });
    if (plausible?.domain) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === 'https:') load(url.href, script => {
          script.setAttribute('data-domain', plausible.domain);
        });
      } catch { /* Ignore malformed configuration. */ }
    }
  }, []);
  return null;
}
