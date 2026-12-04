import {Button, OverlayTrigger, Tooltip} from "react-bootstrap";
import {BsCamera} from "react-icons/bs";
import {useRestApi} from "../../api/RestApi";
import {usePageContext} from "./Page";
import {useSiteContext} from "./Site";
import {useTouchContext} from "../../util/TouchProvider";
import React, {useState} from "react";
import FormEditor from "../editor/FormEditor";
import DescribeSectionImageModal from "../editor/DescribeSectionImageModal";
import GalleryModal from "../gallery/GalleryModal";

export default function PageSectionImageMenu({pageSectionData, buttonRef}) {

  const {PageSections} = useRestApi();
  const {updatePageSection} = usePageContext();
  const {supportsHover} = useTouchContext();
  const {siteData, showErrorAlert} = useSiteContext();

  // states
  const [showDescribeImageModal, setShowDescribeImageModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);

  function setImageAlign(align) {
    pageSectionData.ImageAlign = align;
    console.debug(`Updating image alignment...`);
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
        console.debug(`Updated image alignment.`)
      })
      .catch(error => showErrorAlert(`Error updating image alignment.`, error));
    updatePageSection(pageSectionData);
  }

  function setImagePosition(position) {
    pageSectionData.ImagePosition = position;
    if (position === 'beside' && pageSectionData.ImageAlign !== 'left' && pageSectionData.ImageAlign !== 'right') {
      // fix alignment to be side by side
      pageSectionData.ImageAlign = 'right';
    }
    console.debug(`Updating image position...`);
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
        console.debug(`Updated image position.`)
      })
      .catch(error => showErrorAlert(`Error updating image position.`, error));
    updatePageSection(pageSectionData);
  }

  function hideImageFrame(hide) {
    pageSectionData.HideImageFrame = hide;
    console.debug(`Updating image frame...`);
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
        console.debug(`Updated image frame.`)
      })
      .catch(error => showErrorAlert(`Error updating image frame.`, error));
    updatePageSection(pageSectionData);
  }

  function hideFullscreen(hide) {
    pageSectionData.HideFullscreen = hide;
    console.debug(`Updating fullscreen control visibility...`);
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
        console.debug(`Updated fullscreen control visibility.`)
      })
      .catch(error => showErrorAlert(`Error updating fullscreen visibility.`, error));
    updatePageSection(pageSectionData);
  }

  function deleteImage() {
    console.debug(`Deleting section image...`);
    PageSections.deleteSectionImage(pageSectionData.PageID, pageSectionData.PageSectionID)
      .then(() => {
        console.debug(`Deleted section image.`)
      })
      .catch(error => showErrorAlert(`Error deleting section image.`, error));
    pageSectionData.SectionImage = null;
    updatePageSection(pageSectionData);
  }

  function setImageWidth(width) {
    console.debug(`Setting image width to ${width}...`);
    pageSectionData.ImageWidth = width;
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
        console.debug(`Updated image width.`)
      }).catch(error => showErrorAlert(`Error updating image width.`, error));
    updatePageSection(pageSectionData);
  }

  function getImageWidth() {
    if (pageSectionData) {
      return pageSectionData.ImageWidth > 0 ? pageSectionData.ImageWidth : pageSectionData.ImagePosition === 'beside' ? 7 : 'auto';
    } else {
      return 'auto';
    }
  }

  function handleUpdateImageDescription(data) {
    updatePageSection({...data});
  }

  function handleGalleryUpdate(galleryData) {
    // sync section image aspect ratio & fit with gallery settings
    PageSections.insertOrUpdatePageSection({
      ...pageSectionData,
      ImageAspectRatio: galleryData.GalleryAspectRatio,
      ImageObjectFit: galleryData.GalleryObjectFit
    }).then(result => updatePageSection(result))
      .catch(error => showErrorAlert(`Error updating gallery image.`, error));
  }

  return (<>
      <div
        className="EditSectionImage Editor dropdown"
        ref={buttonRef}
        hidden={supportsHover}
      >
        <OverlayTrigger
          placement="left"
          overlay={<Tooltip>Edit image properties</Tooltip>}
          delay={{show: 1000}}
        >
          <Button
            variant={siteData?.SiteTheme}
            size="sm"
            className={`EditButton EditImageButton`}
            type="button"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          ><BsCamera/></Button>
        </OverlayTrigger>
        <ul className="dropdown-menu Editor" style={{cursor: 'pointer', zIndex: 100}}>
          {pageSectionData.ImageAlign !== 'left' &&
            <li role={'button'} className="dropdown-item" onClick={() => setImageAlign('left')}>
              Align Left
            </li>
          }
          {pageSectionData.ImageAlign !== 'center' && pageSectionData.ImagePosition === 'above' &&
            <li role={'button'} className="dropdown-item" onClick={() => setImageAlign('center')}>
              Align Center
            </li>
          }
          {pageSectionData.ImageAlign !== 'right' &&
            <li role={'button'} className="dropdown-item" onClick={() => setImageAlign('right')}>
              Align Right
            </li>
          }
          {pageSectionData.ImagePosition !== 'above' &&
            <li role={'button'} className="dropdown-item" onClick={() => setImagePosition('above')}>
              Above Text
            </li>
          }
          {pageSectionData.ImagePosition !== 'beside' &&
            <li role={'button'} className="dropdown-item" onClick={() => setImagePosition('beside')}>
              Beside Text
            </li>
          }
          {pageSectionData.ImagePosition !== 'parallax' &&
            <li role={'button'} className="dropdown-item" onClick={() => setImagePosition('parallax')}>
              Parallax
            </li>
          }
          {getImageWidth() > 1 &&
            <li role={'button'} className="dropdown-item" onClick={() => setImageWidth(getImageWidth() - 1)}>
              Make Smaller
            </li>
          }
          {getImageWidth() < 12 &&
            <li role={'button'} className="dropdown-item" onClick={() => setImageWidth(getImageWidth() + 1)}>
              Make Larger
            </li>
          }
          {pageSectionData.HideImageFrame ?
            <li role={'button'} className="dropdown-item" onClick={() => hideImageFrame(false)}>
              Show Image Frame
            </li>
            :
            <li role={'button'} className="dropdown-item" onClick={() => hideImageFrame(true)}>
              Hide Image Frame
            </li>
          }
          {pageSectionData.HideFullscreen ?
            <li role={'button'} className="dropdown-item" onClick={() => hideFullscreen(false)}>
              Show Fullscreen Control
            </li>
            :
            <li role={'button'} className="dropdown-item" onClick={() => hideFullscreen(true)}>
              Hide Fullscreen Control
            </li>
          }
          {pageSectionData.GalleryID &&
            <li role={'button'} className="dropdown-item" onClick={() => setShowGalleryModal(true)}>
              Edit Image Gallery
            </li>
          }
          <li role={'button'} className="dropdown-item" onClick={() => setShowDescribeImageModal(true)}>
            Describe Image
          </li>
          <li role={'button'} className="dropdown-item" onClick={() => deleteImage()}>
            Delete Image
          </li>
        </ul>
      </div>
      <FormEditor>
        <DescribeSectionImageModal
          show={showDescribeImageModal}
          onHide={() => setShowDescribeImageModal(false)}
          onUpdate={handleUpdateImageDescription}
          data={pageSectionData}
        />
      </FormEditor>
      {pageSectionData.GalleryID &&
        <GalleryModal
          show={showGalleryModal}
          onHide={() => setShowGalleryModal(false)}
          galleryId={pageSectionData.GalleryID}
          onUpdate={handleGalleryUpdate}
          siteId={siteData.SiteID}
        />
      }
    </>
  )
}