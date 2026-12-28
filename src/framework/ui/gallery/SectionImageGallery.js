import {useRestApi} from "../../api/RestApi";
import React, {useEffect, useRef, useState} from "react";
import {useSiteContext} from "../content/Site";
import {Swiper, SwiperSlide} from "swiper/react";
import './SectionImageGallery.css';
import {Autoplay, EffectFade} from "swiper/modules";
import 'swiper/css/effect-fade';

export default function SectionImageGallery({sectionData, onSwiper, galleryApiRef}) {

  // imports
  const {Galleries, Sites} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  // states
  const [gallery, setGallery] = useState(/** @type GalleryData */null);
  const [gallerySite, setGallerySite] = useState(/** @type SiteData */null);
  const [galleryPhotos, setGalleryPhotos] = useState(/** @type [PhotoData] */null);

  const apiRef = useRef(/** @type {DropFunctions} */ null);
  const swiperRef = useRef(/** @type {Swiper} */ null);
  const swiperElementRef = useRef(/** @type {Element} */ null);

  useEffect(() => {
    if (sectionData?.GalleryID && !gallery) {
      // load gallery
      Galleries.getGallery(sectionData.GalleryID)
        .then(result => {
          setGallery(result);
        })
        .catch(err => showErrorAlert(`Error loading gallery.`, err));
    }
  }, [sectionData, gallery, setGallery, Galleries, showErrorAlert]);

  useEffect(() => {
    if (gallery && !gallerySite) {
      // load gallery site
      Sites.getSite(gallery.SiteID)
        .then(result => {
          setGallerySite(result);
        })
        .catch(err => showErrorAlert(`Error loading gallery site.`, err));
    }
  }, [gallery, gallerySite, Sites, setGallerySite, showErrorAlert]);

  useEffect(() => {
    if (!galleryPhotos && gallery && sectionData?.GalleryID) {
      // load photos
      Galleries.getPhotos(sectionData.GalleryID).then(result => {
        if (gallery?.RandomizeOrder) {
          result = result.sort(() => Math.random() - 0.5);
        }
        setGalleryPhotos(result);
      }).catch(err => showErrorAlert(`Error loading photos.`, err));
    }
  }, [gallery, sectionData, galleryPhotos, setGalleryPhotos, Galleries, showErrorAlert]);

  if (galleryApiRef) {
    galleryApiRef.current = {
      addPhotos: (photos) => setGalleryPhotos([...galleryPhotos, ...photos])
    }
  }

  return <>
    <div
      className={`SectionImageGallery SectionImage Gallery${gallery?.GalleryID}`}
      onDragEnter={apiRef.current?.onDragEnter}
    >
      {gallerySite && gallery && galleryPhotos && <Swiper
        ref={swiperElementRef}
        resizeObserver={true}
        key={galleryPhotos?.length || 0} /* triggers re-render when list length changes */
        className={'SectionImageGallerySwiper'}
        style={{
          aspectRatio: sectionData.ImageAspectRatio,
          width: `min(100cqw, calc(100cqh * ${eval(sectionData.ImageAspectRatio)}%))))`,
          backgroundImage: gallerySite && sectionData && `url(${gallerySite.SiteRootUrl}/images/${sectionData.SectionImage})`,
          backgroundSize: sectionData.ImageObjectFit || 'cover',
        }}
        modules={[Autoplay, EffectFade]}
        speed={2000}
        loop={true}
        autoplay={{
          delay: 3000,
          disableOnInteraction: false
        }}
        effect="fade"
        fadeEffect={{
          crossFade: true
        }}
        onSwiper={(s) => {
          swiperRef.current = s;
          s.autoplay.stop();
          onSwiper?.(s);
        }}
        onAfterInit={() => {
          // avoid initial layout weirdness and fade in smoothly
          setTimeout(() => {
            const element = document.querySelector(`div.Gallery${gallery?.GalleryID} div.swiper-wrapper`);
            element?.animate(
              [
                {opacity: 0}, // start
                {opacity: 1}  // end
              ],
              {
                duration: 2000,     // milliseconds
                easing: 'ease-in-out',
                fill: 'forwards'   // keeps opacity at 1 when done
              }
            );
            // start autoplay after showing first slide for 5 seconds
            setTimeout(() => {
              swiperRef.current.slideNext();
              swiperRef.current.autoplay?.start();
            }, 5000)
          }, sectionData.SectionImage ? 3000 : 1000)
        }}
      >
        {galleryPhotos.length === 0 &&
          // copy section image into the first slot as a placeholder
          <SwiperSlide key={0} className={'SwiperSlidePlaceholder'}>
            <img
              loading={'lazy'}
              className={'SectionImageGalleryImage'}
              style={{
                objectFit: sectionData.ImageObjectFit,
                opacity: 0,
              }}
              src={`${gallerySite.SiteRootUrl}/images/${sectionData.SectionImage}`}
              alt={sectionData.SectionImageDescription}
            />
          </SwiperSlide>
        }
        {gallerySite && galleryPhotos?.map((photo) =>
          <SwiperSlide key={photo.PhotoID}>
            <img
              loading={'lazy'}
              className={'SectionImageGalleryImage'}
              style={{
                objectFit: sectionData.ImageObjectFit,
              }}
              src={photo.PhotoFile ? `${gallerySite.SiteRootUrl}/${photo.PhotoFile}` : `${gallerySite.SiteRootUrl}/images/gallery/${photo.SubDirectory.toString().padStart(3, '0')}/${photo.PhotoLarge}`}
              alt={photo.PhotoDescription}
            />
          </SwiperSlide>
        )}
      </Swiper>}
    </div>
  </>
}