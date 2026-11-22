import React, {useRef, useState, useEffect} from 'react';
import IVSBroadcastClient, {STANDARD_LANDSCAPE} from 'amazon-ivs-web-broadcast';
import {useSiteContext} from "../content/Site";
import {Button} from "react-bootstrap";

/**
 *
 * @param {LivestreamData} livestreamData
 * @returns {Element}
 * @constructor
 */
export default function IVSBroadcaster({data}) {

  const canvasRef = useRef(null);
  const clientRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const {showErrorAlert} = useSiteContext();

  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Clean up hardware and stream if the user navigates away
  useEffect(() => {
    return () => {
      stopBroadcast().then(() => {
        console.debug(`Broadcast stopped due to unload.`);
      })
    };
  }, []);

  const startBroadcast = async () => {
    try {
      setIsLoading(true);
      // Initialize the IVS Broadcast Client
      const client = IVSBroadcastClient.create({
        streamConfig: STANDARD_LANDSCAPE,
        ingestEndpoint: data.IVSIngestEndpoint,
      });
      clientRef.current = client;

      // Attach the preview canvas
      if (canvasRef.current) {
        client.attachPreview(canvasRef.current);
      }

      // Request camera and microphone permissions
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {width: 1280, height: 720, frameRate: 30},
        audio: true,
      });
      mediaStreamRef.current = stream;

      // 5. Add video/audio devices to the IVS mixer
      await client.addVideoInputDevice(stream, 'camera_layer', {index: 0});
      await client.addAudioInputDevice(stream, 'mic_layer');

      // 6. Start broadcasting to Amazon IVS
      await client.startBroadcast(data.IVSStreamKey);
      setIsStreaming(true);
    } catch (err) {
      showErrorAlert('Could not start broadcast', err);
      stopBroadcast().then(() => {
        // TODO cleanup
      })
    } finally {
      setIsLoading(false);
    }
  };

  const stopBroadcast = async () => {
    try {
      if (clientRef.current) {
        await clientRef.current.stopBroadcast();
        clientRef.current.delete();
        clientRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
    } catch (err) {
      showErrorAlert('Error stopping broadcast', err);
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className={'d-flex flex-column'}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          maxWidth: '960px',
          aspectRatio: '16 / 9',
          backgroundColor: '#000',
        }}
      />
      <div>
        {!isStreaming ? (
          <Button
            className={'mt-2'}
            variant={'success'}
            onClick={startBroadcast}
            disabled={isLoading}
          >
            {isLoading ? 'Connecting...' : 'Go Live'}
          </Button>
        ) : (
          <Button
            className={'mt-2'}
            onClick={stopBroadcast}
            variant={'danger'}
          >
            Stop Stream
          </Button>
        )}
      </div>
    </div>
  );
}
