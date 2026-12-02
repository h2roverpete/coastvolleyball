import {useFormData} from "../editor/FormEditor";
import {useEffect, useState} from "react";
import {useSiteContext} from "../content/Site";
import {useRestApi} from "../../api/RestApi";
import {Col, Form, Row} from "react-bootstrap";
import CrudButtons from "../editor/CrudButtons";

const aspectRatios = [
  {
    value: '16/9',
    label: '16x9 landscape',
  },
 {
    value: '4/3',
    label: '4x3 landscape',
  },
  {
    value: '3/2',
    label: '3x2 landscape',
  },
  {
    value: '9/16',
    label: '16x9 portrait',
  },
  {
    value: '3/4',
    label: '4x3 portrait',
  },
  {
    value: '2/3',
    label: '3x2 portrait',
  },
  {
    value: '1/1',
    label: 'square',
  }
]
export default function SectionImageGalleryFields({sectionData, onCancel, onUpdate}) {

  // imports
  const {siteData, showErrorAlert} = useSiteContext();
  const formData = useFormData();
  const {Galleries, PageSections} = useRestApi();

  // states
  const [galleryList, setGalleryList] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  function isDataValid(){
    return formData.edits.GalleryID > 0 && formData.edits.ImageAspectRatio?.length
  }

  function handleUpdate() {
    setUpdating(true);
    PageSections.insertOrUpdatePageSection(formData.edits).then(result=>{
      onUpdate?.(result);
      setUpdating(false);
    }).catch(err => showErrorAlert(`Error updating.`, err));
  }

  function handleDelete() {
    setDeleting(true);
    PageSections.insertOrUpdatePageSection({...formData.edits, GalleryID: 0, ImageAspectRatio: ''}).then(result=>{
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
    </Row>
    <Row className="mt-2">
      <Form.Label
        className='required'
        column={'sm'}
        htmlFor={'ImageAspectRatio'}
        sm={labelCols}
      >Aspect Ratio
      </Form.Label>
      <Col sm={4}>
        <Form.Select
          id="ImageAspectRatio"
          size="sm"
          onChange={(e) => formData.onDataChanged({name: 'ImageAspectRatio', value: e.target.value})}
          value={formData.edits.ImageAspectRatio}
        >
          <option value={''}>(select)</option>
          {aspectRatios?.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </Form.Select>
      </Col>
    </Row>
    <CrudButtons
      isDataValid={isDataValid}
      keyName={'PageSectionID'}
      onUpdate={handleUpdate}
      onDelete={handleDelete}
      onCancel={onCancel}
      updating={updating}
      deleting={deleting}
      deleteAction={'Remove'}
    />
  </>;
}