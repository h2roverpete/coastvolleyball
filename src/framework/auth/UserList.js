import {Fragment, useCallback, useEffect, useMemo, useState} from "react";
import {useRestApi} from "framework/api/RestApi";
import {BsSortDown, BsSortUp} from "react-icons/bs";
import {Button, Col, Row, Table} from "react-bootstrap";
import FormEditor from "framework/ui/editor/FormEditor";
import {useAuth} from "framework/auth/AuthProvider";
import {Permission, Resource} from "framework/auth/Permissions";
import {useSiteContext} from "../ui/content/Site";
import UserModal from "./UserModal";
import {usePageContext} from "../ui/content/Page";
import '../ui/editor/Editor.css';
import ListLoading from "../ui/editor/ListLoading";
import DetailsPanel from "../ui/editor/DetailsPanel";
import UserFields from "./UserFields";

export default function UserList({siteId, pageId}) {

  // imports
  const {Users} = useRestApi();
  const {hasPermission} = useAuth();
  const {showErrorAlert} = useSiteContext();
  const {pageData} = usePageContext();

  // states
  const [listItems, setListItems] = useState(/** @type {[NewUserData]} */ null);
  const [sortKey, setSortKey] = useState('UserName');
  const [sortAscending, setSortAscending] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [edit, setEdit] = useState(/** @type {NewUserData} */null);

  const show = useMemo(() => {
    // restrict display to a specific page ID
    if (pageId) {
      return pageData?.PageID === pageId;
    } else {
      return true;
    }
  }, [pageId, pageData])

  useEffect(() => {
    setCanEdit(hasPermission?.(Resource.SITE, Permission.ADMIN));
  }, [setCanEdit, hasPermission]);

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
    if (!listItems && canEdit) {
      if (siteId) {
        Users.getSiteUsers(siteId).then(result => {
          result.sort(sortFunction);
          setListItems(result);
        }).catch(e => {
          showErrorAlert(`Error getting users.`, e);
        })
      } else {
        Users.getUsers().then(result => {
          result.sort(sortFunction);
          setListItems(result);
        }).catch(e => {
          showErrorAlert(`Error getting users.`, e);
        })
      }
    }
  }, [Users, listItems, setListItems, sortFunction, canEdit, showErrorAlert, siteId]);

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

  function handleAdd(campaign) {
    setEdit(null);
    setListItems([...listItems, campaign]);
  }

  function handleUpdate(newData) {
    // update campaign list
    setEdit(null);
    let updated = false;
    listItems.forEach((item, index) => {
      if (item.UserID === newData.UserID) {
        // update data
        listItems[index] = {...newData};
        updated = true;
      }
    });
    if (!updated) {
      // campaign added, not updated
      listItems.push(newData);
    }
    listItems.sort(sortFunction);
    setListItems([...listItems]);
  }

  function handleDelete(data) {
    setEdit(null);
    setListItems(listItems.filter(item => item.UserID !== data.UserID));
  }

  return <>
  {show && canEdit && <div className={'EditorPane Editor'}>
    {listItems ?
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
            className={'text-nowrap'}
            onClick={() => onSortBy('UserID')}
            role={'button'}
          >
            User ID
            {sortKey === 'UserID' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
          </th>
          {!siteId &&
            <th
              className={'text-nowrap'}
              onClick={() => onSortBy('SiteID')}
              role={'button'}
            >
              Site ID
              {sortKey === 'SiteID' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
            </th>
          }
          <th
            className={'text-nowrap'}
            onClick={() => onSortBy('UserName')}
            role={'button'}
          >
            User Name
            {sortKey === 'UserName' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
          </th>
          <th
            className={'text-nowrap'}
            onClick={() => onSortBy('UserEmail')}
            role={'button'}
          >
            Email
            {sortKey === 'UserEmail' && (<span className={'ms-2'}>
            {sortAscending ? <BsSortDown/> : <BsSortUp/>}
          </span>)}
          </th>
        </tr>
        </thead>
        <tbody>
        {listItems?.map((item) =>
          <Fragment key={item.UserID}>{item.UserID > 0 &&
            <tr
              role={"button"}
              key={item.UserID}
              onClick={() => setEdit(item)}
              className={'EditableRow'}>
              <td>
                {item.UserID}
              </td>
              {!siteId &&
                <td>
                  {item.SiteID}
                </td>
              }
              <td>
                {item.UserName}
              </td>
              <td>
                {item.UserEmail}
              </td>
            </tr>
          }</Fragment>
        )}
        </tbody>
      </Table>
      :
      <ListLoading/>
    }
    <Row className="mt-2">
      <Col>
        <Button
          size="sm"
          variant="primary"
          onClick={() => setEdit({})}
        >
          Add User
        </Button>
      </Col>
    </Row>
    {edit !== null &&
      <DetailsPanel onHide={() => setEdit(null)}>
        <h5>{edit.UserName}</h5>
        <FormEditor>
          <UserFields
            siteId={siteId}
            data={edit}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            onCancel={()=>setEdit(null)}
          />
        </FormEditor>
      </DetailsPanel>
    }
  </div>}
  </>;
}