import {Swiper, SwiperSlide, useSwiper} from "swiper/react";
import {Autoplay, Virtual} from "swiper/modules";
import React, {useEffect, useRef, useState} from "react";
import 'swiper/css';
import {BsChevronLeft, BsChevronRight, BsFullscreen, BsFullscreenExit, BsPause, BsPlay} from "react-icons/bs";

export default function Gallery({gallerySite, galleryPhotos, onSlide}) {

  const displayRef = useRef(null);
  const [isFullscreen, setFullscreen] = useState(false);
  const [isPlaying, setPlaying] = useState(false);


  /**
   * Request full screen mode if available, otherwise use "pseudo-fullscreen" CSS.
   *
   * @returns {Promise<void>}
   */
  async function requestFullscreen() {
    if (displayRef.current.requestFullscreen) {
      await displayRef.current.requestFullscreen();
    } else {
      setFullscreen(true)
      displayRef.current.classList.add('GalleryFullscreen');
    }
  }

  /**
   * Exit full screen mode or cancel "pseudo-fullscreen" CSS.
   *
   * @returns {Promise<void>}
   */
  async function exitFullscreen() {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else {
      setFullscreen(false);
      displayRef.current.classList.remove('GalleryFullscreen');
    }
  }

  /**
   * Listen for full screen mode changes and update state.
   */
  document.addEventListener("fullscreenchange", handleFullScreen);

  function handleFullScreen() {
    setFullscreen(!isFullscreen);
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
        size={50}
        className={'GalleryArrow GalleryArrowLeft'}
        onClick={() => swiper.slidePrev()}
      />
      <BsChevronRight
        visibility={isPlaying ? 'hidden' : swiper.isEnd ? 'hidden' : 'visible'}
        role={'button'}
        size={50}
        className={'GalleryArrow GalleryArrowRight'}
        onClick={() => swiper.slideNext()}
      />
      {isPlaying ?
        <BsPause
          className={'GalleryArrow GalleryPause'}
          role={'button'}
          size={25}
          onClick={togglePlayback}
        />
        :
        <BsPlay
          className={'GalleryArrow GalleryPlay'}
          role={'button'}
          size={25}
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
    {galleryPhotos?.length > 0 && gallerySite !== null &&
      <div className={'GalleryFrame'}>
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
          ref={displayRef}
          autoplay={{
            delay: 3000,
            loop: true,
          }}
          onSwiper={(swiper)=>swiper.autoplay.stop()}
          onAutoplayStart={() => setPlaying(true)}
          onAutoplayStop={() => setPlaying(false)}
        >
          {galleryPhotos.map((photo, index) =>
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
      </div>
    }
  </>
}