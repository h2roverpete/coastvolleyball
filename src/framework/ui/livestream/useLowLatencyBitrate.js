import { useEffect, useRef, useState } from 'react';

let activePeerConnection = null;
let isPatched = false;

export function initWebRTCStatsInterceptor() {
  if (isPatched || typeof window === 'undefined' || !window.RTCPeerConnection) return;

  const OriginalPC = window.RTCPeerConnection;

  class TrackedRTCPeerConnection extends OriginalPC {
    constructor(configuration) {
      super(configuration);
      activePeerConnection = this;
    }
  }

  window.RTCPeerConnection = TrackedRTCPeerConnection;
  isPatched = true;
}

export function useLowLatencyBitrate(
  isBroadcasting,
  onBitrateUpdate,
  intervalMs = 2000
) {
  const [stats, setStats] = useState(null);
  const prevRef = useRef(null);

  useEffect(() => {
    if (!isBroadcasting) {
      prevRef.current = null;
      setStats(null);
      return;
    }

    const pollStats = async () => {
      const pc = activePeerConnection;
      if (!pc || pc.connectionState === 'closed') return;

      try {
        const report = await pc.getStats();
        let videoBytes = 0;
        let audioBytes = 0;
        let fps = 0;
        let packetsLost = 0;
        let timestamp = 0;

        report.forEach((stat) => {
          if (stat.type === 'outbound-rtp') {
            const kind = stat.kind ?? stat.mediaType;
            timestamp = stat.timestamp;

            if (kind === 'video') {
              videoBytes += stat.bytesSent ?? 0;
              fps = stat.framesPerSecond ?? 0;
            } else if (kind === 'audio') {
              audioBytes += stat.bytesSent ?? 0;
            }
          } else if (stat.type === 'remote-inbound-rtp') {
            packetsLost += stat.packetsLost ?? 0;
          }
        });

        if (prevRef.current && timestamp > prevRef.current.timestamp) {
          const elapsedSec = (timestamp - prevRef.current.timestamp) / 1000;
          const videoKbps = Math.round(((videoBytes - prevRef.current.videoBytes) * 8) / 1000 / elapsedSec);
          const audioKbps = Math.round(((audioBytes - prevRef.current.audioBytes) * 8) / 1000 / elapsedSec);

          const currentStats = {
            videoKbps: Math.max(0, videoKbps),
            audioKbps: Math.max(0, audioKbps),
            totalKbps: Math.max(0, videoKbps + audioKbps),
            fps,
            packetsLost,
          };

          setStats(currentStats);
          if (onBitrateUpdate) {
            onBitrateUpdate(currentStats);
          }
        }

        if (timestamp > 0) {
          prevRef.current = { videoBytes, audioBytes, timestamp };
        }
      } catch (err) {
        console.error('Failed to read WebRTC stats:', err);
      }
    };

    const timer = window.setInterval(pollStats, intervalMs);
    return () => window.clearInterval(timer);
  }, [isBroadcasting, onBitrateUpdate, intervalMs]);

  return stats;
}
