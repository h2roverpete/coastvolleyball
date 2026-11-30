import {Swiper, SwiperSlide} from "swiper/react";
import {Autoplay, EffectFade, Navigation, Virtual} from "swiper/modules";
import React, {useState} from "react";
import {BsChevronLeft, BsChevronRight, BsFullscreen, BsFullscreenExit, BsPause, BsPlay} from "react-icons/bs";
import 'swiper/css';
import 'swiper/css/effect-fade';
import Fullscreen from "../../util/Fullscreen";
import {createPortal} from "react-dom";

export default function Gallery({gallerySite, galleryPhotos, onPhotoChanged}) {

  // states
  const [isPlaying, setPlaying] = useState(false);
  const [swiper, setSwiper] = useState(null);
  const [fullscreenApi, setFullscreenApi] = useState(/** @type FullscreenApi */ null);
  const [portalHost, setPortalHost] = useState(/** @type HTMLDivElement */ null);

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
      setPlaying(false);
    } else {
      swiper.slideNext();
      swiper.autoplay.start();
      setPlaying(true)
    }
  }

  return <Fullscreen
    onApi={setFullscreenApi}
    onPortalHost={setPortalHost}
    className={'GalleryFrame'}
  >
    {portalHost && createPortal(<>
      <Swiper
        modules={[Virtual, Autoplay, Navigation, EffectFade]}
        effect="fade"
        fadeEffect={{
          crossFade: true
        }}
        allowTouchMove={false}
        speed={600}
        onSlideChange={handleSlideChange}
        slidesPerView={1}
        virtual={{
          enabled: true,
          addSlidesBefore: 2,
          addSlidesAfter: 2,
        }}
        navigation={{
          prevEl: '.GalleryArrowLeft',
          nextEl: '.GalleryArrowRight',
          disabledClass: 'GalleryNavigationDisabled'
        }}
        className={`GallerySwiper${isPlaying && ' Autoplay'}`}
        autoplay={{
          delay: 3000,
          loop: true,
        }}
        onSwiper={handleSwiper}
        onUpdate={setSwiper}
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
        <BsChevronLeft
          role={'button'}
          className={'GalleryNavigationControl GalleryArrowLeft'}
        />
        <BsChevronRight
          role={'button'}
          className={'GalleryNavigationControl GalleryArrowRight'}
        />
      </Swiper>
      {swiper?.autoplay.running ?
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
    </>, portalHost)}
  </Fullscreen>
}