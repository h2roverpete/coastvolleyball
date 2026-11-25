import {useCallback, useEffect, useMemo, useState} from "react";
import {useRestApi} from "framework/api/RestApi";
import {BsPencil, BsSortDown, BsSortUp} from "react-icons/bs";
import {Button, CloseButton, Col, OverlayTrigger, Row, Table, Tooltip} from "react-bootstrap";
import FormEditor from "framework/ui/editor/FormEditor";
import {useAuth} from "framework/auth/AuthProvider";
import {Permission, Resource} from "framework/auth/Permissions";
import '../css/EditableRow.css';
import './LivestreamList.css';
import {useSiteContext} from "../content/Site";
import LivestreamPanel from "./LivestreamPanel";
import LivestreamModal from "./LivestreamModal";
import {usePageContext} from "../content/Page";

export default function LivestreamRecordingList({livestreamId, onView}) {

  // imports
  const {Livestreams} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  // states
  const [listItems, setListItems] = useState(/** @type {[LivestreamRecordingData]} */ null);
  const [sortKey, setSortKey] = useState('RecordedAt');
  const [sortAscending, setSortAscending] = useState(false);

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
      }).catch(e => {
        showErrorAlert(`Error getting recordings.`, e);
      })
    }
  }, [Livestreams, livestreamId, listItems, setListItems, sortFunction, showErrorAlert]);

  useEffect(() => {
    if (listItems) {
      setListItems(prevValue => [...prevValue.sort(sortFunction)]);
    }
  }, [setListItems, sortKey, sortAscending, sortFunction]);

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

  const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });

  return <div className="mt-3 d-flex h-100 flex-column w-100">
    {listItems?.length > 0 && <>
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
          className={'text-nowrap'}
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
          onClick={() => onView?.(item)}
          className={'EditableRow'}
        >
          <td>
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
    </Table></>
    }
  </div>;
}