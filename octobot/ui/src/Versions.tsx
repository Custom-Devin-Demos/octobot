import { useState, useCallback, useRef, FormEvent } from 'react';
import { api } from './api';
import { useNotifications } from './notifications';
import { parseError } from './utils';
import { MergeVersionsRequest, MergeVersionsResponse } from './types';
import Modal from './Modal';

export default function Versions() {
  const { showError, showSuccess } = useNotifications();
  const [project, setProject] = useState('');
  const [version, setVersion] = useState('');
  const [adminUser, setAdminUser] = useState(() => sessionStorage.getItem('username') || '');
  const [adminPass, setAdminPass] = useState('');
  const [dryRun, setDryRun] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [resp, setResp] = useState<Record<string, string[]>>({});
  const [lastVersion, setLastVersion] = useState<string | null>(null);
  const [lastResp, setLastResp] = useState<Record<string, string[]>>({});
  const [versionUrl, setVersionUrl] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const jiraBase = useRef<string | null>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setResp({});
    setDryRun(true);
    setProcessing(false);
    setProject('');
    setVersion('');
    setAdminPass('');
    setLastVersion(null);
    setLastResp({});
    setVersionUrl(null);
  }, []);

  function mergeVersions(isDryRun: boolean): Promise<MergeVersionsResponse> {
    setProcessing(true);
    const req: MergeVersionsRequest = {
      project,
      version,
      dry_run: isDryRun,
      admin_user: adminUser,
      admin_pass: adminPass,
    };
    return api.post<MergeVersionsResponse>('/api/merge-versions', req).then((response) => {
      setProcessing(false);
      const data = response.data;
      if (!jiraBase.current && data.jira_base) {
        jiraBase.current = data.jira_base;
      }
      if (data.login_suffix) {
        const newUser = (sessionStorage.getItem('username') || '') + data.login_suffix;
        setAdminUser(newUser);
      }
      if (data.error) {
        throw new Error(data.error);
      }
      return data;
    }).catch((e) => {
      setProcessing(false);
      throw e;
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (dryRun) {
      // Preview
      setLastResp({});
      setLastVersion(null);
      mergeVersions(true).then((data) => {
        setResp(data.versions);
        setDryRun(false);
      }).catch((err) => {
        showError('Error previewing new version: ' + parseError(err));
      });
    } else {
      // Show auth modal
      setAdminPass('');
      setShowAuthModal(true);
    }
  }

  function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    const currentVersion = version;
    setShowAuthModal(false);
    mergeVersions(false).then((data) => {
      showSuccess('Created new version succesfully.');
      setResp({});
      setDryRun(true);
      setProcessing(false);
      setProject('');
      setVersion('');
      setAdminPass('');
      setLastResp(data.versions);
      setLastVersion(currentVersion);
      setVersionUrl(data.version_url || null);
    }).catch((err) => {
      showError('Error creating new version: ' + parseError(err));
    });
  }

  function hasRespData(): boolean {
    return Object.keys(resp).length > 0;
  }

  function jiraLink(key: string): string {
    if (!jiraBase.current) return '';
    return jiraBase.current + '/browse/' + key;
  }

  const submitText = dryRun ? 'Preview' : 'Submit';

  return (
    <>
      <h2>Versions</h2>

      <p className="lead">
        Merge pending versions into new JIRA version
      </p>

      {!dryRun && processing && (
        <div className="alert alert-warning text-center">
          <b>Processing.</b> Please do not leave this page...
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <input
            type="text"
            className="form-control"
            disabled={!dryRun}
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder="JIRA project (e.g. SERVER)"
            required
          />
        </div>
        <div className="form-group">
          <input
            type="text"
            className="form-control"
            disabled={!dryRun}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="New Version (e.g. 2.1.0.1000)"
            pattern="((\d+)\.){2,3}\d+"
            required
          />
        </div>
        <div className="form-group">
          <button
            type="submit"
            disabled={processing || (!dryRun && !hasRespData())}
            className="btn btn-sm btn-primary"
          >
            {submitText}
          </button>{' '}
          <button
            type="reset"
            disabled={processing}
            className="btn btn-sm btn-secondary"
            onClick={reset}
          >
            Reset
          </button>
        </div>
      </form>

      {!dryRun && (
        <div>
          <h3>Preview</h3>
          {!hasRespData() ? (
            <i>No versions found to merge</i>
          ) : (
            <div>
              <p>The following JIRAs were found with pending versions to migrate:</p>
              {Object.entries(resp).map(([key, versions]) => (
                <div className="well" key={key}>
                  <h4>
                    <a href={jiraLink(key)} target="_blank" rel="noreferrer">{key}</a>
                  </h4>
                  <ul>
                    {versions.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {lastVersion && (
        <div>
          <h3>Success!</h3>
          <p>
            The following JIRAs were found with pending versions were migrated to{' '}
            <a href={versionUrl || '#'} target="_blank" rel="noreferrer">{lastVersion}</a>
          </p>
          {Object.entries(lastResp).map(([key, versions]) => (
            <div className="well" key={key}>
              <h4>
                <a href={jiraLink(key)} target="_blank" rel="noreferrer">{key}</a>
              </h4>
              <ul>
                {versions.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <Modal
        id="auth-modal"
        show={showAuthModal}
        onHide={() => { setShowAuthModal(false); setAdminPass(''); }}
        onShown={() => passwordInput.current?.focus()}
      >
        <form onSubmit={handleAuthSubmit}>
          <div className="modal-header">
            <h4 className="modal-title">JIRA authentication</h4>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div className="modal-body">
            <div className="form-group">
              <input
                type="text"
                className="form-control"
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
                placeholder="username"
                required
              />
            </div>
            <div className="form-group">
              <input
                ref={passwordInput}
                type="password"
                className="form-control"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="password"
                required
                autoComplete="off"
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" data-dismiss="modal">Cancel</button>
            <button type="submit" className="btn btn-primary">Submit</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
