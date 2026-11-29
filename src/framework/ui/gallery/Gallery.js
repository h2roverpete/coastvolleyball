import {Swiper, SwiperSlide, useSwiper} from "swiper/react";
import {Autoplay, Virtual} from "swiper/modules";
import React, {useLayoutEffect, useRef, useState} from "react";
import {BsChevronLeft, BsChevronRight, BsFullscreen, BsFullscreenExit, BsPause, BsPlay} from "react-icons/bs";
import {createPortal} from 'react-dom';
import 'swiper/css';

export default function Gallery({gallerySite, galleryPhotos, onSlide}) {

  // states
  const [isFullscreen, setFullscreen] = useState(false);
  const [isPlaying, setPlaying] = useState(false);
  const supportsFullscreen = document.fullscreenEnabled;

  // refs
  const galleryFrameRef = useRef(null);
  const swiperRef = useRef(null);

  // portal wrapper
  const [portalHost] = useState(() => {
    const element = document.createElement('div')
    element.classList.add('GalleryFrame');
    return element;
  });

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
  }, [galleryFrameRef, isFullscreen, portalHost]);

  async function requestFullscreen() {
    if (supportsFullscreen) {
      await swiperRef.current.requestFullscreen();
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

  if (document.fullscreenEnabled) {
    // when fullscreen is supported, keep flag in sync with actual state
    document.addEventListener('fullscreenchange', onFullscreenChange);

    function onFullscreenChange() {
      setFullscreen(document.fullscreenElement !== null);
    }
  }

  function GalleryNavigation() {
    const swiper = useSwiper();

    function togglePlayback() {
      if (isPlaying) {
        swiper.autoplay.stop();
      } else {
        swiper.slideNext();
        swiper.autoplay.start();
      }
    }

    return <div className="GalleryNavigation">
      <BsChevronLeft
        visibility={isPlaying ? 'hidden' : swiper.isBeginning ? 'hidden' : 'visible'}
        role={'button'}
        className={'GalleryArrow GalleryArrowLeft'}
        onClick={() => swiper.slidePrev()}
      />
      <BsChevronRight
        visibility={isPlaying ? 'hidden' : swiper.isEnd ? 'hidden' : 'visible'}
        role={'button'}
        className={'GalleryArrow GalleryArrowRight'}
        onClick={() => swiper.slideNext()}
      />
      {isPlaying ?
        <BsPause
          className={'GalleryArrow GalleryPause'}
          role={'button'}
          onClick={togglePlayback}
        />
        :
        <BsPlay
          className={'GalleryArrow GalleryPlay'}
          role={'button'}
          onClick={togglePlayback}
        />
      }
      {
        isFullscreen ?
          <BsFullscreenExit
            className={'GalleryArrow GalleryFullscreen'}
            role={'button'}
            onClick={exitFullscreen}
          />
          :
          <BsFullscreen
            className={'GalleryArrow GalleryFullscreen'}
            role={'button'}
            onClick={requestFullscreen}
          />
      }
    </div>
  }

  return <>
    <div ref={galleryFrameRef}/>
    {portalHost &&
      createPortal(
        <Swiper
          modules={[Virtual, Autoplay]}
          speed={600}
          onSlideChange={onSlide}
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
          onSwiper={(s) => {
            s.autoplay.stop(); // make autoplay initially paused
          }}
          onAutoplayStart={() => setPlaying(true)}
          onAutoplayStop={() => setPlaying(false)}
        >
          {galleryPhotos?.map((photo, index) =>
            <SwiperSlide key={photo.PhotoID} virtualIndex={index} className="GallerySlide">
              <img
                className={'GalleryPhoto'}
                src={photo.PhotoFile ? `${gallerySite.SiteRootUrl}/${photo.PhotoFile}` : `${gallerySite.SiteRootUrl}/images/gallery/${photo.SubDirectory.toString().padStart(3, '0')}/${photo.PhotoLarge}`}
                alt={photo.PhotoDescription}
              />
            </SwiperSlide>
          )}
          <GalleryNavigation/>
        </Swiper>
        , portalHost)
    }
  </>
}