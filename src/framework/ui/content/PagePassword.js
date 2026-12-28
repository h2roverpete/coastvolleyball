import {Button, Col, Form, Row, Spinner} from "react-bootstrap";
import React, {useState} from "react";
import {useCookies} from "react-cookie";
import {useRestApi} from "../../api/RestApi";
import SpinnerButton from "../editor/SpinnerButton";

export default function PagePassword({pageData, onSuccess, refreshingToken}) {

  const {Pages} = useRestApi();
  const [cookies, setCookie] = useCookies();
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(null);
  const [busy, setBusy] = useState(false);

  function onSubmit() {
    setBusy(true);
    Pages.loginToPage(pageData.PageID, password).then((result) => {
      setCookie(`page${pageData.PageID}token`, result);
      setPasswordError(null);
      onSuccess(result);
      setBusy(false);
    }).catch(() => {
      setPasswordError(`Invalid password.`);
      setBusy(false);
    })
  }

  return <div className="PageContent">
    {refreshingToken ? <>
        <div className="PageLoading">
          <div className="d-flex flex-column justify-content-center align-items-center">
            <div className={'mb-3'}>Logging In...</div>
            <Spinner/>
          </div>
        </div>
      </>
      : <>
        <h1 className={'PageTitle'}>Restricted Content</h1>
        <div className={'PageSection'}>
          Please enter the password to view this page.
        </div>
        <Row>
          <Col sm={4} className={'mt-2'}>
            <Form.Control
              type={'password'}
              autoComplete={'password'}
              name={'PagePassword'}
              isInvalid={passwordError?.length}
              value={password}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  onSubmit();
                } else {
                  setPasswordError(null);
                }
              }}
              disabled={busy}
              onChange={(event) => {
                setPassword(event.target.value)
              }}
            />
            <div className={'small text-danger mt-1'}>{passwordError}</div>
          </Col>
          <Col sm={2} className={'mt-2'}>
            <SpinnerButton
              showSpinner={busy}
              className="me-2"
              variant="primary"
              onClick={() => onSubmit()}
              disabled={!password.length}
            >
              Log In
            </SpinnerButton>
          </Col>
        </Row>
      </>}
  </div>
}