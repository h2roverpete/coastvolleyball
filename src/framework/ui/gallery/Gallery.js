import {Swiper, SwiperSlide} from "swiper/react";
import {Autoplay, EffectFade, Navigation} from "swiper/modules";
import React, {useEffect, useRef, useState} from "react";
import {BsChevronLeft, BsChevronRight, BsFullscreen, BsFullscreenExit, BsPause, BsPlay} from "react-icons/bs";
import 'swiper/css';
import 'swiper/css/effect-fade';
import Fullscreen from "../../util/Fullscreen";
import {createPortal} from "react-dom";

export default function Gallery({gallerySite, gallery, galleryPhotos, onPhotoChanged}) {

  // states
  const [isPlaying, setPlaying] = useState(false);
  const [fullscreenApi, setFullscreenApi] = useState(/** @type FullscreenApi */ null);
  const [portalHost, setPortalHost] = useState(/** @type HTMLDivElement */ null);

  // refs
  const swiperRef = useRef(null);
  const galleryFrameRef = useRef(null);

  function handleSwiper(s) {
    // initial callback to set swiper
    s.autoplay.stop(); // make autoplay initially paused
    swiperRef.current = s;
  }

  function handleSlideChange(s) {
    // update current photo on slide changes
    onPhotoChanged?.(galleryPhotos[s.realIndex]);
  }

  function togglePlayback() {
    if (isPlaying) {
      swiperRef.current?.autoplay.stop();
      setPlaying(false);
    } else {
      swiperRef.current?.slideNext();
      swiperRef.current?.autoplay.start();
      setPlaying(true)
    }
  }

  useEffect(() => {
    if (galleryFrameRef.current && gallery?.GalleryAspectRatio) {
      const element = document.querySelector(`.GalleryFrame.Gallery${gallery.GalleryID}`);
      element.style.setProperty('aspect-ratio', gallery.GalleryAspectRatio);
    }
  }, [galleryFrameRef, gallery]);

  return <>{gallery && <Fullscreen
    onApi={setFullscreenApi}
    onPortalHost={setPortalHost}
    className={`GalleryFrame Gallery${gallery.GalleryID}`}
    ref={galleryFrameRef}
  >
    {portalHost && createPortal(<>
      <Swiper
        modules={[Autoplay, Navigation, EffectFade]}
        effect="fade"
        fadeEffect={{
          crossFade: true
        }}
        speed={600}
        onSlideChange={handleSlideChange}
        slidesPerView={1}
        navigation={{
          prevEl: `.Gallery${gallery.GalleryID}.GalleryArrowLeft`,
          nextEl: `.Gallery${gallery.GalleryID}.GalleryArrowRight`,
          disabledClass: 'GalleryNavigationDisabled'
        }}
        className={`GallerySwiper`}
        autoplay={{
          delay: 3000,
          loop: true,
        }}
        onSwiper={handleSwiper}
        resizeObserver={true}
      >
        {gallerySite && galleryPhotos?.map((photo) =>
          <SwiperSlide key={photo.PhotoID} className="GallerySlide">
            <img
              loading={'lazy'}
              className={'GalleryPhoto'}
              style={{
                objectFit: gallery.GalleryObjectFit || 'contain'
              }}
              src={photo.PhotoFile ? `${gallerySite.SiteRootUrl}/${photo.PhotoFile}` : `${gallerySite.SiteRootUrl}/images/gallery/${photo.SubDirectory.toString().padStart(3, '0')}/${photo.PhotoLarge}`}
              alt={photo.PhotoDescription}
            />
          </SwiperSlide>
        )}
      </Swiper>
      <div className={`ImageControls`}>
        <BsChevronLeft
          role={'button'}
          className={`Gallery${gallery.GalleryID} GalleryNavigationControl GalleryArrowLeft${isPlaying ? ' Autoplay' : ''}`}
        />
        <BsChevronRight
          role={'button'}
          className={`Gallery${gallery.GalleryID} GalleryNavigationControl GalleryArrowRight${isPlaying ? ' Autoplay' : ''}`}
        />
        {swiperRef.current?.autoplay.running ?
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
        {fullscreenApi && <>
          {fullscreenApi.isFullscreen ?
            <BsFullscreenExit
              className={'GalleryNavigationControl GalleryFullscreen'}
              role={'button'}
              onClick={fullscreenApi.exitFullscreen}
            />
            :
            <BsFullscreen
              className={'GalleryNavigationControl GalleryFullscreen'}
              role={'button'}
              onClick={fullscreenApi.requestFullscreen}
            />
          }
        </>}
      </div>
    </>, portalHost)}
  </Fullscreen>}</>
}