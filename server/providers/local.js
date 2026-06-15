// Local calendar provider — availability is managed inside MeetSync (the default,
// zero-config backend). "Syncing" is a no-op because busy blocks live in our DB.
export const local = {
  name: 'local',
  async connect() { return { connected: true }; },
  async disconnect() { return { connected: false }; },
  async syncBusy() { return 0; },
};
