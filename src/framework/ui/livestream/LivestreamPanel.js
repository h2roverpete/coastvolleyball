import {
  Tabs, Tab,
} from "react-bootstrap";
import {lazy, Suspense, useEffect, useState} from "react";
import {useRestApi} from "../../api/RestApi";
import {useSiteContext} from "../content/Site";
import {useAuth} from "../../auth/AuthProvider";
import {Resource, Permission} from "../../auth/Permissions";
import FormEditor from "../editor/FormEditor";
import LivestreamFields from "./LivestreamFields";
import LivestreamSettings from "./LivestreamSettings";

const IVSBroadcaster = lazy(() => import("./IVSBroadcaster"));
const LivestreamMediaList = lazy(() => import("./LivestreamMediaList"));
const LivestreamPlayerPanel = lazy(() => import("./LivestreamPlayerPanel"));

export default function LivestreamPanel({data, livestreamId}) {

  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();
  const {hasPermission} = useAuth();

  const [livestreamData, setLivestreamData] = useState(data);

  const canBroadcast = hasPermission(Resource.LIVESTREAM, Permission.BROADCAST);
  const canAdmin = hasPermission(Resource.LIVESTREAM, Permission.ADMIN);

  useEffect(() => {
    if (!livestreamData && livestreamId && Livestreams) {
      Livestreams.getLivestream(livestreamId).then(result => {
        setLivestreamData(result);
      }).catch(error => {
        showErrorAlert(error);
      })
    }
  }, [data, livestreamData, livestreamId, Livestreams, showErrorAlert]);

  return <>
    {livestreamData && <Suspense>
      {canBroadcast ?
        <div className="Editor H100 W100">
          <Tabs defaultActiveKey={'view'}>
            <Tab title={'View'} eventKey={'view'} className={'CanScrollY'} mountOnEnter>
              <Suspense><LivestreamPlayerPanel livestreamData={livestreamData}/></Suspense>
            </Tab>
            <Tab title={'Broadcast'} eventKey={'broadcast'} className={'CanScrollY'} mountOnEnter
                 unmountOnExit>
              <Suspense><IVSBroadcaster data={livestreamData}/></Suspense>
            </Tab>
            {canAdmin &&
              <Tab title={'Recordings'} eventKey={'recordings'} mountOnEnter>
                <h5>Recordings</h5>
                <Suspense><LivestreamMediaList livestreamData={livestreamData}/></Suspense>
              </Tab>
            }
            {canAdmin &&
              <Tab title={'Settings'} eventKey={'streaming'} className={'CanScrollY'} mountOnEnter>
                <h5>Streaming Settings</h5>
                <Suspense><LivestreamSettings livestreamData={livestreamData}/></Suspense>
              </Tab>
            }
            {canAdmin &&
              <Tab title={'Configuration'} eventKey={'settings'} className={'CanScrollY'} mountOnEnter>
                <h5>Livestream Configuration</h5>
                <Suspense><FormEditor><LivestreamFields
                  data={livestreamData}
                  siteId={livestreamData.SiteID}
                /></FormEditor></Suspense>
              </Tab>
            }
          </Tabs>
        </div>
        :
        <LivestreamPlayerPanel livestreamData={livestreamData}/>
      }
    </Suspense>
    }
  </>
    ;
}