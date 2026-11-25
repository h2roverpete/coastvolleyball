import React, {useEffect, useRef, useState} from 'react';
import {useRestApi} from "../../api/RestApi";
import './IVSPlayer.css';
import {useSiteContext} from "../content/Site";
import {create, isPlayerSupported, MediaPlayer} from 'amazon-ivs-player';

/**
 * Display a live stream player in the browser.
 *
 * @param {LivestreamData} data
 * @returns {Element}
 * @constructor
 */
export default function IVSPlayer({data}) {

  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  const [streamInfo, setStreamInfo] = useState(null);

  const playerRef = useRef(/** @type MediaPlayer */null);
  const videoRef = useRef(/** @type HTMLVideoElement */ null);

  useEffect(() => {
    const getStreamInfo = () => {
      if (data) {
        Livestreams.getStreamInfo(data.LivestreamID).then((stream) => {
          if (!stream.error) {
            setStreamInfo(stream);
          }
        }).catch((err) => {
          showErrorAlert(`Error getting stream.`, err);
        })
      }
    }
    getStreamInfo();
    const intervalId = setInterval(getStreamInfo, 10000);
    return () => clearInterval(intervalId);
  }, [data, Livestreams, setStreamInfo, showErrorAlert]);

  useEffect(() => {
    if (data && streamInfo && !playerRef.current && isPlayerSupported && data.IVSPlaybackURL) {
      playerRef.current = create({
        wasmWorker: '/ivs/amazon-ivs-wasmworker.min.js',
        wasmBinary: '/ivs/amazon-ivs-wasmworker.min.wasm',
      });
      playerRef.current.attachHTMLVideoElement(videoRef.current);
      playerRef.current.load(data.IVSPlaybackURL);
      playerRef.current.play();
    }
  }, [streamInfo, data])

  return <>
    {data && <>
      <div className={'IVSPlayer'}>
        {streamInfo ?
          <video
            className={'IVSVideo'}
            ref={videoRef}
            controls={true}
          />
          :
          <div className={'IVSPlayerMessage'}>
            {data.LivestreamName} is not currently streaming. Please wait for the livestream to start.
          </div>
        }
      </div>
    </>}
  </>;
};