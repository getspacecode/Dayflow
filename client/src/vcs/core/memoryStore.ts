import type { Commit, EntityRow, Ref, Store, Version } from "./types";

export class MemoryStore implements Store {
  entities = new Map<string, EntityRow>();
  versions = new Map<string, Version>();
  commits = new Map<string, Commit>();
  refs = new Map<string, Ref>();
  branchStates = new Map<string, Map<string, string>>();
  meta = new Map<string, string>();

  async tx<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }
  async listEntities(includeDeleted = false) {
    return Array.from(this.entities.values()).filter((row) => includeDeleted || !row.deleted);
  }
  async getEntity(id: string) {
    return this.entities.get(id) ?? null;
  }
  async upsertEntity(row: EntityRow) {
    this.entities.set(row.id, row);
  }
  async deleteEntity(id: string) {
    this.entities.delete(id);
  }
  async getVersion(id: string) {
    return this.versions.get(id) ?? null;
  }
  async insertVersion(version: Version) {
    if (!this.versions.has(version.id)) this.versions.set(version.id, version);
  }
  async listVersionsByEntity(entityId: string) {
    return Array.from(this.versions.values()).filter((version) => version.entityId === entityId);
  }
  async listVersionsByCommitIds(commitIds: string[]) {
    const ids = new Set(commitIds);
    return Array.from(this.versions.values()).filter((version) => ids.has(version.commitId));
  }
  async getCommit(id: string) {
    return this.commits.get(id) ?? null;
  }
  async insertCommit(commit: Commit) {
    if (!this.commits.has(commit.id)) this.commits.set(commit.id, commit);
  }
  async listCommits() {
    return Array.from(this.commits.values());
  }
  async getRef(name: string) {
    return this.refs.get(name) ?? null;
  }
  async listRefs() {
    return Array.from(this.refs.values());
  }
  async setRef(ref: Ref) {
    this.refs.set(ref.name, ref);
  }
  async deleteRef(name: string) {
    this.refs.delete(name);
  }
  async getBranchState(branch: string) {
    return new Map(this.branchStates.get(branch) ?? []);
  }
  async setBranchState(branch: string, entityId: string, versionId: string) {
    const state = this.branchStates.get(branch) ?? new Map<string, string>();
    state.set(entityId, versionId);
    this.branchStates.set(branch, state);
  }
  async replaceBranchState(branch: string, state: Map<string, string>) {
    this.branchStates.set(branch, new Map(state));
  }
  async deleteBranchState(branch: string) {
    this.branchStates.delete(branch);
  }
  async getMeta(key: string) {
    return this.meta.get(key) ?? null;
  }
  async setMeta(key: string, value: string) {
    this.meta.set(key, value);
  }
}
