import {useEffect, useState, memo, Suspense, lazy, useRef} from "react";
import '../forms/Forms.css'
import {useRestApi} from "../../api/RestApi";
import {Button} from "react-bootstrap";
import {isValidEmail} from "../../util/Validators";
import {useAuth} from "../../auth/AuthProvider";
import {Permission, Resource} from "../../auth/Permissions";
import {useSiteContext} from "../content/Site";
import {useTouchContext} from "../../util/TouchProvider";
import SpinnerButton from "../editor/SpinnerButton";

const GuestFields = lazy(() => import("./GuestFields"));
const GuestFeedbackFields = lazy(() => import("./GuestFeedbackFields"));
const GuestBookConfigPanel = lazy(() => import("./GuestBookConfigPanel"));
const FormEditor = lazy(() => import("../editor/FormEditor"));

/**
 * @callback DataChange
 * @param {String} name
 * @param {any} value
 */


/**
 * @callback DataChangedCallback
 * @param {DataChange} changeInfo
 */

/**
 * Guest Book component
 * @returns {JSX.Element}
 * @constructor
 */
function GuestBook({guestBookId, menuItems}) {

  // imports
  const {GuestBooks} = useRestApi();
  const {hasPermission} = useAuth();
  const {showErrorAlert} = useSiteContext();
  const [guestData, setGuestData] = useState(/** @type FormDataAPI<GuestData> */null)
  const [feedbackData, setFeedbackData] = useState(/** @type FormDataAPI<GuestFeedbackData> */null)
  const {supportsHover} = useTouchContext();

  // states
  const [guestBookConfig, setGuestBookConfig] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // refs
  const buttonRef = useRef(null);

  useEffect(() => {
    setCanEdit(hasPermission?.(Resource.GUESTBOOK, Permission.ADMIN));
  }, [setCanEdit, hasPermission]);

  // load guest book configuration when initialized
  useEffect(() => {
    if (!guestBookConfig && guestBookId) {
      GuestBooks.getGuestBook(guestBookId).then(data => {
        if (!data.LabelCols) {
          data.LabelCols = 2;
        }
        setGuestBookConfig(data);
      }).catch(error => {
        showErrorAlert(`Error loading guest book.`, error);
      });
    }
  }, [GuestBooks, guestBookId, guestBookConfig, showErrorAlert]);

  /**
   * Handle form submit.
   * @param e
   */
  function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    GuestBooks.insertOrUpdateGuest(guestBookId, {GuestBookID: guestBookConfig.GuestBookID, ...guestData.edits}).then(data => {
      guestData.update(data);
      GuestBooks.insertOrUpdateGuestFeedback(data.GuestID, {GuestID: data.GuestID, ...feedbackData.edits}).then(data => {
        feedbackData.update(data);
        setSubmitted(true);
        setSubmitting(false);
      }).catch(error => {
        showErrorAlert(`Error updating guest feedback. `, error);
        setSubmitting(false);
      })
    }).catch(error => {
      showErrorAlert(`Error updating guest. `, error);
      setSubmitting(false);
    })
  }

  function isDataValid() {
    return (
      guestData &&
      guestData.edits?.FirstName?.length > 0 &&
      guestData.edits?.LastName?.length > 0 &&
      isValidEmail(guestData.edits?.Email) &&
      (guestBookConfig?.ShowLodgingFields ?
          guestData.edits?.ArrivalDate?.length > 0 &&
          guestData.edits?.DepartureDate?.length > 0 &&
          guestData.edits?.NumberOfGuests?.length > 0 :
          true
      ) &&
      areCustomFieldsValid()
    )
  }

  function areCustomFieldsValid() {
    for (let i = 1; i <= 8; i++) {
      if (guestBookConfig?.[`Custom${i}Type`]?.length > 0
        && guestBookConfig?.[`Custom${i}Required`] === true
        && !guestData.edits?.[`Custom${i}`]?.length
      ) {
        return false;
      }
    }
    return true;
  }

  function handleUpdate(data) {
    setGuestBookConfig(data);
  }

  return (
    <>
      {guestBookConfig && <div
        className="GuestBook"
        style={{width: '100%', position: 'relative'}}
        onMouseOver={() => {
          if (canEdit && supportsHover && buttonRef.current) {
            buttonRef.current.hidden = false;
          }
        }}
        onMouseOut={() => {
          if (canEdit && supportsHover&& buttonRef.current) {
            buttonRef.current.hidden = true;
          }
        }}
      >
        <div className="UserInput">
          {submitted ? (
            <>
              <p
                dangerouslySetInnerHTML={{__html: guestBookConfig.DoneMessage ? guestBookConfig.DoneMessage : 'Your information has been submitted.'}}/>
              <Button
                variant="primary"
                onClick={() => {
                  // clear submit flag and feedback ID to submit again
                  setSubmitted(false);
                }}>
                {guestBookConfig.AgainMessage ? guestBookConfig.AgainMessage : 'Submit Again'}
              </Button>
            </>
          ) : (
            <Suspense>
              <p
                dangerouslySetInnerHTML={{__html: guestBookConfig.GuestBookMessage ? guestBookConfig.GuestBookMessage : 'Please enter your information below.'}}/>
              <FormEditor apiRef={setGuestData}>
                <GuestFields
                  guestBookConfig={guestBookConfig}
                  labelCols={guestBookConfig.LabelCols}
                />
              </FormEditor>
              <FormEditor apiRef={setFeedbackData}>
                <GuestFeedbackFields
                  guestBookConfig={guestBookConfig}
                  labelCols={guestBookConfig.LabelCols}
                />
              </FormEditor>
              <div className="form-errors" id="FormErrors"></div>
              <div className="form-group mt-4">
                <SpinnerButton
                  showSpinner={submitting}
                  variant={'primary'}
                  disabled={!isDataValid()}
                  onClick={(e) => handleSubmit(e)}
                >
                  {guestBookConfig.SubmitButtonName ? guestBookConfig.SubmitButtonName : 'Submit'}
                </SpinnerButton>
              </div>
            </Suspense>
          )}
        </div>
        {canEdit && (<Suspense>
          <FormEditor>
            <GuestBookConfigPanel guestBookId={guestBookId} menuItems={menuItems} buttonRef={buttonRef} onUpdate={handleUpdate} />
          </FormEditor>
        </Suspense>)}
      </div>}
    </>
  )
}

// memorize guest book state between content changes
export default memo(GuestBook);
