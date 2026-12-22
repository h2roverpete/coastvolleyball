import {useEffect, useRef} from 'react';
import './ParallaxImage.css';

/**
 * Display an image with parallax effect.
 * Designed to work on all browsers: mobile and desktop.
 *
 * @param {String} imageUrl             Image to display.
 * @param {Number} [speed]              Speed of parallax effect.
 * @param {String} [className]          Class name for image element.
 * @param {String} [scrollSelector]     Selector to use to find the scroll container. If undefined, window scroll is used.
 * @param {'top'|'bottom'} [from]       Direction to start effect from.
 * @param {[JSX.Element]}children       Child elements.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export function ParallaxImage(
  {
    imageUrl,
    speed = 0.5,
    className = '',
    scrollSelector,
    from = 'bottom',
    children
  }
) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const eventSource = scrollSelector ? document.querySelector(scrollSelector) : window;

    // Respect user accessibility settings
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let ticking = false;
    let rafId = null;

    const updateParallax = () => {
      const rect = el.getBoundingClientRect();
      const viewHeight = eventSource.clientHeight;

      if (rect.bottom > 0 && rect.top < viewHeight) {
        let progress = ((viewHeight - rect.top) / (viewHeight + rect.height)) * 2 - 1;
        let offset = progress * rect.height * speed;
        el.style.setProperty('--parallax-y', `${offset.toFixed(2)}px`);
        console.debug(`Parallax offset: ${offset}`);
      }

      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        rafId = requestAnimationFrame(updateParallax);
        ticking = true;
      }
    };


    eventSource.addEventListener('scroll', handleScroll, {passive: true});
    eventSource.addEventListener('resize', handleScroll, {passive: true});
    updateParallax(); // Set initial position on mount

    return () => {
      eventSource.removeEventListener('scroll', handleScroll);
      eventSource.removeEventListener('resize', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={containerRef}
      className={`ParallaxImage ${className}`.trim()}
      style={{backgroundImage: `url("${imageUrl}")`}}
    >
      {children}
    </div>
  );
}
