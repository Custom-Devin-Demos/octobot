import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';
import { api } from './api';
import { useNotifications } from './notifications';
import { parseError } from './utils';
import { RepoInfo, JiraRepoConfig } from './types';
import Modal from './Modal';

const emptyRepo = (): RepoInfo => ({
  repo: '',
  channel: '',
  force_push_notify: true,
  use_threads: true,
  release_branch_prefix: '',
  jira_config: [],
});

export default function Repos() {
  const { showError, showSuccess } = useNotifications();
  const [repos, setRepos] = useState<RepoInfo[]>([]);
  const [needle, setNeedle] = useState('');
  const [theRepo, setTheRepo] = useState<RepoInfo>(emptyRepo());
  const [showModal, setShowModal] = useState(false);
  const repoInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    api.get<{ repos: RepoInfo[] }>('/api/repos').then((resp) => {
      setRepos(resp.data.repos);
    }).catch((e) => {
      if (!sessionStorage.getItem('session')) return;
      showError('Error getting repos: ' + parseError(e));
    });
  }, [showError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function displayJIRAs(repo: RepoInfo): string {
    if (!repo.jira_config || repo.jira_config.length === 0) {
      return '(none)';
    }
    return repo.jira_config.map((c) => c.jira_project).join(', ');
  }

  function editRepo(repo: RepoInfo) {
    setTheRepo({ ...repo, jira_config: repo.jira_config.map((c) => ({ ...c })) });
    setShowModal(true);
  }

  function addRepo() {
    setTheRepo(emptyRepo());
    setShowModal(true);
  }

  function removeRepo(repo: RepoInfo) {
    if (!confirm('Are you sure you want to delete repo ' + repo.repo + '?')) return;
    api.delete('/api/repo?id=' + Number(repo.id)).then(() => {
      showSuccess('Remove repo succesfully');
      refresh();
    }).catch((e) => {
      if (!sessionStorage.getItem('session')) return;
      showError('Error removing repo: ' + parseError(e));
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setShowModal(false);
    const editing = !!theRepo.id;

    if (editing) {
      api.put('/api/repo', theRepo).then(() => {
        showSuccess('Edited repo succesfully');
        refresh();
      }).catch((err) => {
        if (!sessionStorage.getItem('session')) return;
        showError('Error editing repo: ' + parseError(err));
      });
    } else {
      api.post('/api/repos', theRepo).then(() => {
        showSuccess('Added repo succesfully');
        refresh();
      }).catch((err) => {
        if (!sessionStorage.getItem('session')) return;
        showError('Error adding repo: ' + parseError(err));
      });
    }
  }

  function addJIRA() {
    setTheRepo({
      ...theRepo,
      jira_config: [{} as JiraRepoConfig, ...theRepo.jira_config],
    });
  }

  function removeJIRA(index: number) {
    const updated = [...theRepo.jira_config];
    updated.splice(index, 1);
    setTheRepo({ ...theRepo, jira_config: updated });
  }

  function updateJIRA(index: number, field: keyof JiraRepoConfig, value: string) {
    const updated = theRepo.jira_config.map((c, i) =>
      i === index ? { ...c, [field]: value } : c
    );
    setTheRepo({ ...theRepo, jira_config: updated });
  }

  const filtered = repos.filter((r) => {
    if (!needle) return true;
    const lower = needle.toLowerCase();
    return (
      (r.repo && r.repo.toLowerCase().includes(lower)) ||
      (r.channel && r.channel.toLowerCase().includes(lower))
    );
  });

  return (
    <>
      <h3>Repos</h3>
      <div className="form-group">
        <button
          type="button"
          className="btn btn-sm btn-primary float-sm-right mb-2 col-xs-12 col-sm-auto"
          onClick={addRepo}
        >
          Add repo
        </button>
        <input
          type="text"
          className="form-control form-control-sm float-sm-right mb-2 col-sm-2 mx-sm-2"
          placeholder="Filter"
          value={needle}
          onChange={(e) => setNeedle(e.target.value)}
        />
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Repo</th>
            <th>Slack Channel</th>
            <th>JIRA Project(s)</th>
            <th>&nbsp;</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((repo) => (
            <tr key={repo.id ?? repo.repo}>
              <td>{repo.repo}</td>
              <td>{repo.channel}</td>
              <td>{displayJIRAs(repo)}</td>
              <td>
                <a href="#" title="Edit" onClick={(e) => { e.preventDefault(); editRepo(repo); }}>
                  <span className="oi oi-pencil" />
                </a>
                &nbsp;
                <a href="#" title="Delete" onClick={(e) => { e.preventDefault(); removeRepo(repo); }}>
                  <span className="oi oi-trash" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Modal
        id="add-repo-modal"
        show={showModal}
        onHide={() => setShowModal(false)}
        onShown={() => repoInput.current?.focus()}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <div className="modal-header">
            <h4 className="modal-title">{theRepo.id ? 'Edit' : 'Add'} Repo</h4>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div className="modal-body">
            <h4>Repo</h4>
            <div className="form-group">
              <label>Repository</label>
              <input
                ref={repoInput}
                type="text"
                className="form-control"
                placeholder="some-org/some-repo"
                required
                value={theRepo.repo}
                onChange={(e) => setTheRepo({ ...theRepo, repo: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Slack channel</label>
              <input
                type="text"
                className="form-control"
                placeholder="the-reviews"
                required
                value={theRepo.channel || ''}
                onChange={(e) => setTheRepo({ ...theRepo, channel: e.target.value })}
              />
            </div>

            <h4>Git</h4>
            <div className="checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={theRepo.force_push_notify}
                  onChange={(e) => setTheRepo({ ...theRepo, force_push_notify: e.target.checked })}
                />{' '}
                Force-push notification
              </label>
            </div>
            <div className="checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={theRepo.use_threads}
                  onChange={(e) => setTheRepo({ ...theRepo, use_threads: e.target.checked })}
                />{' '}
                Use slack threads
              </label>
            </div>
            <div className="form-group">
              <label>Release branch prefix</label>
              <input
                type="text"
                className="form-control"
                placeholder="release/"
                value={theRepo.release_branch_prefix || ''}
                onChange={(e) => setTheRepo({ ...theRepo, release_branch_prefix: e.target.value })}
              />
            </div>

            <h4>JIRA</h4>
            <div style={{ margin: '10px 0px' }}>
              <button type="button" className="btn btn-sm btn-primary" onClick={addJIRA}>
                Add JIRA
              </button>
            </div>

            <div className="container">
              {theRepo.jira_config.map((config, index) => (
                <div className="row" key={index}>
                  <div className="border p-2 mb-2 col-11">
                    <div className="form-group">
                      <label>Project</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="APP"
                        required
                        value={config.jira_project || ''}
                        onChange={(e) => updateJIRA(index, 'jira_project', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Release branch regex</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="release/app-.*"
                        value={config.release_branch_regex || ''}
                        onChange={(e) => updateJIRA(index, 'release_branch_regex', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Version script</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="./make-the-version.sh"
                        value={config.version_script || ''}
                        onChange={(e) => updateJIRA(index, 'version_script', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Slack channel override</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="app-reviews"
                        value={config.channel || ''}
                        onChange={(e) => updateJIRA(index, 'channel', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="col-1">
                    <button
                      title="Remove JIRA"
                      type="button"
                      onClick={() => removeJIRA(index)}
                      className="btn btn-sm btn-secondary"
                    >
                      <span className="oi oi-trash" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" data-dismiss="modal">Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
