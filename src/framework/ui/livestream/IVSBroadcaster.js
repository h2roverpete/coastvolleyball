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

  // imports
  const {showErrorAlert} = useSiteContext();

  // refs
  const canvasRef = useRef(null);
  const clientRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const displayRef = useRef(null);

  // UI states
  const [isOn, setIsOn] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen, setFullscreen] = useState(false);

  // source and setting states
  const [videoSources, setVideoSources] = useState(/** @type [MediaDeviceInfo] */ null);
  const [audioSources, setAudioSources] = useState(/** @type [MediaDeviceInfo] */ null);
  const [currentVideoSource, setCurrentVideoSource] = useState(/** @type MediaDeviceInfo */ null);
  const [currentAudioSource, setCurrentAudioSource] = useState(/** @type MediaDeviceInfo */ null);
  const [videoSettings, setVideoSettings] = useState(null);

  /**
   * @typedef StreamConfig
   *
   * @property {String} name
   * @property {Number} maxResolution.width
   * @property {Number} maxResolution.height
   * @property {Number} maxBitrate
   * @property {Number} maxFramerate
   */

  /**
   * Fixed list of stream configurations.
   * The first item in the list is the default configuration.
   *
   * @type {[StreamConfig]}
   */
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
  const [currentStreamConfig, setCurrentStreamConfig] = useState(/** @type StreamConfig */ streamConfigs[0]);

  // Clean up hardware and stream if the user navigates away
  useEffect(() => {
    return () => disconnect();
  }, []);

  async function changeStreamConfig(newConfigName) {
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

  /**
   * Initialize and connect to the streaming client.
   *
   * @param [streamConfig] Optionally change the specified stream configuration when connecting.
   *
   * @returns {Promise<>}
   */
  async function connect(streamConfig) {
    if (!streamConfig) {
      // default to current config
      streamConfig = currentStreamConfig;
    } else {
      // update current config
      setCurrentStreamConfig(streamConfig);
    }

    // make sure any existing session is disconnected
    await disconnect();

    // Initialize the IVS Broadcast Client
    clientRef.current = IVSBroadcastClient.create({
      streamConfig: {
        maxResolution: streamConfig.maxResolution,
        maxBitrate: streamConfig.maxBitrate,
        maxFramerate: streamConfig.maxFramerate,
      },
      ingestEndpoint: data.IVSIngestEndpoint,
    });

    // attach preview
    clientRef.current.attachPreview(canvasRef.current);

    // populate input device lists
    await getInputDevices();

    // set client inputs
    await changeInputs(currentVideoSource?.deviceId, currentAudioSource?.deviceId, streamConfig);
  }

  /**
   * Remove existing inputs from the streaming client. (Input stream still needs to be disposed.)
   *
   * @returns {Promise<void>}
   */
  async function removeClientInputs() {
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
    }
  }

  /**
   * Change the input media devices.
   *
   * @param {String|null} videoDeviceId  Video device ID or null or empty string for no video.
   * @param {String|null} audioDeviceId  Audio device ID or null or empty string for no audio.
   *
   * @param {StreamConfig} [streamConfig] Optionally change the stream configuration along with the inputs.
   * @returns {Promise<void>}
   */
  async function changeInputs(videoDeviceId, audioDeviceId, streamConfig) {

    if (!streamConfig) {
      // use stream config from states
      streamConfig = currentStreamConfig;
    }

    if (clientRef.current) {

      // remove client inputs
      await removeClientInputs();

      // stop existing media stream and delete it
      stopMediaStream();

      // create a new stream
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
    setCurrentVideoSource(videoSources?.find(source => source.deviceId === videoDeviceId));
    setCurrentAudioSource(audioSources?.find(source => source.deviceId === audioDeviceId));
  }

  /**
   * Disconnect and clean up the streaming client.
   *
   * @returns {Promise<void>}
   */
  async function disconnect() {
    await stopBroadcast();
    await removeClientInputs();
    await stopMediaStream();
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

  /**
   * Stop the current media stream and delete the ref to it
   */
  function stopMediaStream() {
    if (mediaStreamRef.current) {
      // stop media stream
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }

  /**
   * Get the list of available input media devices and save to device state
   *
   * @returns {Promise<{videoDevices: MediaDeviceInfo[], audioDevices: MediaDeviceInfo[]}>}
   */
  async function getInputDevices() {

    if (!videoSources || !audioSources) {
      // requesting user media triggers permissions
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

      // stop the stream right away, it's just for listing devices
      stopMediaStream();

      // get the device lists
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === 'videoinput');
      const audioDevices = devices.filter((d) => d.kind === 'audioinput');

      // set states
      if (videoDevices?.length) {
        setVideoSources(videoDevices);
      } else {
        setVideoSources([]);
      }
      if (audioDevices?.length) {
        setAudioSources(audioDevices);
      } else {
        setAudioSources([]);
      }

      // return new device lists
      return {videoDevices, audioDevices};
    } else {
      // return saved device lists
      return {videoDevices: videoSources, audioDevices: audioSources};
    }
  }

  /**
   * Start broadcasting the RTMP stream and manage states.
   *
   * @returns {Promise<void>}
   */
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

  /**
   * Stop broadcasting the RTMP stream (but keep the client active)
   *
   * @returns {Promise<void>}
   */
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

  /**
   * Request full screen mode if available, otherwise use "pseudo-fullscreen" CSS.
   *
   * @returns {Promise<void>}
   */
  async function requestFullscreen() {
    if (displayRef.current.requestFullscreen) {
      await displayRef.current.requestFullscreen();
    } else {
      displayRef.current.classList.add('pseudo-fullscreen');
      setFullscreen(true)
    }
  }

  /**
   * Exit full screen mode or cancel "pseudo-fullscreen" CSS.
   *
   * @returns {Promise<void>}
   */
  async function exitFullscreen() {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else {
      displayRef.current.classList.remove('pseudo-fullscreen');
      setFullscreen(false);
    }
  }

  /**
   * Listen for full screen mode changes and update state.
   */
  document.addEventListener("fullscreenchange", handleFullScreen);

  function handleFullScreen() {
    setFullscreen(!isFullscreen);
  }

  async function handleOnOff() {
    if (isOn) {
      await disconnect();
      setIsOn(false);
    } else {
      await connect();
      setIsOn(true);
    }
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
          onClick={handleOnOff}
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
          {streamConfigs?.map(config =>
            <option
              key={config.name}
              value={config.name}
            >
              {config.name}
            </option>
          )}
        </Form.Select>
        <Form.Select
          name={'VideoSource'}
          size={'sm'}
          disabled={isLoading || isStreaming}
          onChange={(e) => changeInputs(e.target.value, currentAudioSource?.deviceId)}
          value={currentVideoSource?.deviceId || ''}
        >
          {videoSources?.map(source =>
            <option
              key={source.deviceId}
              value={source.deviceId}
            >
              {source.label}
            </option>
          )}
          <option value={''}>Video Off</option>
        </Form.Select>
        <Form.Select
          name={'AudioSource'}
          size={'sm'}
          disabled={isLoading || isStreaming}
          onChange={(e) => changeInputs(currentVideoSource?.deviceId, e.target.value)}
          value={currentAudioSource?.deviceId || ''}
        >
          {audioSources?.map(source =>
            <option
              key={source.deviceId}
              value={source.deviceId}
            >
              {source.label}
            </option>
          )}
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
