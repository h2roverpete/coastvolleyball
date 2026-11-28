import {useEffect, useState} from "react";
import {useRestApi} from "../../api/RestApi";
import {useFormData} from "../editor/FormEditor";
import CrudButtons from "../editor/CrudButtons";
import {Col, Form, Row} from "react-bootstrap";
import {useSiteContext} from "../content/Site";

/**
 *
 * @param {SiteData} siteData
 * @param {Number} livestreamId
 * @param {LivestreamRecordingData} [recordingData]
 * @param {LivestreamMediaData} [mediaData]
 * @param {function({LivestreamRecordingData})} [onUpdate]
 * @param {function({LivestreamRecordingData})} [onDelete]
 * @param {function()} [onCancel]
 * @constructor
 */
export default function LivestreamRecordingFields({siteData, livestreamId, recordingData, mediaData, onUpdate, onDelete, onCancel}) {

  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();
  const formData = useFormData();

  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (recordingData) {
      formData.setData(recordingData);
    } else if (mediaData) {
      formData.setData({
        LivestreamID: livestreamId,
        RecordedAt: mediaData.recordedAt,
        DurationMS: mediaData.durationMs,
        MediaRecordingID: mediaData.recordingId,
        MediaBasePrefix: mediaData.basePrefix,
        MediaURL: `${siteData.SiteRootUrl}/${mediaData.masterPlaylistKey}`
      });
    }
  }, [recordingData, mediaData, formData]);

  function isDataValid(data) {
    return data.RecordingTitle?.length > 0;
  }

  function handleUpdate(data) {
    setUpdating(true);
    Livestreams.insertOrUpdateLivestreamRecording(livestreamId,data).then(result => {
      setUpdating(false);
      onUpdate?.(result);
    }).catch(err => {
      showErrorAlert(err);
      setUpdating(false);
    });
  }

  function handleDelete(data) {
    setDeleting(true);
    Livestreams.deleteLivestreamRecording(data.LivestreamID,data.LivestreamRecordingID).then(result => {
      setDeleting(false);
      onDelete?.(data);
    }).catch(err => {
      showErrorAlert(err);
      setDeleting(false);
    })
  }

  const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium", // e.g., "Nov 25, 2026"
    timeStyle: "short",  // e.g., "7:30 AM"
  });

  const labelCols = 4;
  return <div className={'Editor'}>
    <Row>
      <Form.Label
        column={'sm'}
        sm={labelCols}
        htmlFor={'RecordingTitle'}
      >
        Published Name
      </Form.Label>
      <Col>
        <Form.Control
          size={'sm'}
          name={'RecordingTitle'}
          id={'RecordingTitle'}
          isValid={formData.isTouched('RecordingTitle') && formData.edits.RecordingTitle?.length > 0}
          isInvalid={formData.isTouched('RecordingTitle') && !(formData.edits.RecordingTitle?.length > 0)}
          value={formData.edits?.RecordingTitle || ''}
          onChange={(e) => formData.onDataChanged({name: 'RecordingTitle', value: e.target.value})}
        />
      </Col>
    </Row>
    <Row className="mt-2">
      <Form.Label
        column={'sm'}
        sm={labelCols}
        htmlFor={'RecordedAt'}
      >
        Recorded At
      </Form.Label>
      <Col>
        <Form.Control
          size={'sm'}
          name={'RecordedAt'}
          id={'RecordedAt'}
          value={formData.edits?.RecordedAt ? dateTimeFormatter.format(new Date(formData.edits?.RecordedAt)) : ''}
          disabled={true}
        />
      </Col>
    </Row>
    <Row className="mt-2">
      <Form.Label
        column={'sm'}
        sm={labelCols}
        htmlFor={'DurationMS'}
      >
        Duration
      </Form.Label>
      <Col>
        <Form.Control
          size={'sm'}
          name={'DurationMS'}
          id={'DurationMS'}
          value={formData.edits?.DurationMS ? new Date(formData.edits.DurationMS).toISOString().slice(11, 19) : ''}
          disabled={true}
        />
      </Col>
    </Row>
    <CrudButtons
      size={'sm'}
      keyName={'LivestreamRecordingID'}
      addAction={'Publish'}
      deleteAction={'Unpublish'}
      isDataValid={isDataValid}
      onUpdate={handleUpdate}
      onDelete={handleDelete}
      onCancel={onCancel}
      updating={updating}
      deleting={deleting}
    />
  </div>;

}