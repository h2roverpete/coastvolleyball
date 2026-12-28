import {CloseButton} from "react-bootstrap";

export default function DetailsPanel({onHide, children}) {
  return <div className={"DetailsPanel"}>
    {onHide && <CloseButton onClick={onHide} />}
    {children}
  </div>
}