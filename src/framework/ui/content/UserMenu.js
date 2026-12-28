import {BsPersonCircle} from "react-icons/bs";
import React, {useEffect, useState} from "react";
import {useAuth} from "../../auth/AuthProvider";
import {useLocation, useNavigate} from "react-router";
import {Dropdown, Nav} from "react-bootstrap";
import {Resource, Permission} from "../../auth/Permissions";
import {useRestApi} from "../../api/RestApi";
import {useSiteContext} from "./Site";
import './UserMenu.css';

export default function UserMenu({buttonRef, onClose}) {

  const {isAuthenticated, currentUser} = useAuth();
  const navigate = useNavigate();
  const {siteData, showErrorAlert} = useSiteContext();
  const {hasPermission} = useAuth();
  const {SMS, Galleries, Livestreams, GuestBooks} = useRestApi();
  const location = useLocation();

  const [campaigns, setCampaigns] = useState(/** @type {[SMSCampaignData]} */ null);
  const [galleries, setGalleries] = useState(/** @type {[GalleryData]} */ null);
  const [livestreams, setLivestreams] = useState(/** @type {[LivestreamData]} */ null);
  const [guestBooks, setGuestBooks] = useState(/** @type {[GuestBookConfig]} */ null);

  const hasSmsPermission = hasPermission(Resource.SMS, Permission.SEND);
  const hasUserPermission = hasPermission(Resource.USERS, Permission.ADMIN);
  const hasGalleryPermission = hasPermission(Resource.GALLERY, Permission.ADD);
  const hasLivestreamPermission = hasPermission(Resource.LIVESTREAM, Permission.BROADCAST);
  const hasGuestBookPermission = hasPermission(Resource.GUESTBOOK, Permission.ADMIN);

  useEffect(() => {
    if (siteData && hasSmsPermission && !campaigns) {
      SMS.getSmsCampaignsForSite(siteData.SiteID).then((response) => {
        setCampaigns(response);
      }).catch((err) => {
        showErrorAlert(`Error getting messaging campaign list.`, err);
      })
    }
  }, [siteData, campaigns, setCampaigns, hasPermission, hasSmsPermission, SMS, showErrorAlert]);

  useEffect(() => {
    if (siteData && hasGalleryPermission && !galleries) {
      Galleries.getGalleriesForSite(siteData.SiteID).then((response) => {
        setGalleries(response);
      }).catch((err) => {
        showErrorAlert(`Error getting gallery list.`, err);
      })
    }
  }, [siteData, galleries, setGalleries, hasGalleryPermission, Galleries, showErrorAlert]);

  useEffect(() => {
    if (siteData && hasLivestreamPermission && !livestreams) {
      Livestreams.getLivestreamsForSite(siteData.SiteID).then((response) => {
        setLivestreams(response);
      }).catch((err) => {
        showErrorAlert(`Error getting livestream list.`, err);
      })
    }
  }, [siteData, livestreams, Livestreams, hasLivestreamPermission, setLivestreams, showErrorAlert]);

  useEffect(() => {
    if (siteData && hasGuestBookPermission && !guestBooks) {
      GuestBooks.getGuestBooksForSite(siteData.SiteID).then((response) => {
        setGuestBooks(response);
      }).catch((err) => {
        showErrorAlert(`Error getting guest book list.`, err);
      })
    }
  }, [siteData, guestBooks, GuestBooks, hasGuestBookPermission, setGuestBooks, showErrorAlert]);

  return (<>
    <Dropdown
      className="UserMenu button-group navbar-nav"
      ref={buttonRef}
    >
      <Dropdown.Toggle
        as={Nav.Link}
        className={`NavLink d-flex align-items-center`}
      >
        <div className={`UserName pe-2`}>{currentUser?.UserName}</div>
        <BsPersonCircle size="20"/>
      </Dropdown.Toggle>
      <Dropdown.Menu className="dropdown-menu-end" style={{cursor: 'pointer', zIndex: 100}}>
        {isAuthenticated && (
          <Dropdown.Item className={location.pathname === '/admin/user' ? 'active' : ''} onClick={() => {
            navigate('/admin/user');
            onClose?.();
          }}>User Profile</Dropdown.Item>
        )}
        {hasGalleryPermission && galleries?.length > 0 && <>
          {galleries.length === 1 ?
            <Dropdown.Item className={location.pathname.startsWith('/admin/galleries') ? 'active' : ''} onClick={() => {
              navigate(`/admin/galleries?galleryId=${galleries[0].GalleryID}`);
              onClose?.();
            }}>Manage Photo Gallery</Dropdown.Item>
            :
            <Dropdown.Item className={location.pathname.startsWith('/admin/galleries') ? 'active' : ''} onClick={() => {
              navigate(`/admin/galleries`);
              onClose?.();
            }}>Manage Photo Galleries</Dropdown.Item>
          }
        </>}
        {hasSmsPermission && campaigns?.length > 0 && <>
          {campaigns.length === 1 ?
            <Dropdown.Item className={location.pathname.startsWith('/admin/sms') ? 'active' : ''} onClick={() => {
              navigate(`/admin/sms?campaignId=${campaigns[0].SMSCampaignID}`);
              onClose?.();
            }}>Manage Messaging</Dropdown.Item>
            :
            <Dropdown.Item className={location.pathname.startsWith('/admin/sms') ? 'active' : ''} onClick={() => {
              navigate(`/admin/sms`);
              onClose?.();
            }}>Manage Messaging</Dropdown.Item>
          }
        </>}
        {hasLivestreamPermission && livestreams?.length > 0 && <>
          {livestreams.length === 1 ?
            <Dropdown.Item className={location.pathname.startsWith('/admin/livestreams') ? 'active' : ''} onClick={() => {
              navigate(`/admin/livestreams?livestreamId=${livestreams[0].LivestreamID}`);
              onClose?.();
            }}>Manage Livestream</Dropdown.Item>
            :
            <Dropdown.Item className={location.pathname.startsWith('/admin/livestreams') ? 'active' : ''} onClick={() => {
              navigate(`/admin/livestreams `);
              onClose?.();
            }}>Manage Livestreams</Dropdown.Item>
          }
        </>}
        {hasGuestBookPermission && guestBooks?.length > 0 && <>
          {guestBooks.length === 1 ?
              <Dropdown.Item className={location.pathname.startsWith('/admin/guestbooks') ? 'active' : ''} onClick={() => {
                navigate(`/admin/guestbooks?guestBookId=${guestBooks[0].GuestBookID}`);
                onClose?.();
              }}>Manage Guest Book</Dropdown.Item>
            :
              <Dropdown.Item className={location.pathname.startsWith('/admin/guestbooks') ? 'active' : ''} onClick={() => {
                navigate(`/admin/guestbooks`);
                onClose?.();
              }}>Manage Guest Books</Dropdown.Item>
          }
        </>}
        {hasUserPermission &&
          <Dropdown.Item className={location.pathname === '/admin/users' ? 'active' : ''} onClick={() => {
            navigate(`/admin/users`);
            onClose?.();
          }}>
            Manage Site Users
          </Dropdown.Item>
        }
        {!isAuthenticated && (
          <Dropdown.Item className={`dropdown-item`} onClick={() => {
            navigate('/login');
            onClose?.();
          }}>Log In</Dropdown.Item>
        )}
        {isAuthenticated && (
          <Dropdown.Item className={`dropdown-item`} onClick={() => {
            navigate('/logout');
            onClose?.();
          }}>Log Out</Dropdown.Item>
        )}
      </Dropdown.Menu>
    </Dropdown>
  </>);
}