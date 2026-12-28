import {useEffect, useState} from "react";
import {useRestApi} from "../../api/RestApi";
import {useAuth} from "../../auth/AuthProvider";
import {Permission, Resource} from "../../auth/Permissions";
import {Button, Col, Row, Table, OverlayTrigger, Tooltip} from "react-bootstrap";
import {useSiteContext} from "../content/Site";
import FormEditor from "../editor/FormEditor";
import {BsLock, BsPencil, BsExclamationTriangle} from "react-icons/bs";
import {
  getCursorPercent,
  onDragLeave,
  onDragOver,
  onDragStart,
  onMouseMove,
  onDragEnd
} from "./DragUtils";
import {Outline} from "../../util/OutlineUtil";
import NewPageModal from "./NewPageModal";
import PageConfigModal from "./PageConfigModal";
import ListLoading from "./ListLoading";

export default function PageList({siteData}) {

  // imports
  const {showErrorAlert} = useSiteContext();
  const {Sites, Pages} = useRestApi();
  const {hasPermission} = useAuth();

  // states
  const [outlineData, setOutlineData] = useState(/** @type {[OutlineData]} */ null);
  const [edit, setEdit] = useState(/** @type {PageData} */null);
  const [add, setAdd] = useState(/** @type {PageData} */null);

  const canEdit = hasPermission(Resource.SITE, Permission.ADMIN);

  function handleDelete(pageData) {
    setEdit(null);
    const outline = Outline.deletePage(pageData, outlineData);
    setOutlineData(outline);
  }

  function handleUpdate(pageData) {
    setEdit(null);
    setAdd(null);
    const outline = Outline.updatePage(pageData, outlineData);
    setOutlineData(outline);
  }

  useEffect(() => {
    if (siteData && !outlineData) {
      Sites.getSiteOutline(siteData.SiteID).then(result => {
        setOutlineData(result);
      }).catch(error => showErrorAlert(error));
    } else {
      setOutlineData([]);
    }
  }, [siteData, Sites, setOutlineData]);


  /**
   * Show an alert icon for page content with a popup showing page issues.
   *
   * @param {PageData} pageData
   * @returns {JSX.Element}
   * @constructor
   */
  function PageContentAlert({pageData}) {
    let issues = '';
    if (!pageData.HasChildren) {
      // content page, not a menu item
      if (!pageData.PageMetaTitle) {
        issues += `<li>Missing meta title</li> `;
      }
      if (!pageData.PageMetaDescription) {
        issues += `<li>Missing meta description</li> `;
      }
      if (!pageData.PageMetaKeywords) {
        issues += `<li>Missing meta keywords</li> `;
      }
    }
    const text = issues ? `Page Issues:<ul>${issues}</ul>` : '';
    const tooltip = <Tooltip className={'Tooltip'}>
      <div
        className={'TooltipContent text-start'}
        dangerouslySetInnerHTML={{__html: text}}
      />
    </Tooltip>
    return <>
      {text && (
        <OverlayTrigger
          placement="top"
          overlay={tooltip}
          delay={{show: 1000, hide: 0}}
        >
          <BsExclamationTriangle
            data-bs-toggle="tooltip"
            data-bs-placement="top"
            data-bs-title={text.trim()}
            className={'ms-2'}
            style={{transform: 'translateY(-10%)'}}
          />
        </OverlayTrigger>
      )}
    </>;
  }

  function onDrop(e, dropData) {
    e.target.style.borderWidth = 0;
    const percent = getCursorPercent(e, "vertical");
    const dragData = JSON.parse(e.dataTransfer.getData('application/json'));
    if (dragData.PageID === dropData.PageID) {
      // dropped on same item
      return;
    }
    if (percent < 0.40) {
      // move outline first for UI responsiveness
      setOutlineData(Outline.movePageBefore(dragData, dropData, outlineData));
      Pages.movePageBefore(dragData.PageID, dropData.PageID)
        .catch(error => showErrorAlert(error));
    } else if (percent < 0.60) {
      // move outline first for UI responsiveness
      setOutlineData(Outline.makeChildOf(dragData, dropData, outlineData));
      Pages.makePageChildOf(dragData.PageID, dropData.PageID)
        .catch(error => showErrorAlert(error));
    } else {
      // move outline first for UI responsiveness
      setOutlineData(Outline.movePageAfter(dragData, dropData, outlineData));
      Pages.movePageAfter(dragData.PageID, dropData.PageID)
        .catch(error => showErrorAlert(error));
    }
    e.stopPropagation();
    e.preventDefault();
  }


  return <>{canEdit && <div className={'PageList H100'}>
    {outlineData ? <Table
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
          <th className={'text-nowrap'}>
            ID
          </th>
          <th className={'text-nowrap'}>
            Title
          </th>
          <th className={'text-nowrap'}>
            Route
          </th>
        </tr>
        </thead>
        <tbody>
        {outlineData?.map((page) => (
          <tr
            key={page.PageID}
            className={'EditableRow'}
          >
            <td
              style={{
                width: '80px'
              }}
            >
              {page.PageID}
            </td>
            <td
              style={{
                paddingLeft: `${10 + page.OutlineLevel * 20}px`
              }}
              className={'d-flex flex-row align-items-center'}
            >
              <div
                className="flex-grow-1"
                style={{
                  opacity: page.PageHidden ? 0.5 : 1.0,
                  position: 'relative',
                  cursor: 'move',
                }}
              >
                <OverlayTrigger delay={{show: 500, hide: 0}} overlay={<Tooltip>Edit page properties.</Tooltip>}>
                  <BsPencil
                    className={'EditPencil me-2 position-absolute'}
                    style={{
                      left: '-25px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      cursor: 'pointer',
                    }}
                    onClick={(e) => {
                      setEdit(page);
                      e.stopPropagation();
                    }}
                  />
                </OverlayTrigger>
                <div
                  className="swiper-no-swiping d-flex align-items-center flex-row"
                  onMouseMove={(e) => onMouseMove(e)}
                  onDragOver={(e) => onDragOver(e, page, 'vertical')}
                  onDragStart={(e) => onDragStart(e, page)}
                  onDragLeave={(e) => onDragLeave(e)}
                  onDragEnd={(e) => onDragEnd(e)}
                  onDrop={(e) => onDrop(e, page)}
                  draggable
                >
                  {page.NavTitle ? page.NavTitle : page.PageTitle ? page.PageTitle : '(no title)'}
                  {(page.RequiresLogin || page.RequiresPassword) &&
                    <BsLock size={12} className="ms-1"/>
                  }
                  <PageContentAlert pageData={page}/>
                </div>
              </div>
            </td>
            <td>
              {siteData?.SiteRootUrl ?
                <OverlayTrigger
                  delay={{show: 1000, hide: 0}}
                  overlay={<Tooltip>View page in website.</Tooltip>}
                >
                  <a href={siteData.SiteRootUrl + page.PageRoute} rel="noreferrer"
                     target={"_blank"}>{page.PageRoute}</a>
                </OverlayTrigger>
                :
                <>{page.PageRoute}</>
              }
            </td>
          </tr>
        ))}
        </tbody>
      </Table>
      :
      <ListLoading/>
    }
    {siteData?.SiteID > 0 &&
      <Row className="mt-2">
        <Col>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setAdd({SiteID: siteData.SiteID, ParentID: 0})}
          >
            Add Page
          </Button>
        </Col>
      </Row>
    }
    <FormEditor>
      <NewPageModal
        show={add !== null}
        onHide={() => setAdd(null)}
        data={add}
        outlineData={outlineData}
        onUpdate={handleUpdate}
        siteId={siteData.SiteID}
      />
      <PageConfigModal
        show={edit !== null}
        onHide={() => setEdit(null)}
        data={edit}
        outlineData={outlineData}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </FormEditor>
  </div>}</>;
}