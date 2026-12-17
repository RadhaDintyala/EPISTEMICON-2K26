import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const BUTTON_SELECTOR = [
  'button',
  'a.btn-primary-clean',
  'a[class*="rounded-lg"][class*="border"]',
  'a[class*="rounded-lg"][class*="bg-"]',
].join(', ');

/**
 * Attaches GSAP ScrollTrigger entrance animations to every button and button-styled CTA
 * across the application, respecting prefers-reduced-motion and cleaning up on route changes.
 */
export function useButtonScrollTriggers() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const boundElements = new WeakSet();
    const createdTweens = [];
    let rafId = null;

    const bindElement = (el) => {
      if (boundElements.has(el)) return;
      if (el.getClientRects().length === 0) return;
      boundElements.add(el);

      const computedOpacity = parseFloat(window.getComputedStyle(el).opacity);
      const targetOpacity = Number.isFinite(computedOpacity) ? computedOpacity : 1;
      const isFixedOrOverlay = Boolean(el.closest('header, [role="dialog"], .fixed'));

      const tweenVars = {
        opacity: targetOpacity,
        y: 0,
        scale: 1,
        duration: isFixedOrOverlay ? 0.28 : 0.4,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        onStart: () => {
          el.setAttribute('data-gsap-animating', 'true');
        },
        onComplete: () => {
          el.removeAttribute('data-gsap-animating');
        },
      };

      if (!isFixedOrOverlay) {
        tweenVars.scrollTrigger = {
          trigger: el,
          start: 'top 96%',
          once: true,
        };
      }

      const tween = gsap.fromTo(
        el,
        { opacity: 0, y: isFixedOrOverlay ? 6 : 12, scale: 0.98 },
        tweenVars
      );
      createdTweens.push(tween);
    };

    const scanAndBind = () => {
      const elements = document.querySelectorAll(BUTTON_SELECTOR);
      let newlyBound = false;
      elements.forEach((el) => {
        if (!boundElements.has(el) && el.getClientRects().length > 0) {
          bindElement(el);
          newlyBound = true;
        }
      });
      if (newlyBound) {
        ScrollTrigger.refresh();
      }
    };

    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        scanAndBind();
      });
    };

    // Initial scan after current render settles
    scheduleScan();

    // Observe dynamic routes, tabs, async data loads, and modals
    const observer = new MutationObserver(() => {
      scheduleScan();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      observer.disconnect();
      createdTweens.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      });
      document.querySelectorAll('[data-gsap-animating="true"]').forEach((el) => {
        el.removeAttribute('data-gsap-animating');
        gsap.set(el, { clearProps: 'transform,opacity' });
      });
    };
  }, [pathname]);
}

export function ButtonScrollTriggerController() {
  useButtonScrollTriggers();
  return null;
}
