import {useFormData} from "../editor/FormEditor";
import {useEffect, useState} from "react";
import {useSiteContext} from "../content/Site";
import {useRestApi} from "../../api/RestApi";
import {Button, Col, Form, Row} from "react-bootstrap";
import CrudButtons from "../editor/CrudButtons";
import GalleryModal from "./GalleryModal";
import {usePageContext} from "../content/Page";

/**
 * Attach a gallery to a page section image.
 *
 * @param sectionData
 * @param onCancel
 * @param onUpdate
 * @returns {JSX.Element}
 * @constructor
 */
export default function SectionImageGalleryFields({sectionData, onCancel, onUpdate}) {

  // imports
  const {siteData, showErrorAlert} = useSiteContext();
  const {pageData} = usePageContext();
  const formData = useFormData();
  const {Galleries, PageSections} = useRestApi();

  // states
  const [galleryList, setGalleryList] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showCreateGallery, setShowCreateGallery] = useState(false);

  useEffect(() => {
    // load gallery list
    if (!galleryList) {
      Galleries.getGalleriesForSite(siteData.SiteID).then(result => {
        setGalleryList(result);
      }).catch(err => showErrorAlert(`Error loading galleries.`, err));
    }
  }, [galleryList, Galleries, siteData, setGalleryList]);

  useEffect(() => {
    // set section data
    formData.setData(sectionData);
  }, [sectionData, formData]);

  function isDataValid() {
    return formData.edits.GalleryID > 0
  }

  function handleUpdate() {
    setUpdating(true);
    const gallery = galleryList.find(gallery => gallery.GalleryID === formData.edits.GalleryID);
    PageSections.insertOrUpdatePageSection({
      ...formData.edits,
      GalleryID: gallery.GalleryID,
      ImageAspectRatio: gallery.GalleryAspectRatio,
      ImageObjectFit: gallery.GalleryObjectFit,
    }).then(result => {
      onUpdate?.(result);
      setUpdating(false);
    }).catch(err => showErrorAlert(`Error updating.`, err));
  }

  function handleGalleryUpdate(data) {
    // user created a new gallery
    setGalleryList([...galleryList, data]);
    formData.onDataChanged({name: 'GalleryID', value: data.GalleryID});
    setShowCreateGallery(false);
  }

  function handleDelete() {
    setDeleting(true);
    PageSections.insertOrUpdatePageSection({
      ...formData.edits,
      GalleryID: 0,
      ImageObjectFit: '',
      ImageAspectRatio: ''
    }).then(result => {
      onUpdate?.(result);
      setDeleting(false);
    }).catch(err => showErrorAlert(`Error removing gallery.`, err));
  }

  const labelCols = 3;
  return <>
    <Row className="mt-3">
      <Form.Label
        className='required'
        column={'sm'}
        htmlFor={'Gallery'}
        sm={labelCols}
      >Gallery
      </Form.Label>
      <Col>
        <Form.Select
          id="Gallery"
          size="sm"
          onChange={(e) => formData.onDataChanged({name: 'GalleryID', value: parseInt(e.target.value)})}
          value={formData.edits.GalleryID}
        >
          <option key={''} value={0}>(Select a gallery)</option>
          {galleryList?.map((gallery) => (
            <option key={gallery.GalleryID} value={gallery.GalleryID}>{gallery.GalleryName}</option>
          ))}
        </Form.Select>
      </Col>
      <Col sm={3}>
        <Button
          className="text-nowrap"
          size={'sm'}
          variant={'secondary'}
          onClick={() => setShowCreateGallery(true)}
        >
          New Gallery
        </Button>
      </Col>
    </Row>
    <CrudButtons
      isDataValid={isDataValid}
      size={'sm'}
      type={'Gallery'}
      keyName={'PageSectionID'}
      onUpdate={handleUpdate}
      onDelete={handleDelete}
      onCancel={onCancel}
      updating={updating}
      deleting={deleting}
      addAction={'Link'}
      updateAction={'Update'}
      deleteAction={'Unlink'}
    />
    <GalleryModal
      show={showCreateGallery}
      siteId={siteData.SiteID}
      defaultName={pageData.NavTitle}
      onUpdate={handleGalleryUpdate}
      onHide={() => setShowCreateGallery(false)}
    />
  </>;
}