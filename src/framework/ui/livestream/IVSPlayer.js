import React, {useEffect, useRef, useState} from 'react';
import {useRestApi} from "../../api/RestApi";
import './IVSPlayer.css';
import {useSiteContext} from "../content/Site";
import {create, isPlayerSupported, MediaPlayer, PlayerEventType, PlayerState} from 'amazon-ivs-player';
import {isValidUrl} from "../../util/Validators";

/**
 * Display a live stream player in the browser.
 *
 * @param {LivestreamData} data
 * @param {String} url
 * @param {Boolean} replayAvailable
 * @returns {Element}
 * @constructor
 */
export default function IVSPlayer({data, url, replayAvailable}) {

  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  const [streamInfo, setStreamInfo] = useState(null);

  const playerRef = useRef(/** @type MediaPlayer */null);
  const videoRef = useRef(/** @type HTMLVideoElement */ null);

  useEffect(() => {
    // delete player on unload
    return () => {
      deletePlayer();
    }
  }, []);

  useEffect(() => {
    if (playerRef.current && !data && !url) {
      // delete player if no source is specified
      deletePlayer();
    }
  }, [playerRef, data, url])

  function deletePlayer() {
    if (playerRef.current) {
      playerRef.current.pause();
      if (videoRef.current) {
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      }
      playerRef.current.delete();
      playerRef.current = null;
    }
  }

  useEffect(() => {
    // update stream status every 10 seconds while not streaming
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
    return () => clearInterval(intervalId);
  }, [data, Livestreams, setStreamInfo, showErrorAlert]);

  /**
   * Handle stream ended event.
   */
  function onStreamEnded() {
    deletePlayer()
    setStreamInfo(null);
  }

  useEffect(() => {
    if (data && streamInfo && !playerRef.current && isPlayerSupported && data.IVSPlaybackURL) {
      playerRef.current = create({
        wasmWorker: '/ivs/amazon-ivs-wasmworker.min.js',
        wasmBinary: '/ivs/amazon-ivs-wasmworker.min.wasm',
      });
      playerRef.current.addEventListener(PlayerState.ENDED, onStreamEnded)
      playerRef.current.attachHTMLVideoElement(videoRef.current);
      playerRef.current.load(data.IVSPlaybackURL);
      playerRef.current.play();
    }
  }, [streamInfo, data, playerRef, isPlayerSupported]);

  useEffect(() => {
    if (url && isValidUrl(url) && videoRef.current) {
      if (!playerRef.current) {
        playerRef.current = create({
          wasmWorker: '/ivs/amazon-ivs-wasmworker.min.js',
          wasmBinary: '/ivs/amazon-ivs-wasmworker.min.wasm',
        });
        playerRef.current.attachHTMLVideoElement(videoRef.current);
      }
      playerRef.current.load(url);
      playerRef.current.setMuted(true);
      playerRef.current.play();
    }
  }, [url, isValidUrl, videoRef]);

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
          {data?.LivestreamName} is not currently streaming. Please wait for the livestream to start{replayAvailable && ', or select a past livestream to replay'}.
        </div>
      }
    </div>
  </>;
};