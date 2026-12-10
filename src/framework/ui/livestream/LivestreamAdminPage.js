import {useLocation} from "react-router";
import {lazy, Suspense, useEffect, useState} from "react";
import {useSiteContext} from "../content/Site";
import {Resource, Permission} from "../../auth/Permissions";
import {useAuth} from "../../auth/AuthProvider";
import RestrictedContent from "../../auth/RestrictedContent";
import PageContent from "../content/PageContent";
import {usePageContext} from "../content/Page";

const LivestreamPanel = lazy(() => import("./LivestreamPanel"));
const LivestreamList = lazy(() => import("./LivestreamList"));

export default function LivestreamAdminPage() {

  const location = useLocation();
  const {siteData} = useSiteContext();
  const {hasPermission} = useAuth();
  const {pageData, setPageData} = usePageContext();

  const [livestreamId, setLivestreamId] = useState(null);
  const canView = hasPermission(Resource.LIVESTREAM, Permission.BROADCAST);

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.has('livestreamId')) {
      setPageData({...pageData, PageTitle: `Manage Livestream`});
      setLivestreamId(parseInt(params.get('livestreamId')));
    } else {
      setPageData({...pageData, PageTitle: `Manage Livestreams`});
      setLivestreamId(0);
    }
  }, [location, setLivestreamId]);

  return <>{canView ? <div className={'PageSection Editor'}>
      {livestreamId > 0 ?
        <Suspense><LivestreamPanel livestreamId={livestreamId}/></Suspense>
        : <>{livestreamId === 0 &&
          <Suspense><LivestreamList siteId={siteData?.SiteID}/></Suspense>
        }</>
      }
    </div>
    :
    <RestrictedContent/>
  }</>;
}