import {useLocation} from "react-router";
import {lazy, Suspense, useEffect, useState} from "react";
import {useSiteContext} from "../content/Site";
import {Resource, Permission} from "../../auth/Permissions";
import {useAuth} from "../../auth/AuthProvider";
import RestrictedContent from "../../auth/RestrictedContent";
import {usePageContext} from "../content/Page";

const GalleryPanel = lazy(() => import("./GalleryPanel"));
const GalleryList = lazy(() => import("./GalleryList"));

export default function GalleryAdminPage() {

  const location = useLocation();
  const {siteData} = useSiteContext();
  const {hasPermission} = useAuth();
  const {pageData, setPageData} = usePageContext();

  const [galleryId, setGalleryId] = useState(0);
  const canView = hasPermission(Resource.GALLERY, Permission.ADD);

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.has('galleryId')) {
      setPageData({...pageData, PageTitle: `Manage Photo Gallery`});
      setGalleryId(parseInt(params.get('galleryId')));
    } else {
      setPageData({...pageData, PageTitle: `Manage Photo Galleries`});
    }
  }, [location, setGalleryId]);

  return <>{canView ? <div className={'PageSection Editor H100'}>
      {galleryId ?
        <Suspense><GalleryPanel galleryId={galleryId}/></Suspense>
        :
        <Suspense><GalleryList siteId={siteData?.SiteID}/></Suspense>
      }
    </div>
    :
    <RestrictedContent/>
  }</>;
}