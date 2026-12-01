import React, {useEffect, useRef, useState} from 'react';
import IVSBroadcastClient from 'amazon-ivs-web-broadcast';
import {useSiteContext} from "../content/Site";
import {Button, Form} from "react-bootstrap";
import {
  BsAspectRatio,
  BsBadgeHd,
  BsBadgeSd, BsCameraVideo, BsCameraVideoOff,
  BsCheck,
  BsFullscreen,
  BsFullscreenExit, BsMic, BsMicMute,
  BsPower,
  BsSpeedometer2
} from "react-icons/bs";
import './IVSBroadcaster.css';
import {RTCMonitor} from "./RTCMonitor";
import Fullscreen from "../../util/Fullscreen";
import {createPortal} from "react-dom";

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

  // UI states
  const [isOn, setIsOn] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fullscreenApi, setFullscreenApi] = useState(/** @type FullscreenApi */ null);
  const [portalHost, setPortalHost] = useState(/** @type HTMLDivElement */ null);

  // source and setting states
  const [videoSources, setVideoSources] = useState(/** @type [MediaDeviceInfo] */ null);
  const [audioSources, setAudioSources] = useState(/** @type [MediaDeviceInfo] */ null);
  const [currentVideoSource, setCurrentVideoSource] = useState(/** @type String */ '');
  const [currentAudioSource, setCurrentAudioSource] = useState(/** @type String */ '');
  const [videoSettings, setVideoSettings] = useState(null);
  const [videoResolution, setVideoResolution] = useState(1080);
  const [videoAspectRatio, setVideoAspectRatio] = useState('16/9');
  const [videoFrameRate, setVideoFrameRate] = useState(30);

  /**
   * @typedef MenuItem
   * @property {Number|String} value
   * @property {String} label
   */

  /** @type {[MenuItem]} */
  const videoResolutions = [
    {value: 1080, label: '1080p'},
    {value: 720, label: '720p'},
    {value: 480, label: '480p'},
    {value: 360, label: '360p'},
    {value: 160, label: '160p'},
  ];

  /** @type {[MenuItem]} */
  const videoAspectRatios = [
    {value: '16/9', label: '16/9 landscape'},
    {value: '9/16', label: '16/9 portrait'},
    {value: '4/3', label: '4/3 landscape'},
    {value: '3/4', label: '4/3 portrait'},
    {value: '1', label: 'square'}
  ];

  /** @type {[MenuItem]} */
  const videoFrameRates = [
    {value: 30, label: '30 fps'},
    {value: 60, label: '60 fps'},
  ];

  useEffect(() => {
    return () => {
      // Clean up media stream and broadcast client on unmount
      disconnect().then().catch();
    }
  }, []);

  /**
   * Initialize and connect to the streaming client.
   * @returns {Promise<>}
   */
  async function connect() {

    // make sure any existing session is disconnected
    await disconnect();

    // Initialize the IVS Broadcast Client
    clientRef.current = IVSBroadcastClient.create({
      streamConfig: {
        maxResolution: getVideoDimensions(),
        maxBitrate: 8500,
        maxFramerate: videoFrameRate,
      },
      ingestEndpoint: data.IVSIngestEndpoint,
    });

    // attach preview
    clientRef.current.attachPreview(canvasRef.current);

    // populate input device lists
    await getInputDevices();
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

  async function changeConfig() {

    let dimensions = getVideoDimensions();
    setAspectRatio(dimensions.width / dimensions.height);

    if (clientRef.current) {

      // remove client inputs
      await removeClientInputs();

      // stop existing media stream and delete it
      stopMediaStream();

      // reconnect the client
      await connect();

      // create a new stream
      const params = {};
      if (currentVideoSource?.length) {
        if (window.matchMedia("(orientation: portrait)").matches) {
          // when a mobile device in portrait orientation, request landscape camera
          dimensions = {
            width: Math.max(dimensions.width, dimensions.height),
            height: Math.min(dimensions.width, dimensions.height),
          };
        }
        params.video = {
          deviceId: currentVideoSource,
          width: {ideal: dimensions.width},
          height: {ideal: dimensions.height},
          frameRate: {ideal: videoFrameRate},
          aspectRatio: {ideal: eval(videoAspectRatio)},
        };
      }
      if (currentAudioSource?.length) {
        params.audio = {deviceId: currentAudioSource};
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
  }

  /**
   * Respond to configuration changes.
   */
  useEffect(() => {
    if (isOn) {
      // update configuration
      changeConfig().then().catch(err => showErrorAlert(`Error changing configuration.`, err));
    } else {
      // just change preview aspect ratio
      const dimensions = getVideoDimensions();
      setAspectRatio(dimensions.width / dimensions.height);
    }
  }, [currentVideoSource, currentAudioSource, videoResolution, videoAspectRatio, videoFrameRate]);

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

  /**
   * Clear the display canvas (fill with black)
   */
  function clearCanvas() {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.fillStyle = 'black'; // Optional on a fresh canvas, as black is the default
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }

  /**
   * Stop the current media stream and delete the reference to it
   */
  function stopMediaStream() {
    if (mediaStreamRef.current) {
      // stop media stream
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }

  /**
   * Parse the current resolution and aspect ratio and return target width & height.
   *
   * @returns {{width: number, height: number}}
   */
  function getVideoDimensions() {
    const ratio = eval(videoAspectRatio);
    if (ratio > 1) {
      // landscape
      return {
        width: videoResolution * ratio,
        height: videoResolution,
      }
    } else if (ratio < 1) {
      // portrait
      return {
        width: videoResolution,
        height: videoResolution * (1 / ratio),
      }
    } else {
      // square
      return {
        width: videoResolution,
        height: videoResolution,
      }
    }
  }

  /**
   * Populate the lists of available input media devices.
   * Triggers camera permissions on the user's device.
   *
   * @returns {Promise<void>}
   */
  async function getInputDevices() {

    if (!videoSources || !audioSources) {
      // requesting user media triggers permissions
      const dimensions = getVideoDimensions();
      mediaStreamRef.current = await navigator.mediaDevices.getUserMedia(
        {
          video: {
            width: {ideal: dimensions.width},
            height: {ideal: dimensions.height},
            frameRate: {ideal: videoFrameRate},
            aspectRatio: {ideal: eval(videoAspectRatio)},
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
    }
  }

  /**
   * Start broadcasting the RTMP stream and manage states.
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
   * Toggle on and off.
   * @returns {Promise<void>}
   */
  async function handleOnOff() {
    if (isOn) {
      await disconnect();
      setIsOn(false);
    } else {
      await connect();
      await changeConfig();
      setIsOn(true);
    }
  }

  /**
   * Set the aspect ratio of the preview display.
   * @param {Number} ratio
   */
  function setAspectRatio(ratio) {
    const elem = document.querySelector('.IVSBroadcaster');
    if (elem) {
      elem.style.aspectRatio = `${ratio}`;
      elem.style.width = `min(100cqw, calc(100cqh * ${ratio}))`;
    }
  }

  return <Fullscreen onPortalHost={setPortalHost} onApi={setFullscreenApi} className={'IVSBroadcasterFrame'}>
    {portalHost && createPortal(<div className={'IVSBroadcaster'}>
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
      {fullscreenApi?.isFullscreen ?
        <BsFullscreenExit
          className={'m-3 position-absolute top-0 end-0'}
          onClick={fullscreenApi?.exitFullscreen}
          style={{color: 'white', cursor: 'pointer'}}
          size={20}
        />
        :
        <BsFullscreen
          className={'m-3 position-absolute top-0 end-0'}
          onClick={fullscreenApi?.requestFullscreen}
          style={{color: 'white', cursor: 'pointer'}}
          size={20}
        />
      }
      <div
        className="SettingsPanel"
      >
        <Button
          id={'OnOffButton'}
          className={'SettingsButton'}
          variant={isOn ? 'danger' : 'success'}
          onClick={handleOnOff}
          disabled={isLoading || isStreaming}
          size={'sm'}
        >
          <BsPower size={12}/>
        </Button>
        <div className={'dropdown dropup'}>
          <div
            className={`SettingsButton${isLoading || isStreaming && ` Disabled`}`}
            aria-expanded="false"
            data-bs-toggle={isLoading || isStreaming ? 'off' : 'dropdown'}
            role={'button'}
          >
            {videoResolution >= 720 ? <BsBadgeHd className={'SettingsIcon'}/> : <BsBadgeSd className={'SettingsIcon'}/>}
          </div>
          <ul className={'Editor dropdown-menu'}>
            {videoResolutions?.map(item =>
              <li
                key={item.value}
                onClick={() => setVideoResolution(item.value)}
                role={'button'}
                className={'dropdown-item position-relative'}
              >
                {item.value === videoResolution && <BsCheck className={'MenuCheck'}/>}
                {item.label}
              </li>
            )}
          </ul>
        </div>
        <div className={'dropdown dropup'}>
          <div
            className={`SettingsButton${isLoading || isStreaming && ` Disabled`}`}
            aria-expanded="false"
            data-bs-toggle={isLoading || isStreaming ? 'off' : 'dropdown'}
            role={'button'}
          >
            <BsAspectRatio className={'SettingsIcon'}/>
          </div>
          <ul className={'Editor dropdown-menu'}>
            {videoAspectRatios?.map(item =>
              <li
                key={item.value}
                onClick={() => setVideoAspectRatio(item.value)}
                role={'button'}
                className={'dropdown-item position-relative'}
              >
                {item.value === videoAspectRatio && <BsCheck className={'MenuCheck'}/>}
                {item.label}
              </li>
            )}
          </ul>
        </div>
        <div className={'dropdown dropup'}>
          <div
            className={`SettingsButton${isLoading || isStreaming && ` Disabled`}`}
            aria-expanded="false"
            data-bs-toggle={isLoading || isStreaming ? 'off' : 'dropdown'}
            role={'button'}
          >
            <BsSpeedometer2  className={'SettingsIcon'}/>
          </div>
          <ul className={'Editor dropdown-menu'}>
            {videoFrameRates?.map(item =>
              <li
                key={item.value}
                onClick={() => setVideoFrameRate(item.value)}
                role={'button'}
                className={`dropdown-item position-relative${videoResolution < 720 && item.value > 30 ? ` disabled` : ``}`}
              >
                {item.value === videoFrameRate && <BsCheck className={'MenuCheck'}/>}
                {item.label}
              </li>
            )}
          </ul>
        </div>
        <div className={'dropdown dropup'}>
          <div
            className={`SettingsButton${isLoading || isStreaming && ` Disabled`}`}
            aria-expanded="false"
            data-bs-toggle={isLoading || isStreaming ? 'off' : 'dropdown'}
            role={'button'}
          >
            {currentVideoSource.length ? <BsCameraVideo  className={'SettingsIcon'}/> : <BsCameraVideoOff className={'SettingsIcon'}/>}
          </div>
          <ul className={'Editor dropdown-menu'}>
            <li
              onClick={() => setCurrentVideoSource('')}
              role={'button'}
              className={'dropdown-item position-relative'}
            >
              {currentVideoSource === '' && <BsCheck className={'MenuCheck'}/>}
              Video Off
            </li>
            {videoSources?.map(item =>
              <li
                key={item.deviceId}
                onClick={() => setCurrentVideoSource(item.deviceId)}
                role={'button'}
                className={'dropdown-item position-relative'}
              >
                {item.deviceId === currentVideoSource && <BsCheck className={'MenuCheck'}/>}
                {item.label}
              </li>
            )}
          </ul>
        </div>
        <div className={'dropdown dropup'}>
          <div
            className={`SettingsButton${isLoading || isStreaming && ` Disabled`}`}
            aria-expanded="false"
            data-bs-toggle={isLoading || isStreaming ? 'off' : 'dropdown'}
            role={'button'}
          >
            {currentAudioSource.length ? <BsMic  className={'SettingsIcon'}/> : <BsMicMute  className={'SettingsIcon'}/>}
          </div>
          <ul className={'Editor dropdown-menu'}>
            <li
              onClick={() => setCurrentVideoSource('')}
              role={'button'}
              className={'dropdown-item position-relative'}
            >
              {currentAudioSource === '' && <BsCheck className={'MenuCheck'}/>}
              Microphone Off
            </li>
            {audioSources?.map(item =>
              <li
                key={item.deviceId}
                onClick={() => setCurrentAudioSource(item.deviceId)}
                role={'button'}
                className={'dropdown-item position-relative'}
              >
                {item.deviceId === currentAudioSource && <BsCheck className={'MenuCheck'}/>}
                {item.label}
              </li>
            )}
          </ul>
        </div>
        {isStreaming ?
          <Button
            className={'SettingsButton'}
            onClick={stopBroadcast}
            variant={'danger'}
            size={'sm'}
          >
            Stop Stream
          </Button>
          :
          <Button
            className={'SettingsButton'}
            variant={'primary'}
            onClick={startBroadcast}
            disabled={isLoading || !isOn || !currentVideoSource}
            size={'sm'}
          >
            {isLoading ? 'Connecting...' : 'Go Live'}
          </Button>
        }
      </div>
    </div>, portalHost)}
  </Fullscreen>
    ;
}
