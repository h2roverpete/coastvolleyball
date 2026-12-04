import {Modal, ModalBody} from "react-bootstrap";
import FormEditor from "../editor/FormEditor";
import SectionImageGalleryFields from "./SectionImageGalleryFields";

export default function SectionImageGalleryModal({show, onHide, sectionData, onUpdate}) {
  return <Modal show={show} onHide={onHide} className={'Editor'}>
    <ModalBody>
      <h5>Link Gallery to Image</h5>
      <FormEditor>
        <SectionImageGalleryFields
          sectionData={sectionData}
          onCancel={onHide}
          onUpdate={onUpdate}
        />
      </FormEditor>
    </ModalBody>
  </Modal>
}