import {useLocation} from "react-router";
import {lazy, Suspense, useMemo} from "react";
import {useSiteContext} from "../content/Site";
import {Resource, Permission} from "../../auth/Permissions";
import {useAuth} from "../../auth/AuthProvider";
import RestrictedContent from "../../auth/RestrictedContent";
import {usePageContext} from "../content/Page";
import '../editor/Editor.css'

const GuestBookAdminPanel = lazy(() => import("./GuestBookAdminPanel"));
const GuestBookList = lazy(() => import("./GuestBookList"));

export default function GuestBookAdminPage() {

  const location = useLocation();
  const {siteData} = useSiteContext();
  const {pageData, setPageData} = usePageContext();
  const {hasPermission} = useAuth();

  const canView = hasPermission(Resource.GUESTBOOK, Permission.ADMIN);
  const guestBookId = useMemo(() => {
    const params = new URLSearchParams(location.search)
    if (params.has('guestBookId')) {
      setPageData({...pageData, PageTitle: `Manage Guest Book`});
      return parseInt(params.get('guestBookId'));
    } else {
      setPageData({...pageData, PageTitle: `Manage Guest Books`});
      return 0;
    }

  }, [location]);

  return <>{canView ?
    <div className={'PageSection Editor GuestBookAdmin H100'}>
      {guestBookId ?
        <Suspense><GuestBookAdminPanel guestBookId={guestBookId}/></Suspense>
        :
        <Suspense><GuestBookList siteId={siteData?.SiteID}/></Suspense>
      }
    </div>
    :
    <RestrictedContent/>
  }</>;
}