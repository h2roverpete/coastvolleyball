import {Button, Spinner} from "react-bootstrap";

/**
 * Button that shows a spinner when busy and sizes correctly to maintain a fit for the provided contents.
 *
 * @param {boolean} props.showSpinner         Show the spinner?
 * @param {React.ReactNode} props.children    Button contents (instead of text string)
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function SpinnerButton(props) {

  // destructure to remove showSpinner property
  const {showSpinner, ...buttonProps} = props;

  return <Button {...buttonProps} disabled={props.showSpinner || props.disabled}>
    <div style={{display: 'grid', placeItems: 'center'}}>
      <div style={{
        gridArea: '1/1',
        visibility: !props.showSpinner ? 'visible' : 'hidden'
      }}
      >{props.children}</div>
      <Spinner size="sm" style={{gridArea: '1/1', visibility: props.showSpinner ? 'visible' : 'hidden'}}/>
    </div>
  </Button>
}