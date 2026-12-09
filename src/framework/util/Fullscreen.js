import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import './Fullscreen.css';

/**
 * API for full screen context
 *
 * @typedef FullscreenApi
 *
 * @property {Boolean} isFullscreen
 * @property {function():void} requestFullscreen
 * @property {function():void} exitFullscreen
 */

export const FullscreenContext = createContext(/** @type {FullscreenApi} */{});

/**
 * Class for making content that can fill the screen.
 *
 * On desktop browsers that support fullscreen for any element, the native fullscreen will be used.
 * A CSS based "pseudo-fullscreen" is used on mobile browsers that don't support the fullscreen browser API.
 *
 * This component creates a portal host <div> element that is able to move to fullscreen display
 * and back into the layout, regardless of the browser.
 *
 * Create your portal node as a child of <Fullscreen> after the onPortalHost callback is called.
 * Child components can useFullscreenContext() to access fullscreen state and switching functions.
 *
 * @example
 *
 * function MyFullscreenComponent({...}) {
 *  ...
 *  const [portalHost, setPortalHost] = useState(null);
 *  const [fullscreenApi, setFullscreenApi] = useState(null);
 *  return <Fullscreen onPortalHost={setPortalHost} onApi={setFullscreenApi} className={'MyFullscreenWrapperClass'}>
 *     {portalHost && createPortal(<>
 *       ... component implementation, use fullscreenApi as needed ...
 *     </>, portalHost)}
 *  </Fullscreen>
 * }
 *
 * Properties & event handlers of the portal host <div> element returned by onPortalHost().
 *
 * @param {String} [className] Class name for the portal host <div>.
 * @param {String} [fullscreenClassName]  Class name added to host <div> when fullscreen, for fine-tuning.
 * @param {Partial<CSSProperties>} [style]  Style to apply to the portal host <div>.
 * @param {function(MouseEvent):void} [onMouseOver] Mouse event handler for the portal host <div>
 * @param {function(MouseEvent):void} [onMouseLeave] Mouse event handler for the portal host <div>
 * @param {function(MouseEvent):void} [onDragEnter] Mouse event handler for the portal host <div>
 * @param {function(MouseEvent):void} [onDragLeave] Mouse event handler for the portal host <div>
 *
 * Portal host <div> element
 *
 * @param {Dispatch<SetStateAction<HTMLDivElement>>} onPortalHost Pass in a state setter to receive the second param to createPortal().
 * @param {RefObject<HTMLDivElement>} [ref] Reference to the portal host <div> element
 *
 * Other params
 *
 * @param {Dispatch<SetStateAction<FullscreenApi>>} [onApi] Pass in a state setter to receive the fullscreen API (same as the context provided by useFullscreenContext())
 * @param {function(Boolean):void} [onFullscreenChange] Receive callbacks when fullscreen state changes.
 * @param {ReactNode} children  Child elements, should only contain the element created by createPortal()
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function Fullscreen(
  {
    ref,
    className,
    style,
    children,
    onPortalHost,
    onApi,
    onFullscreenChange,
    fullscreenClassName = 'Fullscreen',
    onMouseLeave,
    onMouseOver,
    onDragEnter,
    onDragLeave,
  }
) {

  const [isFullscreen, setFullscreen] = useState(false);
  const [hasNativeFullscreen, setHasNativeFullscreen] = useState(false);
  const containerRef = useRef(null);

  // portal wrapper
  const [portalHost] = useState(() => {
    const element = document.createElement('div')
    setHasNativeFullscreen(document.fullscreenEnabled); // comment out to force non-native on desktop
    if (className) {
      className.split(' ').forEach((name) => {
        element.classList.add(name)
      });
    }
    if (style) {
      Object.assign(element.style, style);
    }
    if (ref) {
      ref.current = element;
    }
    element.onmouseover = onMouseOver;
    element.onmouseleave = onMouseLeave;
    element.ondragenter = onDragEnter;
    element.ondragleave = onDragLeave;
    return element;
  });

  useEffect(() => {
    // update portal host when set
    onPortalHost?.(portalHost);
  }, [portalHost, onPortalHost]);

  useLayoutEffect(() => {
    // manage fullscreen mode
    if (hasNativeFullscreen) {
      if (containerRef.current && portalHost.parentNode !== containerRef.current) {
        // only set initial parent, native fullscreen handles the rest
        containerRef.current?.appendChild(portalHost);
      }
    } else {
      // no native fullscreen, so re-parent gallery portal each time fullscreen state changes
      const targetContainer = isFullscreen ? document.querySelector('.Site') : containerRef.current;
      targetContainer?.appendChild(portalHost);
      return () => {
        // cleanup on unmount
        if (portalHost.parentNode) {
          portalHost.parentNode.removeChild(portalHost);
        }
      };
    }
  }, [containerRef, isFullscreen, portalHost, hasNativeFullscreen]);

  const requestFullscreen = useCallback(async () => {
    if (hasNativeFullscreen) {
      await portalHost.requestFullscreen();
      // let event listener handle fullscreen flag
    } else {
      if (fullscreenClassName) {
        portalHost.classList.add(fullscreenClassName);
      }
      document.body.appendChild(portalHost);
      setFullscreen(true);
    }
  }, [portalHost, setFullscreen, hasNativeFullscreen, fullscreenClassName]);

  const exitFullscreen = useCallback(async () => {
    if (hasNativeFullscreen) {
      await document.exitFullscreen();
      // let event listener handle fullscreen flag
    } else {
      if (fullscreenClassName) {
        portalHost.classList.remove(fullscreenClassName);
      }
      containerRef.current.appendChild(portalHost);
      setFullscreen(false);
    }
  }, [portalHost, setFullscreen, hasNativeFullscreen, fullscreenClassName]);

  const fullscreenContext = useMemo(() => {
    return {
      isFullscreen: isFullscreen,
      requestFullscreen: requestFullscreen,
      exitFullscreen: exitFullscreen,
    }
  }, [isFullscreen, requestFullscreen, exitFullscreen]);

  const handleFullscreenChange = useCallback(() => {
    // respond to a native fullscreen change event
    const isFullscreen = document.fullscreenElement !== null;
    // adjust class name to match fullscreen state
    setFullscreen(isFullscreen);
    if (fullscreenClassName && isFullscreen) {
      portalHost.classList.add(fullscreenClassName);
    } else if (fullscreenClassName && !isFullscreen) {
      portalHost.classList.remove(fullscreenClassName);
    }

  }, [setFullscreen]);

  useEffect(() => {
    if (hasNativeFullscreen) {
      // when fullscreen is supported, keep flag in sync with actual state
      document.addEventListener('fullscreenchange', handleFullscreenChange);
      return () => {
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
      }
    }
  }, [handleFullscreenChange, hasNativeFullscreen]);

  useEffect(() => {
    // notify listener when fullscreen changes
    onFullscreenChange?.(isFullscreen);
  }, [isFullscreen, onFullscreenChange]);

  useEffect(() => {
    // refresh the api when fullscreen mode changes
    if (portalHost && onApi) {
      onApi(fullscreenContext);
    }
  }, [fullscreenContext, onApi, isFullscreen, portalHost]);

  return <FullscreenContext value={fullscreenContext}>
    <div className={'FullscreenContainer'} ref={containerRef}/>
    {children}
  </FullscreenContext>;
}

/**
 * Utilities for fullscreen content.
 * @returns {FullscreenApi}}
 */
export function useFullscreenContext() {
  return useContext(FullscreenContext)
}

/**
 * Utility function for fixing swiper layouts when transitioning to/from fullscreen display.
 * @param swiper  Swiper to fix (pass the swiper API, not the React Element)
 */
export function fixSwiperLayout(swiper) {
  if (swiper && !swiper.destroyed) {
    setTimeout(() => {
      // need to use setTimeout, requestAnimationFrame timing is too fast
      // kick the layout by switching slides
      if (swiper.slides.length > 1) {
        const current = swiper.activeIndex;
        const tempIndex = current === 0 ? 1 : current - 1;
        swiper.slideTo(tempIndex, 0, false);
        swiper.slideTo(current, 0, false);
      }
    }, 100);
  }
}