import React, {useCallback} from 'react';
import {
  initWebRTCStatsInterceptor,
  useLowLatencyBitrate,
} from './useLowLatencyBitrate';

// Patch RTCPeerConnection before instantiating the client
initWebRTCStatsInterceptor();

export const RTCMonitor = ({isBroadcasting}) => {

  const handleStatsCallback = useCallback((currentStats) => {
    if (currentStats.totalKbps < 500) {
      console.warn('Low upload bitrate detected:', currentStats.totalKbps, 'kbps');
    }
  }, []);

  const stats = useLowLatencyBitrate(isBroadcasting, handleStatsCallback, 2000);

  return (
    <div>
      <div>Status: {isBroadcasting ? 'Live' : 'Offline'}</div>
      {stats ? (
        <>
          <div>Total Bitrate: {stats.totalKbps} kbps</div>
          <div>Video / Audio: {stats.videoKbps} kbps / {stats.audioKbps} kbps</div>
          <div>FPS: {stats.fps} | Packets Lost: {stats.packetsLost}</div>
        </>
      ) : <>
        {isBroadcasting && <div>Waiting for stream metrics...</div>}
      </>}
    </div>
  );
};
