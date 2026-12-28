import FormEditor from "../editor/FormEditor";
import SmsSignupFields from "./SmsSignupFields";
import EditorPanel from "../editor/EditorPanel";
import SmsCampaignConfig from "./SmsCampaignConfig";
import {useEffect, useRef, useState} from "react";
import {useRestApi} from "../../api/RestApi";
import {useSiteContext} from "../content/Site";
import {useAuth} from "../../auth/AuthProvider";
import {Resource, Permission} from "../../auth/Permissions";
import {useTouchContext} from "../../util/TouchProvider";

/**
 * Display UI for SMS Campaign, add a user's mobile number or email.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function SmsSignup({smsCampaignId, onDelete, menuItems}) {

  const {SMS} = useRestApi();
  const {showErrorAlert} = useSiteContext();
  const {hasPermission} = useAuth();
  const {supportsHover} = useTouchContext();

  const [campaignData, setCampaignData] = useState(/** @type {SMSCampaignData}*/null);
  const canEdit = hasPermission(Resource.SMS, Permission.ADMIN);

  const buttonRef = useRef(null);

  useEffect(() => {
    if (!campaignData) {
      if (smsCampaignId) {
        SMS.getSmsCampaign(smsCampaignId).then((data) => {
          setCampaignData(data);
        }).catch((err) => showErrorAlert(err));
      } else if (campaignData) {
        setCampaignData(campaignData);
      }
    }
  }, [campaignData, smsCampaignId, SMS, showErrorAlert]);

  function handleUpdate(data) {
    setCampaignData(data);
    buttonRef.current?.click();
  }

  return <div
    className={'SmsSignup w-100'}
    onMouseOver={() => {
      if (canEdit && supportsHover && buttonRef.current) {
        buttonRef.current.hidden = false;
      }
    }}
    onMouseOut={() => {
      if (canEdit && supportsHover && buttonRef.current) {
        buttonRef.current.hidden = true;
      }
    }}
  >
    <FormEditor>
      <SmsSignupFields campaign={campaignData}/>
      {canEdit &&
        <EditorPanel menuItems={menuItems} buttonRef={buttonRef}>
          <h5>Messaging Campaign Settings</h5>
          <SmsCampaignConfig campaign={campaignData} onUpdate={handleUpdate} onDelete={onDelete}/>
        </EditorPanel>
      }
    </FormEditor>
  </div>
}