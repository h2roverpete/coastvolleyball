import {useSiteContext} from "./Site";
import {useEffect, useState} from "react";

/**
 * Element to display elements in page head.
 * Needs to be a child of the <Site> tag.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function Head() {

  const {siteData, error, currentPage} = useSiteContext();
    const [overrideDocumentStyle, setOverrideDocumentStyle] = useState(false);

  useEffect(() => {
    if (siteData?.SiteStyle) {
      // find build-time embedded bootstrap style sheet
      const found = Array.from(document.querySelectorAll('style')).find(
        (style) => style.textContent.includes('--bs-body-font-family') && style.textContent.includes('getbootstrap')
      );
      if (found) {
        if (found.textContent.includes(siteData.SiteStyle.split('.')[0])) {
          // embedded style matches site style
          setOverrideDocumentStyle(false);
        } else {
          // embedded style doesn't match, remove it and override
          found.remove();
          setOverrideDocumentStyle(true);
        }
      } else {
        // no embedded style, use style sheet from resources.h2rover.net
        setOverrideDocumentStyle(true);
      }
    }
  }, [siteData]);

  return (
    <>
      {siteData?.SiteStyle && overrideDocumentStyle && (
        <link
          rel={'stylesheet'}
          href={`https://resources.h2rover.net/css/${siteData.SiteStyle}`}
        />
      )}
      {error ? (
        <>
          <title>{error.title}</title>
          <meta name="description" content={error.description}/>
        </>
      ) : (
        <>
          {currentPage && siteData && (<>
            <title>{currentPage.PageMetaTitle ? currentPage.PageMetaTitle : `${siteData.SiteName} - ${currentPage.PageTitle}`}</title>
            {currentPage.PageMetaDescription && <meta name="description" content={currentPage.PageMetaDescription}/>}
            {currentPage.PageMetaKeywords && <meta name="keywords" content={currentPage.PageMetaKeywords}/>}
          </>)}
        </>
      )}</>
  )
}