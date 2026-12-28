import {useEffect, useState} from "react";
import {useRestApi} from "../../api/RestApi";
import {useSiteContext} from "../content/Site";
import {Col, Form, Modal, ModalBody, Row, Button} from "react-bootstrap";
import {useFormData} from "../editor/FormEditor";
import CrudButtons from "../editor/CrudButtons";
import '../editor/Editor.css';
import AspectRatioField from "../forms/AspectRatioField";

/**
 * Manage gallery data.
 *
 * @param {GalleryData} [data]                  Use the provided data.
 * @param {String} [defaultName]                If no name in data, use this for a default name.
 * @param {Number} [galleryId]                  Load data by gallery ID.
 * @param {Number} [siteId]                     Enforce the provided site ID and don't show the list of sites.
 * @param {function()} [onCancel]               If defined, show cancel button and invoke callback when pressed.
 * @param {function({GalleryData})} [onUpdate]  If defined, allow editing and invoke callback when updated.
 * @param {function({GalleryData})} [onDelete]  If defined, allow deletion and invoke callback when deleted.
 * @returns {JSX.Element}
 * @constructor
 */
export default function GalleryFields({data, defaultName, galleryId, siteId, onCancel, onUpdate, onDelete}) {

  const {Galleries, Sites} = useRestApi();
  const {showErrorAlert} = useSiteContext();
  const formData = useFormData();

  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [siteList, setSiteList] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (data) {
      // use provided data
      formData.update({...data, SiteID: data.SiteID ? data.SiteID : siteId});
    } else if (galleryId) {
      // fetch data from REST API
      Galleries.getGallery(galleryId).then((result) => {
        formData.update(result);
      }).catch(error => {
        showErrorAlert(`Error loading gallery ${galleryId}: ${error}`);
      })
    } else {
      // default values
      formData.update({SiteID: siteId, GalleryName: defaultName});
    }
  }, [galleryId, siteId, data, showErrorAlert, Galleries]);

  useEffect(() => {
    if (!siteList) {
      Sites.getSites().then((result) => {
        setSiteList(result.sort((a, b) => a.SiteName.localeCompare(b.SiteName)));
      }).catch(error => showErrorAlert(`Error loading site list.`, error));
    }
  })

  function isDataValid(data) {
    return data.GalleryName?.length > 0 && data.SiteID && data.GalleryAspectRatio?.length > 0 && data.GalleryObjectFit?.length > 0;
  }

  function handleUpdate(data) {
    setUpdating(true);
    Galleries.insertOrUpdateGallery(data).then((result) => {
      formData.update(result);
      setUpdating(false);
      onUpdate?.(result);
    }).catch(error => {
      setUpdating(false);
      showErrorAlert(error);
    });
  }

  function handleDelete(data) {
    setDeleting(true);
    Galleries.deleteGallery(data.GalleryID).then(() => {
      setDeleting(false);
      onDelete?.(data);
    }).catch(error => {
        setDeleting(false);
        showErrorAlert(error)
      }
    );
  }

  const labelCols = 3;
  return <>
    <Row>
      <Form.Label
        column={'sm'}
        className="required"
        sm={labelCols}
        htmlFor={'GalleryName'}
      >
        Gallery Name
      </Form.Label>
      <Col>
        <Form.Control
          size={'sm'}
          id={'GalleryName'}
          isValid={formData.isTouched('GalleryName') && formData.edits?.GalleryName.length > 0}
          isInvalid={formData.isTouched('GalleryName') && formData.edits?.GalleryName.length === 0}
          value={formData.edits?.GalleryName || ''}
          onChange={(e) => formData.onDataChanged({name: 'GalleryName', value: e.target.value})}
        />
      </Col>
    </Row>
    {!siteId && <Row className="mt-2">
      <Form.Label
        column={'sm'}
        className="required"
        sm={labelCols}
        htmlFor={'GalleryName'}
      >
        Site
      </Form.Label>
      <Col sm={6}>
        <Form.Select
          size={'sm'}
          id={'SiteID'}
          value={formData.edits?.SiteID || 0}
          onChange={(e) => formData.onDataChanged({name: 'SiteID', value: parseInt(e.target.value)})}
        >
          <option value={0}>(select)</option>
          {siteList?.map(site => <option key={site.SiteID} value={site.SiteID}>{site.SiteName}</option>)})
        </Form.Select>
      </Col>
    </Row>}
    <Row className="mt-2">
      <Form.Label
        column={'sm'}
        htmlFor={'GalleryAspectRatio'}
        sm={labelCols}
      >Aspect Ratio
      </Form.Label>
      <Col sm={4}>
        <AspectRatioField
          id="GalleryAspectRatio"
          size="sm"
          onChange={(e) => formData.onDataChanged({name: 'GalleryAspectRatio', value: e.target.value})}
          value={formData.edits.GalleryAspectRatio}
        />
      </Col>
    </Row>
    <Row className="mt-2">
      <Form.Label
        column={'sm'}
        htmlFor={'GalleryObjectFit'}
        sm={labelCols}
      >Object Fit
      </Form.Label>
      <Col sm={3}>
        <Form.Select
          id="GalleryObjectFit"
          size="sm"
          onChange={(e) => formData.onDataChanged({name: 'GalleryObjectFit', value: e.target.value})}
          value={formData.edits.GalleryObjectFit}
        >
          <option value={''}>(select)</option>
          <option value={'contain'}>Fit</option>
          <option value={'cover'}>Fill</option>
        </Form.Select>
      </Col>
    </Row>
    <Row className={'mt-2'}>
      <Col sm={labelCols}></Col>
      <Col>
        <Form.Check
          checked={formData.edits?.RandomizeOrder === true}
          id={'RandomizeOrder'}
          label="Randomize display order"
          onChange={(e) => formData.onDataChanged({name: 'RandomizeOrder', value: e.target.checked})}
        />
      </Col>
    </Row>
    <CrudButtons
      size={'sm'}
      keyName={'GalleryID'}
      type={'Gallery'}
      onCancel={onCancel}
      isDataValid={isDataValid}
      onDelete={() => setShowDeleteConfirmation(true)}
      onUpdate={handleUpdate}
      updating={updating}
      deleting={deleting}
    />
    <Modal show={showDeleteConfirmation} onHide={() => setShowDeleteConfirmation(false)} size={'sm'}>
      <ModalBody className={'Editor'}>
        <h5>Delete Gallery</h5>
        <p>Are you sure you want to delete the gallery &ldquo;{formData?.edits.GalleryName}?&rdquo; This action cannot
          be undone.</p>
        <div className={'d-flex justify-content-end align-items-center gap-3'}>
          <Button
            size={'sm'}
            variant="secondary"
            onClick={() => setShowDeleteConfirmation(false)}
          >
            Cancel
          </Button>
          <Button
            size={'sm'}
            variant="danger"
            onClick={() => {
              setShowDeleteConfirmation(false);
              handleDelete(formData?.edits);
            }}
          >
            Delete
          </Button>
        </div>
      </ModalBody>
    </Modal>
  </>
    ;
}