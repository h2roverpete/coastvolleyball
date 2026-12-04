import React, {useCallback, useEffect, useState} from "react";
import {useRestApi} from "framework/api/RestApi";
import {BsPause, BsPencil, BsPlay, BsSortDown, BsSortUp} from "react-icons/bs";
import {OverlayTrigger, Table, Tooltip} from "react-bootstrap";
import '../css/EditableRow.css';
import './LivestreamList.css';
import {useSiteContext} from "../content/Site";

export default function LivestreamRecordingList({livestreamId, onView, onListLoaded}) {

  // imports
  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  // states
  const [listItems, setListItems] = useState(/** @type {[LivestreamRecordingData]} */ null);
  const [sortKey, setSortKey] = useState('RecordedAt');
  const [sortAscending, setSortAscending] = useState(false);
  const [view, setView] = useState(null);

  const sortFunction = useCallback((a, b) => {
    switch (typeof a[sortKey]) {
      case 'number':
        return sortAscending ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey];
      case 'string':
        return sortAscending ? a[sortKey].localeCompare(b[sortKey]) : b[sortKey].localeCompare(a[sortKey]);
      default:
        return 0;
    }
  }, [sortKey, sortAscending]);

  useEffect(() => {
    if (!listItems && livestreamId) {
      Livestreams.getLivestreamRecordings(livestreamId).then(result => {
        result.sort(sortFunction);
        setListItems(result);
        onListLoaded?.(result);
      }).catch(e => {
        showErrorAlert(`Error getting recordings.`, e);
      })
    }
  }, [Livestreams, livestreamId, listItems, setListItems, sortFunction, showErrorAlert, onListLoaded]);

  useEffect(() => {
    if (listItems) {
      setListItems(prevValue => [...prevValue.sort(sortFunction)]);
    }
  }, [setListItems, sortKey, sortAscending, sortFunction, onListLoaded]);

  function onSortBy(key) {
    if (sortKey !== key) {
      console.debug(`Sort by ${key}`);
      setSortKey(key);
      setSortAscending(true);
    } else {
      console.debug(`Sort ascending ${!sortAscending}`);
      setSortAscending(!sortAscending);
    }
  }

  function handleView(item) {
    if (view === item) {
      setView(null);
      onView?.(null)
    } else {
      setView(item);
      onView?.(item)
    }
  }

  const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });

  return <>
    {listItems?.length > 0 && <div className="mt-3 d-flex h-100 flex-column w-100">
      <h3>Past Livestreams</h3>
      <div>Click on a livestream below to replay it.</div>
      <Table
        hover
        responsive
        style={{
          height: '100%',
          flexGrow: 1,
          overflowY: 'auto',
        }}
        className="mt-2"
      >
        <thead style={{position: 'sticky', top: 0,}}>
        <tr>
          <th
            className={'text-nowrap ps-4'}
            onClick={() => onSortBy('RecordingTitle')}
            role={'button'}
          >
            Description
            {sortKey === 'RecordingTitle' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
          </th>
          <th
            className={'text-nowrap'}
            onClick={() => onSortBy('RecordedAt')}
            role={'button'}
          >
            Streamed
            {sortKey === 'RecordedAt' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
          </th>
          <th
            className={'text-nowrap'}
            onClick={() => onSortBy('DurationMS')}
            role={'button'}
          >
            Duration
            {sortKey === 'DurationMS' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
          </th>
        </tr>
        </thead>
        <tbody>
        {listItems?.map((item) => (
          <tr
            role={"button"}
            key={item.LivestreamRecordingID}
            onClick={() => handleView(item)}
            className={`EditableRow position-relative${item.LivestreamRecordingID === view?.LivestreamRecordingID ? ' table-primary' : ''}`}
          >
            <td className="ps-4 position-relative">
              {item.LivestreamRecordingID === view?.LivestreamRecordingID ?
                <BsPause
                  size={24}
                  className={'position-absolute top-50 start-0'}
                  style={{translate: '0 -50%'}}
                />
                :
                <OverlayTrigger
                  delay={{show: 1000, hide: 500}}
                  overlay={<Tooltip>Replay livestream</Tooltip>}
                >
                  <BsPlay
                    size={24}
                    className={'EditPencil position-absolute top-50 start-0'}
                    style={{translate: '0 -50%'}}
                  />
                </OverlayTrigger>
              }
              {item.RecordingTitle}
            </td>
            <td>
              {dateTimeFormatter.format(new Date(item.RecordedAt))}
            </td>
            <td>
              {new Date(item.DurationMS).toISOString().slice(11, 19)}
            </td>
          </tr>
        ))}
        </tbody>
      </Table>
    </div>
    }
  </>;
}