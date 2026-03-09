import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';
import { api } from './api';
import { useNotifications } from './notifications';
import { parseError } from './utils';
import { UserInfo } from './types';
import Modal from './Modal';

const emptyUser = (): UserInfo => ({
  github: '',
  email: '',
  mute_direct_messages: false,
  mute_team_direct_messages: false,
  muted_repos: [],
});

export default function Users() {
  const { showError, showSuccess } = useNotifications();
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [needle, setNeedle] = useState('');
  const [theUser, setTheUser] = useState<UserInfo>(emptyUser());
  const [showModal, setShowModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const usernameInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    api.get<{ users: UserInfo[] }>('/api/users').then((resp) => {
      setUsers(resp.data.users);
    }).catch((e) => {
      if (!sessionStorage.getItem('session')) return;
      showError('Error getting users: ' + parseError(e));
    });
  }, [showError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function editUser(user: UserInfo) {
    setTheUser({ ...user });
    setModalError('');
    setShowModal(true);
  }

  function addUser() {
    setTheUser(emptyUser());
    setModalError('');
    setShowModal(true);
  }

  function removeUser(user: UserInfo) {
    if (!confirm('Are you sure you want to delete user ' + user.github + '?')) return;
    api.delete('/api/user?id=' + Number(user.id)).then(() => {
      showSuccess('Remove user succesfully');
      refresh();
    }).catch((e) => {
      if (!sessionStorage.getItem('session')) return;
      showError('Error removing user: ' + parseError(e));
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const editing = !!theUser.id;
    setModalError('');

    api.post<{ id: string; name: string }>('/api/users/verify?email=' + theUser.email).then((resp) => {
      if (!resp.data.id || !resp.data.name) {
        setModalError('Failed to lookup slack username for given email address');
        return;
      }

      const updatedUser = {
        ...theUser,
        slack_name: resp.data.name,
        slack_id: resp.data.id,
      };

      setShowModal(false);

      if (editing) {
        api.put('/api/user', updatedUser).then(() => {
          showSuccess('Edited user succesfully');
          refresh();
        }).catch((err) => {
          if (!sessionStorage.getItem('session')) return;
          showError('Error editing user: ' + parseError(err));
        });
      } else {
        api.post('/api/users', updatedUser).then(() => {
          showSuccess('Added user succesfully');
          refresh();
        }).catch((err) => {
          if (!sessionStorage.getItem('session')) return;
          showError('Error adding user: ' + parseError(err));
        });
      }
    }).catch((err) => {
      setModalError('Error verifying email address: ' + parseError(err));
    });
  }

  const filtered = users.filter((u) => {
    if (!needle) return true;
    const lower = needle.toLowerCase();
    return (
      (u.github && u.github.toLowerCase().includes(lower)) ||
      (u.slack_name && u.slack_name.toLowerCase().includes(lower))
    );
  });

  return (
    <>
      <h3>Users</h3>
      <div className="form-group">
        <button
          type="button"
          className="btn btn-sm btn-primary float-sm-right mb-2 col-xs-12 col-sm-auto"
          onClick={addUser}
        >
          Add user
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
            <th>GitHub Username</th>
            <th>Slack Username</th>
            <th>&nbsp;</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((user) => (
            <tr key={user.id ?? user.github}>
              <td>{user.github}</td>
              <td>{user.slack_name}</td>
              <td>
                <a href="#" title="Edit" onClick={(e) => { e.preventDefault(); editUser(user); }}>
                  <span className="oi oi-pencil" />
                </a>
                &nbsp;
                <a href="#" title="Remove" onClick={(e) => { e.preventDefault(); removeUser(user); }}>
                  <span className="oi oi-trash" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Modal
        id="add-user-modal"
        show={showModal}
        onHide={() => setShowModal(false)}
        onShown={() => usernameInput.current?.focus()}
      >
        <form onSubmit={handleSubmit}>
          <div className="modal-header">
            <h4 className="modal-title">{theUser.id ? 'Edit' : 'Add'} user</h4>
            <button type="button" className="close" data-dismiss="modal" aria-label="Close">
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div className="modal-body">
            <div className="form-group">
              <input
                ref={usernameInput}
                type="text"
                className="form-control"
                placeholder="GitHub username"
                required
                value={theUser.github}
                onChange={(e) => setTheUser({ ...theUser, github: e.target.value })}
              />
            </div>
            <div className="form-group">
              <input
                type="email"
                className="form-control"
                placeholder="email address"
                required
                value={theUser.email || ''}
                onChange={(e) => setTheUser({ ...theUser, email: e.target.value })}
              />
            </div>
            <div className="checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={theUser.mute_direct_messages}
                  onChange={(e) => setTheUser({ ...theUser, mute_direct_messages: e.target.checked })}
                />{' '}
                Mute Direct Messages
              </label>
            </div>
            <div className="checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={theUser.mute_team_direct_messages}
                  onChange={(e) => setTheUser({ ...theUser, mute_team_direct_messages: e.target.checked })}
                />{' '}
                Mute Team Direct Messages
              </label>
            </div>
            <div className="form-group">
              <input
                type="text"
                className="form-control"
                placeholder="muted repos"
                value={theUser.muted_repos.join(', ')}
                onChange={(e) =>
                  setTheUser({
                    ...theUser,
                    muted_repos: e.target.value ? e.target.value.split(',').map((s) => s.trim()) : [],
                  })
                }
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" data-dismiss="modal">Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
          {modalError && (
            <div className="alert alert-danger" role="alert" style={{ marginTop: 20 }}>
              {modalError}
            </div>
          )}
        </form>
      </Modal>
    </>
  );
}
