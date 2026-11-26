import React, {useEffect, useRef, useState} from 'react';
import IVSBroadcastClient from 'amazon-ivs-web-broadcast';
import {useSiteContext} from "../content/Site";
import {Button, Form} from "react-bootstrap";
import {BsFullscreen, BsFullscreenExit, BsPower} from "react-icons/bs";
import './IVSBroadcaster.css';
import {RTCMonitor} from "./RTCMonitor";

/**
 *
 * @param {LivestreamData} livestreamData
 * @returns {Element}
 * @constructor
 */
export default function IVSBroadcaster({data}) {

  const {showErrorAlert} = useSiteContext();

  const canvasRef = useRef(null);
  const clientRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const displayRef = useRef(null);

  const [isOn, setIsOn] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen, setFullscreen] = useState(false);

  const [videoSources, setVideoSources] = useState(/** @type [MediaDeviceInfo] */ []);
  const [audioSources, setAudioSources] = useState(/** @type [MediaDeviceInfo] */ []);
  const [currentVideoSource, setCurrentVideoSource] = useState(/** @type MediaDeviceInfo */ null);
  const [currentAudioSource, setCurrentAudioSource] = useState(/** @type MediaDeviceInfo */ null);
  const [videoSettings, setVideoSettings] = useState(null);

  const streamConfigs = [
    {
      name: '1080p60 Landscape',
      maxResolution: {width: 1920, height: 1080},
      maxBitrate: 8500,
      maxFramerate: 60
    },

    {
      name: '1080p30 Landscape',
      maxResolution: {width: 1920, height: 1080},
      maxBitrate: 8500,
      maxFramerate: 30
    },
    {
      name: '720p60 Landscape',
      maxResolution: {width: 1280, height: 720},
      maxBitrate: 8500,
      maxFramerate: 60
    },
    {
      name: '720p30 Landscape',
      maxResolution: {width: 1280, height: 720},
      maxBitrate: 8500,
      maxFramerate: 30
    },
  ]
  const [currentStreamConfig, setCurrentStreamConfig] = useState(streamConfigs[0]);

  // Clean up hardware and stream if the user navigates away
  useEffect(() => {
    disconnect().then();
  }, []);

  useEffect(() => {
    if (isOn) {
      if (videoSources.length === 0) {
        // enumerate devices (also requests camera & microphone permission)
        getInputDevices().then(devices => {
          if (devices.videoDevices?.length) {
            setVideoSources(devices.videoDevices);
          }
          if (devices.audioDevices?.length) {
            setAudioSources(devices.audioDevices);
          }
        }).catch(err => showErrorAlert(`Error getting input devices.`, err));
      }
      if (!clientRef.current) {
        connect(currentStreamConfig).then(() => {
        }).catch(err => showErrorAlert(`Error connecting to stream.`, err));
      }
    } else if (clientRef.current) {
      disconnect().then().catch(err => showErrorAlert(`Error disconnecting to stream.`, err));
    }
  }, [isOn, videoSources, setVideoSources, setCurrentVideoSource, setAudioSources, setCurrentAudioSource])

  async function changeStreamConfig(newConfigName) {
    await disconnect();
    const newConfig = streamConfigs.find(config => config.name === newConfigName);
    if (newConfig) {
      if (isOn) {
        // create new connection
        await connect(newConfig);
        setCurrentStreamConfig(newConfig);
      } else {
        // just change config, don't connect
        setCurrentStreamConfig(newConfig);
      }
    } else {
      showErrorAlert(`Stream configuration ${newConfigName} not found.`);
    }
  }

  async function connect(streamConfig) {
    if (!streamConfig) {
      streamConfig = currentStreamConfig;
    }
    // Initialize the IVS Broadcast Client
    clientRef.current = IVSBroadcastClient.create({
      streamConfig: {
        maxResolution: streamConfig.maxResolution,
        maxBitrate: streamConfig.maxBitrate,
        maxFramerate: streamConfig.maxFramerate,
      },
      ingestEndpoint: data.IVSIngestEndpoint,
    });
    clientRef.current.attachPreview(canvasRef.current);

    // set inputs
    await changeInputs(currentVideoSource?.deviceId, currentAudioSource?.deviceId, streamConfig);
  }

  async function changeInputs(videoDeviceId, audioDeviceId, streamConfig) {
    if (!streamConfig) {
      streamConfig = currentStreamConfig;
    }
    if (clientRef.current) {
      // remove current video/audio sources from client, ignoring errors
      try {
        clientRef.current.removeVideoInputDevice('camera_layer');
      } catch (err) {
        // ignore
      }
      try {
        clientRef.current.removeAudioInputDevice('mic_layer');
      } catch (err) {
        // ignore
      }

      // stop existing stream
      stopMediaStream();

      // get new stream
      const params = {};
      if (videoDeviceId?.length) {
        params.video = {
          deviceId: videoDeviceId,
          width: {ideal: streamConfig.maxResolution.width},
          height: {ideal: streamConfig.maxResolution.height},
          frameRate: {ideal: streamConfig.maxFramerate},
          aspectRatio: {ideal: streamConfig.maxResolution.width / streamConfig.maxResolution.height},
        };
      }
      if (audioDeviceId?.length) {
        params.audio = {deviceId: audioDeviceId};
      }
      if (params.video || params.audio) {
        // create new stream
        const stream = await navigator.mediaDevices.getUserMedia(params);
        mediaStreamRef.current = stream;
        if (params.video) {
          await clientRef.current.addVideoInputDevice(stream, 'camera_layer', {index: 0});
          const track = stream.getVideoTracks()[0];
          const settings = track.getSettings()
          setVideoSettings(settings);
        } else {
          // no video input
          clearCanvas();
          setVideoSettings(null);
        }
        if (params.audio) {
          await clientRef.current.addAudioInputDevice(stream, 'mic_layer');
        }
      } else {
        clearCanvas();
        setVideoSettings(null);
      }
    }
    setCurrentVideoSource(videoSources.find(source => source.deviceId === videoDeviceId));
    setCurrentAudioSource(audioSources.find(source => source.deviceId === audioDeviceId));
  }

  async function disconnect() {
    await stopBroadcast();
    await changeInputs(null, null);
    if (clientRef.current) {
      clientRef.current.detachPreview();
      clientRef.current.delete();
      clientRef.current = null;
    }
    clearCanvas();
  }

  function clearCanvas() {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.fillStyle = 'black'; // Optional on a fresh canvas, as black is the default
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }

  function stopMediaStream() {
    if (mediaStreamRef.current) {
      // stop media stream
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }

  /**
   * Get the list of available devices.
   *
   * @returns {Promise<{videoDevices: MediaDeviceInfo[], audioDevices: MediaDeviceInfo[]}>}
   */
  async function getInputDevices() {
    // getting user media triggers permissions
    mediaStreamRef.current = await navigator.mediaDevices.getUserMedia(
      {
        video: {
          width: {ideal: currentStreamConfig.maxResolution.width},
          height: {ideal: currentStreamConfig.maxResolution.height},
          frameRate: {ideal: currentStreamConfig.maxFramerate},
          aspectRatio: {ideal: currentStreamConfig.maxResolution.width / currentStreamConfig.maxResolution.height},
        },
        audio: true
      }
    );
    stopMediaStream();

    // 2. Enumerate and filter devices
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter((d) => d.kind === 'videoinput');
    const audioDevices = devices.filter((d) => d.kind === 'audioinput');
    return {videoDevices, audioDevices};
  }

  async function startBroadcast() {
    try {
      setIsLoading(true);
      await clientRef.current.startBroadcast(data.IVSStreamKey);
      setIsLoading(false);
      setIsStreaming(true);
    } catch (err) {
      showErrorAlert('Could not start broadcast.', err);
      await stopBroadcast();
      setIsLoading(false);
      setIsStreaming(false);
    }
  }

  async function stopBroadcast() {
    try {
      if (clientRef.current) {
        await clientRef.current.stopBroadcast();
      }
    } catch (err) {
      showErrorAlert('Error stopping broadcast', err);
    } finally {
      setIsStreaming(false);
    }
  }

  async function requestFullscreen() {
    if (displayRef.current.requestFullscreen) {
      await displayRef.current.requestFullscreen();
    } else {
      displayRef.current.classList.add('pseudo-fullscreen');
      setFullscreen(true)
    }
  }

  async function exitFullscreen() {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else {
      displayRef.current.classList.remove('pseudo-fullscreen');
      setFullscreen(false);
    }
  }

  document.addEventListener("fullscreenchange", handleFullScreen);

  function handleFullScreen() {
    setFullscreen(!isFullscreen);
  }

  return (
    <div
      className={'position-relative w-100 d-flex'}
      ref={displayRef}
      style={{backgroundColor: 'black', aspectRatio: '16 / 9'}}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          backgroundColor: '#000',
        }}
      />
      {videoSettings &&
        <div
          className={'position-absolute top-0 start-0 m-2'}
          style={{textShadow: '1px 1px 0 black'}}
        >
          <div>Camera: {videoSettings.width}x{videoSettings.height} {videoSettings.frameRate}fps</div>
          <RTCMonitor isBroadcasting={isStreaming}/>
        </div>
      }
      {isFullscreen ?
        <BsFullscreenExit
          className={'m-3 position-absolute top-0 end-0'}
          onClick={exitFullscreen}
          style={{color: 'white', cursor: 'pointer'}}
          size={20}
        />
        :
        <BsFullscreen
          className={'m-3 position-absolute top-0 end-0'}
          onClick={requestFullscreen}
          style={{color: 'white', cursor: 'pointer'}}
          size={20}
        />
      }
      <div
        className="p-2 gap-2 d-flex flex-row align-items-center justify-content-start position-absolute bottom-0 left-0 w-100">
        <Button
          id={'OnOffButton'}
          className={'text-nowrap'}
          variant={isOn ? 'danger' : 'success'}
          onClick={() => setIsOn(!isOn)}
          disabled={isLoading || isStreaming}
          size={'sm'}
        >
          <BsPower size={12}/>
        </Button>
        <Form.Select
          name={'StreamConfig'}
          size={'sm'}
          onChange={(e) => changeStreamConfig(e.target.value)}
          value={currentStreamConfig.name}
          disabled={isLoading || isStreaming}
        >
          {streamConfigs.map(config => (
            <option
              key={config.name}
              value={config.name}
            >
              {config.name}
            </option>))}
        </Form.Select>
        <Form.Select
          name={'VideoSource'}
          size={'sm'}
          disabled={isLoading || isStreaming}
          onChange={(e) => changeInputs(e.target.value, currentAudioSource?.deviceId)}
          value={currentVideoSource?.deviceId || ''}
        >
          {videoSources.map(source => (
            <option
              key={source.deviceId}
              value={source.deviceId}
            >
              {source.label}
            </option>))}
          <option value={''}>Video Off</option>
        </Form.Select>
        <Form.Select
          name={'AudioSource'}
          size={'sm'}
          disabled={isLoading || isStreaming}
          onChange={(e) => changeInputs(currentVideoSource?.deviceId, e.target.value)}
          value={currentAudioSource?.deviceId || ''}
        >
          {audioSources.map(source => (
            <option
              key={source.deviceId}
              value={source.deviceId}
            >
              {source.label}
            </option>))}
          <option value={''}>Audio Off</option>
        </Form.Select>
        {isStreaming ?

          <Button
            className={'text-nowrap'}
            onClick={stopBroadcast}
            variant={'danger'}
            size={'sm'}
          >
            Stop Stream
          </Button>

          :
          <Button
            className={'text-nowrap'}
            variant={'primary'}
            onClick={startBroadcast}
            disabled={isLoading || !isOn || !currentVideoSource}
            size={'sm'}
          >
            {isLoading ? 'Connecting...' : 'Go Live'}
          </Button>
        }
      </div>
    </div>
  );
}
