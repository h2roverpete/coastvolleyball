import {useFormData} from "../editor/FormEditor";
import {useEffect, useState} from "react";
import {Button, Col, Form, Modal, Row} from "react-bootstrap";
import {useRestApi} from "../../api/RestApi"
import {useSiteContext} from "../content/Site";
import './LivestreamFields.css'
import CrudButtons from "../editor/CrudButtons";
import {isValidUrl} from "../../util/Validators";

/**
 * Display message that the user doesn't have permission to view the content.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function LivestreamFields({data, livestreamId, siteId, onUpdate, onDelete, onCancel}) {

  const {Sites} = useRestApi();
  const {showErrorAlert, siteData} = useSiteContext();
  const formData = useFormData();
  const {Livestreams, SMS} = useRestApi();

  const [sites, setSites] = useState();
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [smsCampaigns, setSmsCampaigns] = useState(null);

  useEffect(() => {
    if (!smsCampaigns) {
      SMS.getSmsCampaignsForSite(siteData.SiteID).then(result => {
        setSmsCampaigns(result);
      })
    }
  }, [siteData, smsCampaigns, setSmsCampaigns, SMS]);

  useEffect(() => {
    if (siteId && !formData.edits.SiteID) {
      formData.update({SiteID: siteId});
    }
  }, [data, siteId, formData]);

  useEffect(() => {
    if (!sites) {
      Sites.getSites().then((response) => {
        response = response.sort((a, b) => a.SiteName.localeCompare(b.SiteName));
        setSites(response);
      }).catch((error) => showErrorAlert(error));
    }
  }, [sites, Sites, showErrorAlert]);

  useEffect(() => {
    // TODO fix dependency loop here
    if (data && data.SandboxMode === undefined) {
      data.SandboxMode = true;
    }
    formData.update(data);
  }, [data])

  /**
   * Handle validation event from CrudButtons.
   */
  function isDataValid() {
    return formData.edits.LivestreamName?.length > 0
      && formData.edits.SiteID > 0
  }

  /**
   * Handle update event from CrudButtons.
   */
  function handleUpdate() {
    setUpdating(true);
    Livestreams.insertOrUpdateLivestream(formData.edits).then((result) => {
      formData.update(result);
      onUpdate?.(result);
      setUpdating(false);
    }).catch(error => {
      showErrorAlert(error);
      setUpdating(false);
    })
  }

  /**
   * Handle delete event from CrudButtons.
   */
  function handleDelete() {
    setShowDeleteConfirmation(false);
    setDeleting(true);
    Livestreams.deleteLivestream(formData.edits.LivestreamID).then((result) => {
      onDelete?.(result);
      setDeleting(false);
    }).catch(error => {
      showErrorAlert(error);
      setDeleting(false);
    });
  }

  const labelCols = 3;
  return <>
    <Row className={'mt-1'}>
      <Form.Label
        column={'sm'}
        sm={labelCols}
        htmlFor={'LivestreamName'}
      >
        Name
      </Form.Label>
      <Col>
        <Form.Control
          size={'sm'}
          id={'LivestreamName'}
          name={'LivestreamName'}
          isValid={formData.isTouched('LivestreamName') && formData.edits.LivestreamName?.length > 0}
          isInvalid={formData.isTouched('LivestreamName') && !(formData.edits.LivestreamName?.length > 0)}
          value={formData.edits?.LivestreamName || ''}
          onChange={(e) => formData.onDataChanged({name: 'LivestreamName', value: e.target.value})}
        />
      </Col>
    </Row>
    {!siteId && <Row className={'mt-2'}>
      <Form.Label
        column={'sm'}
        sm={labelCols}
        htmlFor={'SiteID'}
      >
        Site
      </Form.Label>
      <Col>
        <Form.Select
          size={'sm'}
          id={'SiteID'}
          name={'SiteID'}
          value={formData.edits?.SiteID || 0}
          onChange={(e) => formData.onDataChanged({name: 'SiteID', value: parseInt(e.target.value)})}
        >
          <option value={0}>(select a site)</option>
          {sites?.map((site) =>
            <option key={site.SiteID} value={site.SiteID}>
              {site.SiteName}
            </option>
          )}
        </Form.Select>
      </Col>
    </Row>}
    {smsCampaigns?.length > 0 && <>
      <Row className={'mt-2'}>
        <Form.Label column={'sm'} sm={labelCols} htmlFor={'SMSCampaignID'}>SMS Campaign</Form.Label>
        <Col>
          <Form.Select
            name={'SMSCampaignID'}
            id={'SMSCampaignID'}
            value={formData?.edits.SMSCampaignID || 0}
            size={'sm'}
            onChange={(e) => formData.onDataChanged({name: 'SMSCampaignID', value: parseInt(e.target.value)})}
          >
            <option value={'0'}>(none)</option>
            {smsCampaigns?.map((campaign) => <option key={campaign.SMSCampaignID}
                                                     value={campaign.SMSCampaignID}>{campaign.CampaignName}</option>)}
          </Form.Select>
        </Col>
      </Row>
      <Row className={'mt-2'}>
        <Form.Label column={'sm'} sm={labelCols} htmlFor={'ViewingURL'}>Viewing URL</Form.Label>
        <Col>
          <Form.Control
            name={'ViewingURL'}
            id={'ViewingURL'}
            value={formData.edits?.ViewingURL || ''}
            size={'sm'}
            isValid={formData.isTouched('ViewingURL') && formData.edits?.ViewingURL && isValidUrl(formData.edits?.ViewingURL)}
            isInvalid={formData.isTouched('ViewingURL') && formData.edits?.ViewingURL && !isValidUrl(formData.edits?.ViewingURL)}
            onChange={(e) => formData.onDataChanged({name: 'ViewingURL', value: e.target.value})}
            placeholder={siteData.SiteRootUrl}
          />
        </Col>
      </Row>
    </>}
    <CrudButtons
      size={'sm'}
      data={formData.edits}
      type="Livestream"
      keyName={'LivestreamID'}
      onUpdate={handleUpdate}
      onCancel={onCancel}
      onDelete={() => setShowDeleteConfirmation(true)}
      isDataValid={isDataValid}
      updating={updating}
      deleting={deleting}
    />
    <Modal
      show={showDeleteConfirmation}
      onHide={() => setShowDeleteConfirmation(false)}
      className={'Editor'}
      size={'sm'}
    >
      <Modal.Body className={'Editor'}>
        <h5>Delete Livestream</h5>
        <div>Are you sure you want to delete {data?.LivestreamName}? This action can't be undone.</div>
        <div className='mt-2 d-flex justify-content-end gap-2'>
          <Button size="sm" variant="secondary" onClick={() => setShowDeleteConfirmation(false)}>Cancel</Button>
          <Button size="sm" variant="danger" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal.Body>
    </Modal>
  </>;
}