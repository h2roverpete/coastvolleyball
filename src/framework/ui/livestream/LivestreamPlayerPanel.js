import {lazy, Suspense, useState} from "react";

const LivestreamRecordingList = lazy(() => import("./LivestreamRecordingList"));
const NotificationSignupModal = lazy(() => import("./NotificationSignupModal"));
const IVSPlayer = lazy(() => import("./IVSPlayer"));

export default function LivestreamPlayerPanel({livestreamData}) {

  const [replayUrl, setReplayUrl] = useState(null);
  const [replayList, setReplayList] = useState([]);

  function handleReplay(data) {
    setReplayUrl(data.MediaURL);
  }

  return <Suspense>
    <IVSPlayer
      data={livestreamData}
      url={replayUrl}
      replayAvailable={replayList.length > 0}
    />
    <LivestreamRecordingList
      livestreamId={livestreamData?.LivestreamID}
      onView={handleReplay}
      onListLoaded={(items) => setReplayList(items)}
    />
    {livestreamData.SMSCampaignID > 0 && <>
      <NotificationSignupModal
        smsCampaignId={livestreamData.SMSCampaignID}
        livestreamId={livestreamData.LivestreamID}
      />
    </>}
  </Suspense>
}