import {useSiteContext} from "../content/Site";
import {lazy, useRef, Suspense, useState, useMemo} from "react";
import {useTouchContext} from "../../util/TouchProvider";
import './PageSectionImage.css';
import SectionImageGallery from "../gallery/SectionImageGallery";
import Fullscreen from "../../util/Fullscreen";
import {BsFullscreen, BsFullscreenExit} from "react-icons/bs";
import {createPortal} from "react-dom";
import {DropState} from "../editor/FileDropTarget";
import GalleryDropTarget from "../gallery/GalleryDropTarget";
import {ParallaxImage} from "./ParallaxImage";

const FileDropTarget = lazy(() => import("../editor/FileDropTarget"));
const PageSectionImageMenu = lazy(() => import("./PageSectionImageMenu"));

/**
 * Display a page section image.
 *
 * Should be inserted before section text if position is "above",
 * otherwise it should be inserted after the section text.
 *
 * @property {PageSectionData} pageSectionData    Data for entire page section.
 * @property {Ref<HTMLImageElement>} imageRef     Returns a reference to the image tag.
 * @property {function(File)} onFileSelected      Callback when a file is dropped.
 * @property {function(File[])} onFilesSelected   Callback when multiple files are dropped.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function PageSectionImage(
  {
    pageSectionData,
    imageRef,
    dropRef,
    onFileSelected,
    onFilesSelected,
    canEdit = false
  }) {

  // imports
  const {supportsHover} = useTouchContext();
  const {siteData, showErrorAlert} = useSiteContext();

  // refs
  const editButtonRef = useRef(null);
  const fullscreenButtonRef = useRef(/** @type Element */ null);
  const swiperRef = useRef(null);
  const galleryApiRef = useRef(null);
  const fullscreenContainerRef = useRef(null);

  // states
  const [fullscreenApi, setFullscreenApi] = useState(/** @type FullscreenApi */ null);
  const [portalHost, setPortalHost] = useState(/** @type HTMLDivElement */ null);

  /**
   * Get image display width.
   *
   * @returns {number|string} Image width in Bootstrap columns, or 0 if data is undefined.
   */
  function getImageWidth() {
    if (pageSectionData) {
      return pageSectionData.ImageWidth > 0 ? pageSectionData.ImageWidth : pageSectionData.ImagePosition === 'beside' ? 7 : 'auto';
    } else {
      return 'auto';
    }
  }

  function getAspectRatio() {
    if (pageSectionData?.ImageAspectRatio) {
      // force aspect ratio
      return pageSectionData?.ImageAspectRatio;
    } else if (pageSectionData?.ImagePixelWidth > 0 && pageSectionData?.ImagePixelHeight > 0) {
      // aspect ratio from image size
      return `${pageSectionData?.ImagePixelWidth} / ${pageSectionData?.ImagePixelHeight}`;
    } else {
      // auto aspect ratio
      return 'auto';
    }
  }

  // build style and class name for image and enclosing <div> element
  const imageDivStyle = {position: 'relative'};
  let imageDivClassName = 'SectionImageFrame';
  const imageStyle = {};
  let imageClassName = 'SectionImage';
  const w = getImageWidth();
  if (pageSectionData.ImagePosition === 'beside') {
    // align image left or right beside text
    if (w < 6) {
      // small images remain beside text on small screens
      imageDivClassName += ` col-${Math.round(w * 1.25)} beside col-sm-${w} ${pageSectionData.ImageAlign}`;
    } else {
      // larger images go full width below 'sm' boundary
      imageDivClassName += ` col-12 col-sm-${w} beside ${pageSectionData.ImageAlign}`;
    }
  } else {
    // image above
    imageDivClassName += ` col-sm-${w} above ${pageSectionData.ImageAlign}`;
  }

  if (pageSectionData.HideImageFrame) {
    // hide frame for this instance of the image
    imageDivStyle.border = 'none';
    imageDivStyle.boxShadow = 'none';
    imageStyle.border = 'none';
    imageStyle.boxShadow = 'none';
  }

  // follow image aspect ratio
  imageDivStyle.aspectRatio = getAspectRatio();
  imageStyle.aspectRatio = getAspectRatio();

  if (pageSectionData.ImageAspectRatio?.length) {
    // set object fit if aspect ratio is explicit
    imageStyle.objectFit = pageSectionData.ImageObjectFit;
  }

  if (fullscreenApi?.isFullscreen) {
    // hide image border on fullscreen
    imageStyle.border = 'none';
  }

  function handleMouseOver() {
    if (canEdit && supportsHover && editButtonRef?.current) editButtonRef.current.hidden = false;
    if (supportsHover) fullscreenButtonRef.current?.classList.add('Visible');
  }

  function handleMouseLeave() {
    if (canEdit && supportsHover && editButtonRef?.current) editButtonRef.current.hidden = true;
    if (supportsHover) fullscreenButtonRef.current?.classList.remove('Visible');
  }

  function handleDragEnter(event) {
    if (pageSectionData.GalleryID) {
      dropRef.current?.onDragEnter(event, DropState.ADD);
    } else {
      dropRef.current?.onDragEnter(event, pageSectionData.SectionImage ? DropState.REPLACE : DropState.ADD);
    }
  }

  const fullscreenControls = useMemo(() => <>
    {fullscreenApi && !pageSectionData?.HideFullscreen && <>
      {fullscreenApi.isFullscreen ?
        <BsFullscreenExit
          role={'button'}
          className={'FullscreenControl Visible'}
          onClick={fullscreenApi?.exitFullscreen}
        />
        :
        <BsFullscreen
          ref={fullscreenButtonRef}
          role={'button'}
          className={`FullscreenControl${supportsHover ? '' : ' Visible'}`}
          onClick={fullscreenApi?.requestFullscreen}
        />
      }
    </>}
  </>, [fullscreenApi, pageSectionData, supportsHover]);

  function handleFileSelected(file) {
    // photo dropped to section image
    onFileSelected?.(file);
  }

  function handlePhotosAdded(photos) {
    // photos dropped to gallery
    galleryApiRef.current?.addPhotos(photos);
  }

  const editControls = useMemo(() => <>
    {canEdit && <>
      {pageSectionData.GalleryID ?
        <GalleryDropTarget
          apiRef={dropRef}
          galleryId={pageSectionData.GalleryID}
          onPhotosAdded={handlePhotosAdded}
        />
        :
        <FileDropTarget
          ref={dropRef}
          onFileSelected={handleFileSelected}
          onError={(err) => {
            showErrorAlert(err);
            dropRef.current.setDropState(DropState.HIDDEN);
          }}
          multiple={swiperRef.current !== null}
        />
      }
      <PageSectionImageMenu pageSectionData={pageSectionData} buttonRef={editButtonRef}/>
    </>}
  </>, [canEdit, pageSectionData, dropRef, onFileSelected, onFilesSelected, showErrorAlert]);

  const sectionImage = useMemo(() => <>
    {siteData && pageSectionData && <>{pageSectionData.ImageParallax ?
      <ParallaxImage
        className={imageClassName}
        imageUrl={`${siteData?.SiteRootUrl}/images/${pageSectionData.SectionImage}`}
        ref={imageRef}
        scrollSelector={`.PageContent.Page${pageSectionData.PageID}`}
        speed={pageSectionData.ImageParallax === true ? 0.3 : pageSectionData.ImageParallax}
      />
      :
      <img
        className={imageClassName}
        style={imageStyle}
        src={`${siteData?.SiteRootUrl}/images/` + pageSectionData.SectionImage}
        alt={pageSectionData.SectionImageDescription}
        ref={imageRef}
      />
    }</>}
  </>, [imageStyle, imageClassName, siteData, pageSectionData, imageRef]);

  return <>
    {pageSectionData.GalleryID ?
      <Fullscreen
        style={imageDivStyle}
        className={imageDivClassName}
        onApi={setFullscreenApi}
        onPortalHost={setPortalHost}
        onMouseOver={handleMouseOver}
        onMouseLeave={handleMouseLeave}
        onDragEnter={handleDragEnter}
        containerRef={fullscreenContainerRef}
      >
        {portalHost && createPortal(<>
          <SectionImageGallery
            sectionData={pageSectionData} onSwiper={(s) => swiperRef.current = s}
            galleryApiRef={galleryApiRef}
            sectionImage={sectionImage}
          />
          <div className={'ImageControls'}>
            {editControls}
            {fullscreenControls}
          </div>
        </>, portalHost)}
      </Fullscreen>
      :
      <>
        {pageSectionData?.SectionImage && <>
          <Fullscreen
            style={imageDivStyle}
            className={imageDivClassName}
            onApi={setFullscreenApi}
            onPortalHost={setPortalHost}
            onMouseOver={handleMouseOver}
            onMouseLeave={handleMouseLeave}
            onDragEnter={handleDragEnter}
            containerRef={fullscreenContainerRef}
          >
            {portalHost && createPortal(<>
              {sectionImage}
              <div className={'ImageControls'}>
                {editControls}
                {fullscreenControls}
              </div>
            </>, portalHost)}
          </Fullscreen>
        </>}
      </>}
  </>;
}