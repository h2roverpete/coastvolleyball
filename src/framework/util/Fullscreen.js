import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";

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
 * @typedef FullscreenConfig
 *
 * @property {String} event
 * @property {String} element
 * @property {String} requestFunction
 * @property {String} exitFunction
 * @property {String} enabled
 */

/**
 * Browser specific configurations for fullscreen.
 *
 * @type {[FullscreenConfig]}
 */
const fullscreenConfigs = [
  { /* chrome */
    event: 'fullscreenchange',
    element: 'fullscreenElement',
    requestFunction: 'requestFullscreen',
    exitFunction: 'exitFullscreen',
    enabled: 'fullscreenEnabled'
  },
  { /* webkit */
    event: 'webkitfullscreenchange',
    element: 'webkitFullscreenElement',
    requestFunction: 'webkitRequestFullscreen',
    exitFunction: 'webkitExitFullscreen',
    enabled: 'webkitFullscreenEnabled'
  },
  { /* mozilla */
    event: 'mozfullscreenchange',
    element: 'mozFullscreenElement',
    requestFunction: 'mozRequestFullscreen',
    exitFunction: 'mozCancelFullScreen',
    enabled: 'mozFullscreenEnabled'
  },
  { /* mozilla */
    event: 'MSFullscreenChange',
    element: 'msFullscreenElement',
    requestFunction: 'msRequestFullscreen',
    exitFunction: 'msExitFullscreen',
    enabled: 'msFullscreenEnabled'
  },
];
const currentConfig = fullscreenConfigs.find((config) => document[config.enabled]);
const supportsFullscreen = currentConfig !== null;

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
 * @param {function(Boolean):void} [onFullscreenChange] Receive callbacks when fullscreen state changes.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function Fullscreen({className, children, onPortalHost, onApi, onFullscreenChange}) {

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
  }, [portalHost, onPortalHost]);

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
  }, [containerRef, isFullscreen, portalHost]);

  const requestFullscreen = useCallback(async () => {
    if (supportsFullscreen) {
      await portalHost[currentConfig.requestFunction]();
      // let event listener handle fullscreen flag
    } else {
      portalHost.classList.add('GalleryFullscreen');
      document.body.appendChild(portalHost);
      setFullscreen(true);
      onFullscreenChange?.(true);
    }
  }, [portalHost, setFullscreen, onFullscreenChange]);

  const exitFullscreen = useCallback(async () => {
    if (supportsFullscreen) {
      if (document[currentConfig.element]) {
        await document[currentConfig.exitFunction](portalHost);
        // let event listener handle fullscreen flag
      }
    } else {
      portalHost.classList.remove('GalleryFullscreen');
      containerRef.current.appendChild(portalHost);
      setFullscreen(false);
      onFullscreenChange?.(false);
    }
  }, [portalHost, setFullscreen, onFullscreenChange]);


  const fullscreenContext = useMemo(() => {
    return {
      isFullscreen: isFullscreen,
      requestFullscreen: requestFullscreen,
      exitFullscreen: exitFullscreen,
    }
  }, [isFullscreen, requestFullscreen, exitFullscreen]);

  const handleFullscreenChange = useCallback(() => {
    // respond to a native fullscreen change event
    // timing doesn't work properly if this is wrapped in useCallback()
    setFullscreen(document[currentConfig.element] !== null);
    onFullscreenChange?.(document[currentConfig.element] !== null);
  }, [setFullscreen, onFullscreenChange]);

  useEffect(() => {
    if (supportsFullscreen && currentConfig) {
      // when fullscreen is supported, keep flag in sync with actual state
      document.addEventListener(currentConfig.event, handleFullscreenChange);
      return () => {
        document.removeEventListener(currentConfig.event, handleFullscreenChange);
      }
    }
  }, [handleFullscreenChange]);

  useEffect(() => {
    // refresh the api when fullscreen mode changes
    if (portalHost && onApi) {
      onApi(fullscreenContext);
    }
  }, [fullscreenContext, onApi, isFullscreen, portalHost]);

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