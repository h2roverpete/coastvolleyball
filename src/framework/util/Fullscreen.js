import {createContext, useContext, useEffect, useLayoutEffect, useRef, useState} from "react";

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
 *  const [portalHost, setPortalHost] = useState(null);
 *  const [fullscreenApi, setFullscreenApi] = useState(null);
 *  return <Fullscreen onPortalHost={setPortalHost} onApi={setFullscreenApi} className={'MyFullscreenWrapperClass'}>
 *     {portalHost && createPortal(<>
 *       ... component implementation, use fullscreenApi as needed ...
 *     </>, portalHost)}
 *  </Fullscreen>
 * }
 *
 * @param {String} className  Class name for the portal host <div> element created by this component.
 * @param {ReactNode} children  Child elements.
 * @param {Dispatch<SetStateAction<HTMLDivElement>>} onPortalHost Pass in a state setter to receive the second param to createPortal().
 * @param {Dispatch<SetStateAction<FullscreenApi>>} onApi Pass in a state setter to receive the fullscreen API (same as the context provided by useFullscreenContext())
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function Fullscreen({className, children, onPortalHost, onApi}) {

  const [isFullscreen, setFullscreen] = useState(false);
  const containerRef = useRef(null);

  // portal wrapper
  const [portalHost] = useState(() => {
    const element = document.createElement('div')
    if (className) {
      element.classList.add(className);
    }
    return element;
  });

  useEffect(() => {
    // update portal host when set
    onPortalHost?.(portalHost);
  },[portalHost,onPortalHost]);

  const supportsFullscreen = document.fullscreenEnabled;

  useLayoutEffect(() => {
    // manage fullscreen mode
    if (supportsFullscreen) {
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
  }, [containerRef, isFullscreen, portalHost, supportsFullscreen]);

  async function requestFullscreen() {
    if (supportsFullscreen) {
      await portalHost.requestFullscreen();
      // let event listener handle fullscreen flag
    } else {
      portalHost.classList.add('GalleryFullscreen');
      document.body.appendChild(portalHost);
      setFullscreen(true);
    }
  }

  async function exitFullscreen() {
    if (supportsFullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        // let event listener handle fullscreen flag
      }
    } else {
      portalHost.classList.remove('GalleryFullscreen');
      containerRef.current.appendChild(portalHost);
      setFullscreen(false);
    }
  }

  const fullscreenContext = {
    isFullscreen: isFullscreen,
    requestFullscreen: requestFullscreen,
    exitFullscreen: exitFullscreen,
  }

  useEffect(() => {
    if (document.fullscreenEnabled) {
      // when fullscreen is supported, keep flag in sync with actual state
      document.addEventListener('fullscreenchange', onFullscreenChange);

      function onFullscreenChange() {
        setFullscreen(document.fullscreenElement !== null);
      }
    }
  }, []);

  useEffect(() => {
    // refresh the api when fullscreen mode changes
    if (portalHost && onApi) {
      onApi(fullscreenContext);
    }
  }, [portalHost, onApi, isFullscreen]);

  return <FullscreenContext value={fullscreenContext}>
    <div ref={containerRef}/>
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