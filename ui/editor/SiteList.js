import {useCallback, useEffect, useMemo, useState} from "react";
import {useRestApi} from "framework/api/RestApi";
import {BsPencil, BsSortDown, BsSortUp} from "react-icons/bs";
import {Button, CloseButton, Col, Modal, OverlayTrigger, Row, Table, Tooltip} from "react-bootstrap";
import SiteFields from "framework/ui/editor/SiteFields";
import FormEditor from "framework/ui/editor/FormEditor";
import {useAuth} from "framework/auth/AuthProvider";
import {Permission, Resource} from "framework/auth/Permissions";
import {Link} from "react-router";
import {usePageContext} from "framework/ui/content/Page";
import PageList from "./PageList";
import './Editor.css'

export default function SiteList({pageId}) {

  // imports
  const {Sites} = useRestApi();
  const {pageData} = usePageContext();
  const {hasPermission} = useAuth();

  // states
  const [sites, setSites] = useState([]);
  const [sortKey, setSortKey] = useState('SiteID');
  const [sortAscending, setSortAscending] = useState(true);
  const [editSite, setEditSite] = useState(/** @type {SiteData} */null);
  const [viewSite, setViewSite] = useState(/** @type {SiteData} */null);

  const canEdit = hasPermission(Resource.SITE, Permission.ADMIN);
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
    Sites.getSites().then(result => {
      result.sort(sortFunction);
      setSites(result);
    }).catch(e => {
      console.error(`Error getting sites.`, e);
    })
  }, [Sites, setSites, sortFunction]);

  useEffect(() => {
    setSites(prevValue => [...prevValue.sort(sortFunction)]);
  }, [sortKey, sortAscending, sortFunction]);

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

  function onEditSite(site) {
    setEditSite(site);
  }

  function onAddSite() {
    setEditSite({});
  }

  function onUpdateSite(updatedSite) {
    // update site list
    let updated = false;
    sites.forEach((site, index) => {
      if (site.SiteID === updatedSite.SiteID) {
        // update data
        sites[index] = {...updatedSite};
        updated = true;
      }
    });
    if (!updated) {
      // site added, not updated
      sites.push(updatedSite);
    }
    sites.sort(sortFunction);
    setSites([...sites]);
    setEditSite(null);
  }

  function onDeleteSite(deleteSite) {
    // update site list
    const filteredSites = sites.filter(site => site.SiteID !== deleteSite.SiteID);
    setSites(filteredSites);
    setEditSite(null);
  }

  function onCancelEdit() {
    setEditSite(null);
  }

  return (<>
    {show && canEdit && <div className="Editor EditorPane H100">
      {viewSite ? <div className="SitePages H100 position-relative mt-2">
          <CloseButton
            className={'position-absolute'}
            style={{top: '0px', right: '0px'}}
            onClick={() => setViewSite(null)}
          />
          <h5>{viewSite.SiteName}</h5>
          <PageList siteData={viewSite}/>
        </div> :
        <>
          <Table
            hover
            responsive
            style={{
              height: 'auto',
              flexGrow: 1,
              overflowY: 'scroll'
            }}
          >
            <thead style={{position: 'sticky', top: 0,}}>
            <tr>
              <th
                className={'text-nowrap'}
                onClick={() => onSortBy('SiteID')}
                style={{cursor: 'pointer'}}
              >
                ID
                {sortKey === 'SiteID' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
              </th>
              <th
                className={'text-nowrap'}
                onClick={() => onSortBy('SiteName')}
                style={{cursor: 'pointer'}}
              >
                Site Name
                {sortKey === 'SiteName' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
              </th>
              <th
                className={'text-nowrap'}
                onClick={() => onSortBy('SiteRootUrl')}
                style={{cursor: 'pointer'}}
              >
                Root URL
                {sortKey === 'SiteRootUrl' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
              </th>
            </tr>
            </thead>
            <tbody>
            {sites?.map((site) => (
              <tr
                key={site.SiteID}
                className={'EditableRow'}
                onClick={() => setViewSite(site)}
              >
                <td
                  style={{cursor: "pointer"}}
                >
                  {site.SiteID}
                </td>
                <td
                  style={{cursor: "pointer"}}
                  className={'d-flex flex-row align-items-center position-relative'}
                >
                  <OverlayTrigger
                    delay={{show: 1000}}
                    overlay={<Tooltip>Edit site properties.</Tooltip>}
                  >
                    <BsPencil
                      className={'EditPencil me-2 position-absolute'}
                      style={{left: '-20px'}}
                      onClick={(e) => {
                        onEditSite(site);
                        e.stopPropagation();
                      }}
                    />
                  </OverlayTrigger>
                  <OverlayTrigger
                    delay={{show: 1000}}
                    overlay={<Tooltip>View site pages.</Tooltip>}
                  >
                    <div>{site.SiteName ? site.SiteName : '(No name)'}</div>
                  </OverlayTrigger>
                </td>
                <td>
                  {site.SiteRootUrl ?
                    <OverlayTrigger
                      delay={{show: 1000}}
                      overlay={<Tooltip>Browse in a new window.</Tooltip>}
                    >
                      <Link to={site.SiteRootUrl} target={'blank'}>{site.SiteRootUrl}</Link>
                    </OverlayTrigger>
                    :
                    <>(No URL)</>
                  }
                </td>
              </tr>
            ))}
            </tbody>
          </Table>
          <Row className="mt-2">
            <Col>
              <Button
                size="sm"
                variant="primary"
                onClick={() => onAddSite()}
              >
                Add Site
              </Button>
            </Col>
          </Row>
        </>}
      <Modal show={editSite !== null}>
        <Modal.Body className={'Editor'}>
          <FormEditor>
            <SiteFields
              siteData={editSite}
              onDelete={onDeleteSite}
              onUpdate={onUpdateSite}
              onCancel={onCancelEdit}
              className={'p-3'}
            />
          </FormEditor>
        </Modal.Body>
      </Modal>
    </div>}
  </>);
}