export interface UserInfo {
  id?: number;
  github: string;
  slack_name?: string;
  slack_id?: string;
  email?: string;
  mute_direct_messages: boolean;
  mute_team_direct_messages: boolean;
  muted_repos: string[];
}

export interface JiraRepoConfig {
  jira_project?: string;
  release_branch_regex?: string;
  version_script?: string;
  channel?: string;
}

export interface RepoInfo {
  id?: number;
  repo: string;
  channel?: string;
  force_push_notify: boolean;
  use_threads: boolean;
  release_branch_prefix?: string;
  jira_config: JiraRepoConfig[];
}

export interface MergeVersionsRequest {
  project: string;
  version: string;
  dry_run: boolean;
  admin_user: string;
  admin_pass: string;
}

export interface MergeVersionsResponse {
  jira_base?: string;
  login_suffix?: string;
  versions: Record<string, string[]>;
  version_url?: string;
  error?: string;
}
