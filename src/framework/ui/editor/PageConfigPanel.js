import {useEffect, useRef} from "react";
import {useNavigate} from "react-router";
import PageFields from "./PageFields";
import FormEditor from "./FormEditor";
import {useTouchContext} from "../../util/TouchProvider";
import EditorPanel from "./EditorPanel";
import {useSiteContext} from "../content/Site";
import {usePageContext} from "../content/Page";

/**
 * Edit page metadata fields.
 * @returns {JSX.Element}
 * @constructor
 */
export default function PageConfigPanel() {

  // imports
  const {currentPage, Outline} = useSiteContext();
  const {setPageData} = usePageContext();
  const navigate = useNavigate();
  const buttonRef = useRef(null);
  const {supportsHover} = useTouchContext();

  // refs
  const panelRef = useRef(null);

  function collapsePanel() {
    buttonRef.current?.click();
  }

  function handleUpdate(data) {
    collapsePanel();
    setPageData({...data});
    Outline.updatePage({...data});
  }

  function handleDelete() {
    collapsePanel();
    navigate('/');
  }

  useEffect(() => {
    if (buttonRef.current) {
      buttonRef.current.hidden = supportsHover;
    }
  }, [supportsHover, buttonRef]);

  return <>
    {currentPage?.PageID > 0 &&
      <div
        className="Editor PageConfigPanel"
        style={{
          position: 'fixed',
          top: -5,
          width: '100vw',
          zIndex: '1198',
        }}
        onMouseOver={() => {
          if (supportsHover) buttonRef.current.hidden = false;
        }}
        onMouseLeave={() => {
          if (supportsHover) buttonRef.current.hidden = true;
        }}
        ref={panelRef}
      >
        <FormEditor>
          <EditorPanel buttonRef={buttonRef}>
            <PageFields
              data={currentPage}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          </EditorPanel>
        </FormEditor>
      </div>
    }
  </>;
}