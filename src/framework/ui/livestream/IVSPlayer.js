import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useRestApi} from "../../api/RestApi";
import './IVSPlayer.css';
import {useSiteContext} from "../content/Site";
import {create, isPlayerSupported, PlayerState} from 'amazon-ivs-player';
import {isValidUrl} from "../../util/Validators";

/**
 * Display an IVS live stream player.
 *
 * @param {LivestreamData} [data]       Stream data for livestreaming
 * @param {String} [url]                Stream URL (.m3u8) to replay
 * @param {Boolean} replayAvailable     True to add a prompt to select a stream to replay
 * @returns {Element}
 * @constructor
 */
export default function IVSPlayer({data, url, replayAvailable}) {

  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  const [streamInfo, setStreamInfo] = useState(null);

  const playerRef = useRef(/** @type MediaPlayer */null);
  const videoRef = useRef(/** @type HTMLVideoElement */ null);
  const workerRef = useRef(null);

  useEffect(() => {
    return () => {
      // delete player on unload
      deletePlayer();
    }
  }, []);

  useEffect(() => {
    if (playerRef.current && !streamInfo && !url) {
      // delete player if no source available
      deletePlayer();
    }
  }, [playerRef, streamInfo, url])

  const onStreamEnded = useCallback(() => {
    // delay clearing the stream to allow server side status to change
    setTimeout(() => {
      // handle stream ended event
      setStreamInfo(null);
      deletePlayer();
    }, 1000);
  }, []);

  const createPlayer = useCallback(() => {
    if (!playerRef.current) {
      const OriginalWorker = window.Worker;
      try {

        if (!workerRef.current) {
          // create a worker wrapper so we can force it to terminate
          window.Worker = function (...args) {
            const instance = new OriginalWorker(...args);
            workerRef.current = instance;
            return instance;
          };
        }

        // create player if needed
        playerRef.current = create({
          wasmWorker: '/ivs/amazon-ivs-wasmworker.min.js',
          wasmBinary: '/ivs/amazon-ivs-wasmworker.min.wasm',
        });
        playerRef.current.addEventListener(PlayerState.ENDED, onStreamEnded)
      } finally {
        window.Worker = OriginalWorker;
      }
    }
    if (videoRef.current) {
      // attach video element to player
      playerRef.current.attachHTMLVideoElement(videoRef.current);
    }
  }, [videoRef, playerRef, onStreamEnded]);

  function deletePlayer() {
    if (playerRef.current) {
      playerRef.current.pause();
      playerRef.current.removeEventListener(PlayerState.ENDED, onStreamEnded)
      playerRef.current.delete();
      playerRef.current = null;
    }
    if (videoRef.current) {
      // detach src from video element
      videoRef.current.pause();
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }

  useEffect(() => {
    if (!streamInfo && data) {
      // check stream status every 10 seconds while not streaming
      let intervalId;
      const getStreamInfo = () => {
        if (data) {
          Livestreams.getStreamInfo(data.LivestreamID).then((stream) => {
            if (!stream.error) {
              setStreamInfo(stream);
              clearInterval(intervalId);
            }
          }).catch((err) => {
            showErrorAlert(`Error getting stream.`, err);
          })
        }
      }
      getStreamInfo();
      intervalId = setInterval(getStreamInfo, 10000);
      // return cleanup function
      return () => {
        clearInterval(intervalId);
      }
    }
  }, [data, Livestreams, streamInfo, setStreamInfo, showErrorAlert]);

  useEffect(() => {
    if (data && streamInfo && isPlayerSupported && data.IVSPlaybackURL) {
      // start playing live stream
      createPlayer();
      playerRef.current.load(data.IVSPlaybackURL);
      playerRef.current.setMuted(true);
      playerRef.current.play();
    }
  }, [streamInfo, createPlayer, data, playerRef, onStreamEnded]);

  useEffect(() => {
    if (url && isValidUrl(url) && videoRef.current) {
      // replay from url
      createPlayer();
      playerRef.current.load(url);
      playerRef.current.setMuted(true);
      playerRef.current.play();
    }
  }, [url, createPlayer, videoRef]);

  return <>
    <div className={'IVSPlayer'}>
      {(url !== null && isValidUrl(url)) || streamInfo !== null ?
        <video
          className={'IVSVideo'}
          ref={videoRef}
          controls={true}
        />
        :
        <div className={'IVSPlayerMessage'}>
          {data?.LivestreamName} is not currently streaming. Please wait for the livestream to
          start{replayAvailable && ', or select a past livestream to replay'}.
        </div>
      }
    </div>
  </>;
};