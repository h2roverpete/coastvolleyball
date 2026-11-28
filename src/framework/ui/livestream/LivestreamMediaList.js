import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useRestApi} from "framework/api/RestApi";
import {BsBoxArrowUp, BsSortDown, BsSortUp, BsTrash3, BsXLg} from "react-icons/bs";
import {
  Button,
  Modal,
  ModalBody,
  OverlayTrigger,
  Spinner,
  Table,
  Tooltip
} from "react-bootstrap";
import FormEditor from "framework/ui/editor/FormEditor";
import {useAuth} from "framework/auth/AuthProvider";
import {Permission, Resource} from "framework/auth/Permissions";
import '../css/EditableRow.css';
import './LivestreamList.css';
import {useSiteContext} from "../content/Site";
import {usePageContext} from "../content/Page";
import IVSPlayer from "./IVSPlayer";
import LivestreamRecordingFields from "./LivestreamRecordingFields";

export default function LivestreamMediaList({livestreamId, livestreamData, pageId}) {

  // imports
  const {Livestreams, Sites} = useRestApi();
  const {hasPermission} = useAuth();
  const {showErrorAlert} = useSiteContext();
  const {pageData} = usePageContext();

  /**
   * @typedef {LivestreamMediaData | LivestreamRecordingData} ListItemData
   */
    // states
  const [listItems, setListItems] = useState(/** @type {[ListItemData]} */ null);
  const [sortKey, setSortKey] = useState('recordedAt');
  const [sortAscending, setSortAscending] = useState(false);
  const [edit, setEdit] = useState(/** @type {L} */null);
  const [view, setView] = useState(/** @type {ListItemData} */null);

  const [deleteMedia, setDeleteMedia] = useState(/** @type {ListItemData} */null);
  const [deleting, setDeleting] = useState(false);
  const [livestream, setLivestream] = useState(/** @type LivestreamData */ null);
  const [livestreamSite, setLivestreamSite] = useState(/** @type SiteData */ null);
  const [loading, setLoading] = useState(false);
  const recordingsRef = useRef(null);

  const canEdit = hasPermission(Resource.LIVESTREAM, Permission.ADMIN);
  const canView = hasPermission(Resource.LIVESTREAM, Permission.BROADCAST);

  const show = useMemo(() => {
    // restrict display to a specific page ID
    if (pageId) {
      return pageData?.PageID === pageId;
    } else {
      return true;
    }
  }, [pageId, pageData])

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
    if (livestream && !livestreamSite) {
      Sites.getSite(livestream.SiteID).then((site) => {
        setLivestreamSite(site);
      }).catch((err) => showErrorAlert(`Error retrieving site data.`, err));
    }
  }, [livestream, livestreamSite, setLivestreamSite, Sites, showErrorAlert]);

  useEffect(() => {
    if (!livestream) {
      if (livestreamId) {
        Livestreams.getLivestream(livestreamId).then((livestream) => {
          setLivestream(livestream);
        }).catch((err) => showErrorAlert(`Error retrieving livestream data.`, err));
      } else if (livestreamData) {
        setLivestream(livestreamData);
      }
    }
  }, [livestream, setLivestream, livestreamId, livestreamData, Livestreams, showErrorAlert]);

  useEffect(() => {
    if (!listItems && canView && livestream && !loading) {
      setLoading(true);
      Livestreams.listLivestreamMedia(livestream.LivestreamID).then(result => {
        result = result.map(media => {
          // merge media and recording data
          return {...media, ...matchRecording(media)};
        });
        result = result.sort(sortFunction);
        setListItems(result);
        setLoading(false);
      }).catch(err => {
          showErrorAlert(`Error retrieving livestream media.`, err)
          setLoading(false);
        }
      );
    }
  }, [Livestreams, livestream, loading, sortFunction, listItems, setListItems, canView, showErrorAlert]);

  useEffect(() => {
    if (!recordingsRef.current && livestream) {
      Livestreams.getLivestreamRecordings(livestream.LivestreamID).then((result) => {
        recordingsRef.current = result;
        if (listItems) {
          /** @type {[ListItemData]} */
          const items = listItems.map((listItem) => {
            return {...listItem, ...matchRecording(listItem)}
          })
          setListItems(items);
        }
      }).catch(err => showErrorAlert(`Error retrieving livestream recordings.`, err));
    }
  }, [recordingsRef, listItems, livestream, Livestreams, showErrorAlert, setListItems]);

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

  function handleUpdate(newData) {
    // update list
    setEdit(null);
    listItems.forEach((item, index) => {
      if (item.recordingId === newData.MediaRecordingID) {
        // update data
        listItems[index] = {...item, ...newData};
      }
    });
    recordingsRef.current.forEach((recording, index) => {
      if (recording.LivestreamRecordingID === newData.LivestreamRecordingID) {
        // update data
        recordingsRef.current[index] = newData;
      }
    })
    listItems.sort(sortFunction);
    setListItems([...listItems]);
  }

  function handleDelete(data) {
    setEdit(null);
    setListItems(listItems.map(item => {
      if (item.recordingId !== data.recordingId) {
        delete item.LivestreamRecordingID;
        delete item.RecordingTitle;
      }
      return item;
    }));
  }

  const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium", // e.g., "Nov 25, 2026"
    timeStyle: "short",  // e.g., "7:30 AM"
  });

  function handleDeleteMedia(data) {
    setDeleting(true);
    // delete s3 files for livestream
    Livestreams.deleteLivestreamMedia(livestreamData.LivestreamID, livestreamSite.SiteBucketName, data.basePrefix).then(result => {
      setListItems(listItems.filter(item => item.recordingId !== data.recordingId));
      if (data.LivestreamRecordingID) {
        // also delete published recording
        Livestreams.deleteLivestreamRecording(data.LivestreamID, data.LivestreamRecordingID).then(() => {
          setDeleteMedia(null)
          setDeleting(false);
        }).catch(err => {
          showErrorAlert(`Error deleting recording.`, err);
          setDeleting(false);
        })
      } else {
        setDeleteMedia(null)
        setDeleting(false);
      }
    }).catch((err) => {
      showErrorAlert(`Error deleting livestream media.`, err);
      setDeleting(false);
    })
  }

  /**
   *
   * @param {ListItemData|LivestreamMediaData} mediaData
   * @param {[LivestreamRecordingData]} [recordingList]
   * @returns {LivestreamRecordingData}
   */
  function matchRecording(mediaData, recordingList) {
    if (!recordingList) {
      recordingList = recordingsRef.current;
    }
    if (recordingList) {
      return recordingList.find(recording => recording.MediaRecordingID === mediaData.recordingId);
    }
  }

  return <>
    {show && canView && <div className={'d-flex flex-column w-100'} style={{aspectRatio: '16/9'}}>
      {loading ?
        <div className="PageLoading">
          <Spinner/>
        </div>
        :
        <>
          <Table
            hover
            responsive
            style={{
              height: 'auto',
              flexGrow: 1,
              overflowY: 'auto'
            }}
          >
            <thead style={{position: 'sticky', top: 0,}}>
            <tr>
              <th
                className={'text-nowrap ps-4'}
                onClick={() => onSortBy('recordedAt')}
                role={'button'}
              >
                Streamed
                {sortKey === 'recordedAt' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
              </th>
              <th
                className={'text-nowrap'}
                onClick={() => onSortBy('durationMs')}
                role={'button'}
              >
                Duration
                {sortKey === 'durationMs' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
              </th>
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
            </tr>
            </thead>
            <tbody>
            {listItems?.map((item) => (
              <tr
                role={"button"}
                key={item.recordingId}
                onClick={() => setView(item)}
                className={'EditableRow'}
              >
                <td
                  className={'d-flex align-items-center position-relative'}
                  style={{paddingLeft:'30px'}}
                >
                  {canEdit &&
                    <OverlayTrigger
                      delay={{show: 1000, hide: 500}}
                      overlay={<Tooltip>Edit Recording</Tooltip>}
                    >
                      <BsBoxArrowUp
                        size={16}
                        className={'EditPencil position-absolute'}
                        style={{top: '50%', left: '5px', translate: '0 -50%'}}
                        onClick={(e) => {
                          setEdit(item);
                          e.stopPropagation();
                        }}
                      />
                    </OverlayTrigger>
                  }
                  {dateTimeFormatter.format(new Date(item.recordedAt))}
                </td>
                <td>
                  {new Date(item.durationMs).toISOString().slice(11, 19)}
                </td>
                <td className={'d-flex align-items-center position-relative'}>
                  {canEdit &&
                    <OverlayTrigger
                      delay={{show: 1000, hide: 500}}
                      overlay={<Tooltip>Delete Media</Tooltip>}
                    >
                      <BsTrash3
                        size={16}
                        className={'EditPencil me-2 position-absolute'}
                        style={{top: '50%', right: '5px', translate: '0 -50%'}}
                        onClick={(e) => {
                          setDeleteMedia(item);
                          e.stopPropagation();
                        }}
                      />
                    </OverlayTrigger>
                  }
                  {item.RecordingTitle ? item.RecordingTitle : <>&nbsp;</>}
                </td>
              </tr>
            ))}
            </tbody>
          </Table>
          {view &&
            <Modal show={true} onHide={() => setView(null)}>
              {view && livestream &&
                <ModalBody className="position-relative">
                  <BsXLg
                    role={'button'}
                    className={'position-absolute m-3 top-0 end-0'}
                    onClick={() => setView(null)}
                  />
                  <h5>{view.RecordingTitle ? view.RecordingTitle : `${livestream.LivestreamName} Livestream`}</h5>
                  <div className={'mb-3'}>{dateTimeFormatter.format(new Date(view.recordedAt))}</div>
                  <IVSPlayer
                    url={livestreamSite && view ? `${livestreamSite?.SiteRootUrl}/${view?.masterPlaylistKey}` : null}
                  />
                </ModalBody>
              }
            </Modal>
          }
        </>}
      <Modal show={edit !== null} onHide={() => setEdit(null)}>
        <ModalBody>
          <FormEditor>
            <h5 className={'mb-3'}>Publish Settings</h5>
            <LivestreamRecordingFields
              livestreamId={livestream?.LivestreamID}
              siteData={livestreamSite}
              mediaData={edit?.LivestreamRecordingID > 0 ? undefined : edit}
              recordingData={edit?.LivestreamRecordingID > 0 ? matchRecording(edit) : null}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              onCancel={() => setEdit(null)}
            />
          </FormEditor>
        </ModalBody>
      </Modal>
      <Modal show={deleteMedia !== null} onHide={() => setDeleteMedia(null)}>
        <ModalBody className="Editor">
          <h5>Delete Recording</h5>
          <div>Are you sure you want to delete this recording and all related files? This action cannot be undone.</div>
          <div className={'mt-3 d-flex align-items-center gap-3 justify-content-end'}>
            <Button
              size={'sm'}
              variant="danger"
              onClick={() => handleDeleteMedia(deleteMedia)}
              disabled={deleting}
            >
              <div style={{display: 'grid', placeItems: 'center'}}>
                <div style={{
                  gridArea: '1/1',
                  visibility: !deleting ? 'visible' : 'hidden'
                }}> Delete Recording
                </div>
                <Spinner size="sm" style={{gridArea: '1/1', visibility: deleting ? 'visible' : 'hidden'}}/>
              </div>
            </Button>
            <Button variant={'secondary'} size={'sm'} onClick={() => setDeleteMedia(null)}>Cancel</Button>
          </div>
        </ModalBody>
      </Modal>
    </div>}
  </>;
}