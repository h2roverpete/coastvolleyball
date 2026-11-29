import {Swiper, SwiperSlide} from "swiper/react";
import {Autoplay, Virtual} from "swiper/modules";
import React, {useEffect, useLayoutEffect, useRef, useState} from "react";
import {BsChevronLeft, BsChevronRight, BsFullscreen, BsFullscreenExit, BsPause, BsPlay} from "react-icons/bs";
import {createPortal} from 'react-dom';
import 'swiper/css';

export default function Gallery({gallerySite, galleryPhotos, onPhotoChanged}) {

  // states
  const [isFullscreen, setFullscreen] = useState(false);
  const [isPlaying, setPlaying] = useState(false);
  const [swiper, setSwiper] = useState(null);

  // refs
  const galleryFrameRef = useRef(null);
  const swiperRef = useRef(null);

  // portal wrapper
  const [portalHost] = useState(() => {
    const element = document.createElement('div')
    element.classList.add('GalleryFrame');
    return element;
  });

  const supportsFullscreen = document.fullscreenEnabled;

  useLayoutEffect(() => {
    // manage fullscreen mode
    if (supportsFullscreen) {
      if (galleryFrameRef.current && portalHost.parentNode !== galleryFrameRef.current) {
        // only set initial parent, native fullscreen handles the rest
        galleryFrameRef.current?.appendChild(portalHost);
      }
    } else {
      // no native fullscreen, so re-parent gallery portal each time fullscreen state changes
      const targetContainer = isFullscreen ? document.querySelector('.Site') : galleryFrameRef.current;
      targetContainer?.appendChild(portalHost);
      return () => {
        // cleanup on unmount
        if (portalHost.parentNode) {
          portalHost.parentNode.removeChild(portalHost);
        }
      };
    }
  }, [galleryFrameRef, isFullscreen, portalHost, supportsFullscreen]);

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
      galleryFrameRef.current.appendChild(portalHost);
      setFullscreen(false);
    }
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

  function handleSwiper(s) {
    s.autoplay.stop(); // make autoplay initially paused
    setSwiper(s);
  }

  function handleSlideChange(s) {
    setSwiper(s);
    onPhotoChanged?.(galleryPhotos[s.realIndex]);
  }

  function togglePlayback() {
    if (isPlaying) {
      swiper.autoplay.stop();
    } else {
      swiper.slideNext();
      swiper.autoplay.start();
    }
  }

  return <>
    <div ref={galleryFrameRef} className="mt-3"/>
    {portalHost && galleryPhotos?.length > 0 &&
      createPortal(<>
        <Swiper
          modules={[Virtual, Autoplay]}
          speed={600}
          onSlideChange={handleSlideChange}
          slidesPerView={1}
          virtual={{
            enabled: true,
            addSlidesBefore: 2,
            addSlidesAfter: 2,
          }}
          className="GallerySwiper"
          ref={swiperRef}
          autoplay={{
            delay: 3000,
            loop: true,
          }}
          onSwiper={handleSwiper}
          onAutoplayStart={() => setPlaying(true)}
          onAutoplayStop={() => setPlaying(false)}
        >
          {gallerySite && galleryPhotos?.map((photo, index) =>
            <SwiperSlide key={photo.PhotoID} virtualIndex={index} className="GallerySlide">
              <img
                className={'GalleryPhoto'}
                src={photo.PhotoFile ? `${gallerySite.SiteRootUrl}/${photo.PhotoFile}` : `${gallerySite.SiteRootUrl}/images/gallery/${photo.SubDirectory.toString().padStart(3, '0')}/${photo.PhotoLarge}`}
                alt={photo.PhotoDescription}
              />
            </SwiperSlide>
          )}
        </Swiper>
        <BsChevronLeft
          visibility={isPlaying ? 'hidden' : swiper?.isBeginning ? 'hidden' : 'visible'}
          role={'button'}
          className={'GalleryNavigationControl GalleryArrowLeft'}
          onClick={() => swiper.slidePrev()}
        />
        <BsChevronRight
          visibility={isPlaying ? 'hidden' : swiper?.isEnd ? 'hidden' : 'visible'}
          role={'button'}
          className={'GalleryNavigationControl GalleryArrowRight'}
          onClick={() => swiper.slideNext()}
        />
        {isPlaying ?
          <BsPause
            className={'GalleryNavigationControl GalleryPause'}
            role={'button'}
            onClick={togglePlayback}
          />
          :
          <BsPlay
            className={'GalleryNavigationControl GalleryPlay'}
            role={'button'}
            onClick={togglePlayback}
          />
        }
        {
          isFullscreen ?
            <BsFullscreenExit
              className={'GalleryNavigationControl GalleryFullscreen'}
              role={'button'}
              onClick={exitFullscreen}
            />
            :
            <BsFullscreen
              className={'GalleryNavigationControl GalleryFullscreen'}
              role={'button'}
              onClick={requestFullscreen}
            />
        }
      </>, portalHost)
    }
  </>
}