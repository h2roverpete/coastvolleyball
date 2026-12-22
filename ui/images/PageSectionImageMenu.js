import {Button, Dropdown, OverlayTrigger, Tooltip} from "react-bootstrap";
import {BsCamera} from "react-icons/bs";
import {useRestApi} from "../../api/RestApi";
import {usePageContext} from "../content/Page";
import {useSiteContext} from "../content/Site";
import {useTouchContext} from "../../util/TouchProvider";
import React, {useMemo, useState} from "react";
import FormEditor from "../editor/FormEditor";
import DescribeSectionImageModal from "../editor/DescribeSectionImageModal";
import GalleryModal from "../gallery/GalleryModal";
import {aspectRatios} from "../forms/AspectRatioField";

export default function PageSectionImageMenu({pageSectionData, buttonRef}) {

  const {PageSections} = useRestApi();
  const {updatePageSection} = usePageContext();
  const {supportsHover} = useTouchContext();
  const {siteData, showErrorAlert} = useSiteContext();

  // states
  const [showDescribeImageModal, setShowDescribeImageModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [currentSubmenu, setCurrentSubmenu] = useState(null);

  function toggleSubmenu(name) {
    if (name === currentSubmenu) {
      setCurrentSubmenu(null);
    } else {
      setCurrentSubmenu(name);
    }
  }

  function setImageAspectRatio(ratio) {
    pageSectionData.ImageAspectRatio = ratio;
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
      })
      .catch(error => showErrorAlert(`Error updating image alignment.`, error));
    updatePageSection(pageSectionData);
  }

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

  const imageSizes = useMemo(() => {
    const sizes = [];
    for (let i = 1; i < 13; i++) {
      sizes.push({
        value: i,
        label: `${i} column${i !== 1 ? 's' : ''}`
      });
    }
    return sizes;
  }, [])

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

  function setParallax(value) {
    pageSectionData.ImageParallax = value;
    PageSections.insertOrUpdatePageSection(pageSectionData)
      .then(() => {
      })
      .catch(error => showErrorAlert(`Error updating image parallax.`, error));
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

  return <>
    <Dropdown
      className="EditSectionImage Editor"
      ref={buttonRef}
      hidden={supportsHover}
      onToggle={() => setCurrentSubmenu(null)}
    >
      <OverlayTrigger
        placement="left"
        overlay={<Tooltip>Edit image properties</Tooltip>}
        delay={{show: 1000}}
      >
        <Dropdown.Toggle
          as={Button}
          variant={siteData?.SiteTheme}
          size="sm"
          bsPrefix={`EditButton EditImageButton`}
        >
          <BsCamera/>
        </Dropdown.Toggle>
      </OverlayTrigger>
      <Dropdown.Menu className="Editor" style={{zIndex: 100}}>

        {/* size submenu */}
        <Dropdown
          drop={'end'}
          show={currentSubmenu === 'size'}
        >
          <Dropdown.Toggle
            onClick={(e) => {
              toggleSubmenu('size');
              e.stopPropagation(); // Stops parent menu from closing
            }}
            as={Dropdown.Item}
          >
            Image Size
          </Dropdown.Toggle>
          <Dropdown.Menu className="Submenu">
            {imageSizes.map(item =>
              <Dropdown.Item
                key={item.value}
                className={pageSectionData.ImageWidth === item.value ? 'checked' : ''}
                onClick={() => {
                  setImageWidth(item.value)
                }}
              >
                {item.label}
              </Dropdown.Item>)}
          </Dropdown.Menu>
        </Dropdown>

        {/* aspect ratio submenu */}
        <Dropdown
          drop={'end'}
          show={currentSubmenu === 'aspectRatio'}
        >
          <Dropdown.Toggle
            onClick={(e) => {
              toggleSubmenu('aspectRatio');
              e.stopPropagation(); // Stops parent menu from closing
            }}
            as={Dropdown.Item}
          >
            Aspect Ratio
          </Dropdown.Toggle>
          <Dropdown.Menu className="Submenu">
            <Dropdown.Item
              className={!pageSectionData.ImageAspectRatio ? 'checked' : ''}
              onClick={() => {
                setImageAspectRatio('')
              }}
            >
              Use Image Aspect Ratio
            </Dropdown.Item>
            {aspectRatios.map(aspectRatio =>
              <Dropdown.Item
                key={aspectRatio.value}
                className={pageSectionData.ImageAspectRatio === aspectRatio.value ? 'checked' : ''}
                onClick={() => {
                  setImageAspectRatio(aspectRatio.value)
                }}
              >
                {aspectRatio.label}
              </Dropdown.Item>)}
          </Dropdown.Menu>
        </Dropdown>

        {/* alignment submenu */}
        <Dropdown
          drop={'end'}
          show={currentSubmenu === 'alignment'}
        >
          <Dropdown.Toggle
            onClick={(e) => {
              toggleSubmenu('alignment');
              e.stopPropagation(); // Stops parent menu from closing
            }}
            as={Dropdown.Item}
          >
            Alignment
          </Dropdown.Toggle>
          <Dropdown.Menu className="Submenu">
            <Dropdown.Item
              className={pageSectionData.ImageAlign === 'left' ? 'checked' : ''}
              onClick={() => setImageAlign('left')}
            >
              Left
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImageAlign === 'center' ? 'checked' : ''}
              onClick={() => setImageAlign('center')}
            >
              Center
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImageAlign === 'right' ? 'checked' : ''}
              onClick={() => setImageAlign('right')}
            >
              Right
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>

        {/* position submenu */}
        <Dropdown
          drop={'end'}
          show={currentSubmenu === 'position'}
        >
          <Dropdown.Toggle
            onClick={(e) => {
              toggleSubmenu('position');
              e.stopPropagation(); // Stops parent menu from closing
            }}
            as={Dropdown.Item}
          >
            Position
          </Dropdown.Toggle>
          <Dropdown.Menu className="Submenu">
            <Dropdown.Item
              className={pageSectionData.ImagePosition === 'above' ? 'checked' : ''}
              onClick={() => setImagePosition('above')}
            >
              Above Text
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImagePosition === 'beside' ? 'checked' : ''}
              onClick={() => setImagePosition('beside')}
            >
              Beside Text
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImagePosition === 'beneath' ? 'checked' : ''}
              onClick={() => setImagePosition('beneath')}
            >
              Beneath Text
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>

        {/* parallax submenu */}
        <Dropdown
          drop={'end'}
          show={currentSubmenu === 'parallax'}
        >
          <Dropdown.Toggle
            onClick={(e) => {
              toggleSubmenu('parallax');
              e.stopPropagation(); // Stops parent menu from closing
            }}
            as={Dropdown.Item}
          >
            Parallax Effect
          </Dropdown.Toggle>
          <Dropdown.Menu className="Submenu">
            <Dropdown.Item
              className={!pageSectionData.ImageParallax ? 'checked' : ''}
              onClick={() => setParallax(0)}
            >
              None
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImageParallax === 0.1 ? 'checked' : ''}
              onClick={() => setParallax(0.1)}
            >
              Light
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImageParallax === 0.3 ? 'checked' : ''}
              onClick={() => setParallax(0.3)}
            >
              Medium
            </Dropdown.Item>
            <Dropdown.Item
              className={pageSectionData.ImageParallax === 0.5 ? 'checked' : ''}
              onClick={() => setParallax(0.5)}
            >
              Strong
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>

        {pageSectionData.HideImageFrame ?
          <Dropdown.Item onClick={() => hideImageFrame(false)}>
            Show Image Frame
          </Dropdown.Item>
          :
          <Dropdown.Item onClick={() => hideImageFrame(true)}>
            Hide Image Frame
          </Dropdown.Item>
        }
        {pageSectionData.HideFullscreen ?
          <Dropdown.Item onClick={() => hideFullscreen(false)}>
            Show Fullscreen Control
          </Dropdown.Item>
          :
          <Dropdown.Item onClick={() => hideFullscreen(true)}>
            Hide Fullscreen Control
          </Dropdown.Item>
        }
        {pageSectionData.GalleryID > 0 &&
          <Dropdown.Item onClick={() => setShowGalleryModal(true)}>
            Edit Image Gallery
          </Dropdown.Item>
        }
        <Dropdown.Item onClick={() => setShowDescribeImageModal(true)}>
          Describe Image
        </Dropdown.Item>
        <Dropdown.Item onClick={() => deleteImage()}>
          Delete Image
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
    <FormEditor>
      <DescribeSectionImageModal
        show={showDescribeImageModal}
        onHide={() => setShowDescribeImageModal(false)}
        onUpdate={handleUpdateImageDescription}
        data={pageSectionData}
      />
    </FormEditor>
        {pageSectionData.GalleryID > 0 &&
          <GalleryModal
            show={showGalleryModal}
            onHide={() => setShowGalleryModal(false)}
            galleryId={pageSectionData.GalleryID}
            onUpdate={handleGalleryUpdate}
            siteId={siteData.SiteID}
          />
        }
  </>;
}