import {
  Col,
  Row,
  Form,
  Tooltip,
  OverlayTrigger,
  Button, Tabs, Tab, Accordion,
} from "react-bootstrap";
import {BsCopy} from "react-icons/bs";
import {lazy, Suspense, useEffect, useState} from "react";
import IVSPlayer from "./IVSPlayer";
import EditorPanel from "../editor/EditorPanel";
import {useRestApi} from "../../api/RestApi";
import {useSiteContext} from "../content/Site";
import {useAuth} from "../../auth/AuthProvider";
import {Resource, Permission} from "../../auth/Permissions";
import NotificationSignupModal from "./NotificationSignupModal";
import FormEditor from "../editor/FormEditor";
import LivestreamSmsFields from "./LivestreamSmsFields";

const IVSBroadcaster = lazy(() => import("./IVSBroadcaster"));
const LivestreamRecordingList = lazy(() => import("./LivestreamRecordingList"));
const LivestreamMediaList = lazy(() => import("./LivestreamMediaList"));

export default function LivestreamPanel({data, livestreamId, menuItems}) {

  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();
  const {hasPermission} = useAuth();

  const [copyIngestUrlTooltip, setCopyIngestUrlTooltip] = useState('Copy URL to clipboard.');
  const [copyKeyTooltip, setCopyKeyTooltip] = useState('Copy key to clipboard.');
  const [livestreamData, setLivestreamData] = useState(data);
  const [replayUrl, setReplayUrl] = useState(null);

  const canBroadcast = hasPermission(Resource.LIVESTREAM, Permission.BROADCAST);
  const canAdmin = hasPermission(Resource.LIVESTREAM, Permission.ADMIN);
  const canEdit = hasPermission(Resource.PAGE, Permission.ADMIN);

  useEffect(() => {
    if (!livestreamData && livestreamId && Livestreams) {
      Livestreams.getLivestream(livestreamId).then(result => {
        setLivestreamData(result);
      }).catch(error => {
        showErrorAlert(error);
      })
    }
  }, [data, livestreamData, livestreamId, Livestreams, showErrorAlert]);

  function downloadConfigFile() {
    Livestreams.getConfigurationXml(livestreamData.LivestreamID).then((xml) => {
      const blob = new Blob([xml], {type: 'application/xml;charset=utf-8;'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${livestreamData.IVSChannelName}-config.xml`); // File name to save as
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }).catch((error) => {
      showErrorAlert(error);
    })
  }

  function handleReplay(recordingData) {
    setReplayUrl(recordingData.MediaURL);
  }

  return <>
    {livestreamData && <Suspense>
      {canBroadcast ? <div className={'d-flex w-100 flex-column'}>
        <Tabs defaultActiveKey={'view'}>
          <Tab title={'View'} eventKey={'view'} className={'p-2 border border-top-0'}>
            <IVSPlayer data={livestreamData} url={replayUrl}/>
            <LivestreamRecordingList livestreamId={livestreamData?.LivestreamID} onView={handleReplay}/>
            {livestreamData.SMSCampaignID > 0 && <>
              <NotificationSignupModal
                smsCampaignId={livestreamData.SMSCampaignID}
                livestreamId={livestreamData.LivestreamID}
              />
            </>}
          </Tab>
          <Tab title={'Broadcast'} eventKey={'broadcast'} className={'p-2 border border-top-0'}>
            <Suspense><IVSBroadcaster data={livestreamData}/></Suspense>
          </Tab>
          <Tab title={'Recordings'} eventKey={'recordings'} className={'p-2 border border-top-0'}>
            <Suspense><LivestreamMediaList livestreamData={livestreamData}/></Suspense>
          </Tab>
        </Tabs>
        <EditorPanel hideButtons={!canEdit} menuItems={menuItems}>
          <h5>Livestream Settings</h5>
          <Accordion className={'mt-3'} defaultActiveKey={'rtmp'}>
            <Accordion.Item eventKey={'rtmp'}>
              <Accordion.Header>RTMP Settings</Accordion.Header>
              <Accordion.Body>
                <Row className={'mt-3'}>
                  <Form.Label column={'sm'} htmlFor={'IVSIngestEndpoint'}>Secure Ingest URL</Form.Label>
                  <Col xs={8} className={'d-flex justify-content-start align-items-center'}>
                    <Form.Control
                      name={'IVSIngestEndpoint'}
                      value={`rtmps://${livestreamData.IVSIngestEndpoint}:443/app/`}
                      disabled={true}
                      size={'sm'}
                    />
                  </Col>
                  <Col xs={1} className={'d-flex p-0 justify-content-start align-items-center'}>
                    <OverlayTrigger
                      delay={{show: 500, hide: 0}}
                      overlay={<Tooltip>{copyIngestUrlTooltip}</Tooltip>}
                    >
                      <BsCopy
                        style={{cursor: 'pointer'}}
                        onClick={() => navigator.clipboard.writeText(`rtmps://${livestreamData.IVSIngestEndpoint}:443/app/`).then(() => setCopyIngestUrlTooltip('Copied to clipboard.'))}
                      />
                    </OverlayTrigger>
                  </Col>
                </Row>
                <Row className={'mt-2'}>
                  <Form.Label column={'sm'} htmlFor={'IVSStreamKey'}>Secure Stream Key</Form.Label>
                  <Col xs={8} className={'d-flex justify-content-start align-items-center'}>
                    <Form.Control
                      name={'IVSStreamKey'}
                      value={livestreamData.IVSStreamKey}
                      disabled={true}
                      size={'sm'}
                    />
                  </Col>
                  <Col xs={1} className={'d-flex p-0 justify-content-start align-items-center'}>
                    <OverlayTrigger
                      delay={{show: 500, hide: 0}}
                      overlay={<Tooltip>{copyKeyTooltip}</Tooltip>}
                    >
                      <BsCopy
                        style={{cursor: 'pointer'}}
                        onClick={() => navigator.clipboard.writeText(livestreamData.IVSStreamKey).then(() => setCopyKeyTooltip('Copied to clipboard.'))}
                      />
                    </OverlayTrigger>
                  </Col>
                </Row>
                <Row className={'mt-2'}>
                  <Form.Label column={'sm'} htmlFor={'NonSecureIVSIngestEndpoint'}>Non-Secure Ingest URL</Form.Label>
                  <Col xs={8} className={'d-flex justify-content-start align-items-center'}>
                    <Form.Control
                      name={'NonSecureIVSIngestEndpoint'}
                      value={`rtmp://${livestreamData.IVSIngestEndpoint}/app/`}
                      disabled={true}
                      size={'sm'}
                    />
                  </Col>
                  <Col xs={1} className={'d-flex p-0 justify-content-start align-items-center'}>
                    <OverlayTrigger
                      delay={{show: 500, hide: 0}}
                      overlay={<Tooltip>{copyIngestUrlTooltip}</Tooltip>}
                    >
                      <BsCopy
                        style={{cursor: 'pointer'}}
                        onClick={() => navigator.clipboard.writeText(`rtmp://${livestreamData.IVSIngestEndpoint}/app/`).then(() => setCopyIngestUrlTooltip('Copied to clipboard.'))}
                      />
                    </OverlayTrigger>
                  </Col>
                </Row>
                <Row className={'mt-2'} hidden>
                  <Col></Col>
                  <Col xs={8}>
                    <Button size={'sm'} onClick={downloadConfigFile}>
                      Download Blackmagic Configuration
                    </Button>
                  </Col>
                  <Col xs={1}></Col>
                </Row>
              </Accordion.Body>
            </Accordion.Item>
            {canAdmin &&
              <Accordion.Item eventKey={'notifications'}>
                <Accordion.Header>Notification Settings</Accordion.Header>
                <Accordion.Body> <FormEditor>
                  <LivestreamSmsFields livestreamData={livestreamData}/>
                </FormEditor>
                </Accordion.Body>
              </Accordion.Item>
            }
          </Accordion>
        </EditorPanel>
      </div> : <Suspense>
        <IVSPlayer data={livestreamData} url={replayUrl}/>
        <LivestreamRecordingList livestreamId={livestreamData?.LivestreamID} onView={handleReplay}/>
        {livestreamData.SMSCampaignID > 0 && <>
          <NotificationSignupModal
            smsCampaignId={livestreamData.SMSCampaignID}
            livestreamId={livestreamData.LivestreamID}
          />
        </>}
      </Suspense>
      }
    </Suspense>}
  </>
    ;
}