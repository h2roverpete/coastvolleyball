import {useEffect, useMemo, useRef, useState} from "react";
import '../ui/forms/Forms.css'
import PasswordField from "../ui/forms/PasswordField";
import {useSearchParams} from 'react-router';
import {useSiteContext} from "../ui/content/Site";
import {useNavigate} from "react-router";
import {useAuth} from "./AuthProvider";
import {useCookies} from "react-cookie";
import {useRestApi} from "../api/RestApi";
import {Button, Col, Form, Row, Spinner} from "react-bootstrap";
import {isValidEmail, isValidPassword} from "../util/Validators";

/**
 * Login UI component.
 *
 * @returns {JSX.Element}
 * @constructor
 */
export default function Login() {

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const scope = 'profile email phone'

  const {Auth} = useRestApi();
  const {showErrorAlert} = useSiteContext();
  const [searchParams] = useSearchParams();
  const {isAuthenticated, setToken, currentUser} = useAuth();
  const navigate = useNavigate();
  const [cookies, setCookie, removeCookie] = useCookies();
  const [busy, setBusy] = useState(false);
  const state = useMemo(() => generateState(), []);

  useEffect(() => {
    if (isAuthenticated) {
      // token already set
      if (currentUser.MagicLink) {
        // user needs to reset password
        navigate('/admin/user');
      } else {
        // go to home page
        navigate('/');
      }
    }
  }, [isAuthenticated, navigate])

  const fetchingToken = useRef(false); // prevent double fetch of token
  useEffect(() => {
    if (searchParams.get('state') !== null && searchParams.get('code') !== null && !isAuthenticated && !fetchingToken.current) {
      // process login response
      fetchingToken.current = true;
      // check received state against state originally sent
      const state = searchParams.get('state');
      if (state === 'link' || cookies.loginState === state) {
        Auth.getAuthToken(
          window.location.host,
          `${window.location.protocol}//${window.location.host}/login`,
          searchParams.get('code')
        ).then((token) => {
            // successful token retrieval
            setToken(token);
            removeCookie("loginState");
            navigate('/');
          }
        ).catch((error) => {
            showErrorAlert(`Couldn't retrieve token. Code=${error.code}`);
            removeCookie("loginState");
          }
        );
      } else {
        showErrorAlert(`Couldn't verify login state.`);
        removeCookie("loginState");
      }
    }
  }, [Auth, cookies.loginState, navigate, searchParams, setCookie, showErrorAlert, setToken, isAuthenticated, removeCookie]);

  const labelCols = 3;
  return (
    <>
      {/*<h1>Log In</h1>*/}
      {searchParams.get('state') !== null && searchParams.get('code') !== null ? (
        // process login response
        <p className={'text-center'}>Processing login...</p>
      ) : <>
        <div className="Login container-fluid UserInput">
          <form
            method="POST"
            action={`${process.env.REACT_APP_BACKEND_HOST}/oauth/login`}
            onSubmit={(e) => {
              setCookie('loginState', state);
              setBusy(true);
            }}
          >
            <input type="hidden" name="response_type" value="code"/>
            <input type="hidden" name="client_id" value={window.location.host}/>
            <input type="hidden" name="redirect_uri"
                   value={`${window.location.protocol}//${window.location.host}/login`}/>
            <input type="hidden" name="state" value={state}/>
            <input type="hidden" name="scope" value={scope}/>
            <input type="hidden" name="redirect_on_fail" value={'true'}/>
            <Row className="mt-4">
              <Form.Label className={'required'} htmlFor="email" column={true} sm={labelCols}>
                Email
              </Form.Label>
              <Col sm={6}>
                <Form.Control
                  name="email"
                  id="email"
                  autoComplete="email"
                  isValid={email?.length > 0 && isValidEmail(email)}
                  isInvalid={email?.length > 0 && !isValidEmail(email)}
                  value={email || ''}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Col>
            </Row>
            <Row className={'mt-2'}>
              <Form.Label className={'required'} htmlFor="password" column={true} sm={labelCols}>
                Password
              </Form.Label>
              <Col sm={6}>
                <PasswordField
                  name={"password"}
                  id={"password"}
                  value={password || ''}
                  isValid={password?.length > 0 && isValidPassword(password)}
                  isInvalid={password?.length > 0 && !isValidPassword(password)}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Col>
            </Row>

            {searchParams.get('success') === 'false' &&
              <Row>
                <Col sm={labelCols}></Col>
                <Col className={'text-danger mt-2'}>
                  Invalid email or password.
                </Col>
              </Row>
            }

            <Row>
              <Col sm={labelCols}></Col>
              <Col>
                <Button className={'mt-2'} type="submit" variant="primary" disabled={busy || !email || !password}>
                  <div style={{display: 'grid', placeItems: 'center'}}>
                    <div style={{
                      gridArea: '1/1',
                      visibility: !busy ? 'visible' : 'hidden'
                    }}>Log In
                    </div>
                    <Spinner size="sm" style={{gridArea: '1/1', visibility: busy ? 'visible' : 'hidden'}}/>
                  </div>
                </Button>
              </Col>
            </Row>
          </form>
        </div>
      </>}
    </>
  );
}

/**
 * Generate a random state string.
 * @returns {string}
 */
function generateState() {
  const randomBytes = new Uint8Array(128); // 32 bytes for a strong verifier
  crypto.getRandomValues(randomBytes);
  return base64UrlEncode(randomBytes);
}

function base64UrlEncode(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}
