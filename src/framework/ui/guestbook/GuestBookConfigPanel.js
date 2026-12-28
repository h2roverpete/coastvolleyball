import EditorPanel from "../editor/EditorPanel";
import GuestBookFields from "./GuestBookFields";

export default function GuestBookConfigPanel(props) {

  function handleUpdate(data) {
    props?.buttonRef?.current?.click();
    props.onUpdate?.(data);
  }

  return (<>
    <EditorPanel menuItems={props.menuItems} buttonRef={props.buttonRef}>
      <h5>Guest Book Properties</h5>
      <GuestBookFields {...props} onUpdate={handleUpdate} />
    </EditorPanel>
  </>);
}