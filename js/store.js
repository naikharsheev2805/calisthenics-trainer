/* Local-only persistence. Nothing leaves this browser unless the user exports a file. */
(function () {
  var KEY = "calicampaign.v1";

  var DEFAULT = {
    version: 1,
    profile: {
      age: 17,
      heightCm: "",
      weightKg: "",
      equipment: { pullupBar: true, dumbbells: false },
      minutes: 22,
      notes: "",
      onboarded: false
    },
    baseline: null,        // { date, pushups, pullups, plankSec, hangSec, jogMin, suggestion }
    levels: {},            // { [levelId]: { placed: true, placedOn: "YYYY-MM-DD" } }
    sessions: [],          // see app.js saveSession()
    recovery: {}           // { "YYYY-MM-DD": { sleep: 7, energy: 3 } }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULT);
      var parsed = JSON.parse(raw);
      return Object.assign(clone(DEFAULT), parsed);
    } catch (e) {
      return clone(DEFAULT);
    }
  }

  function save(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  window.Store = { load: load, save: save, clone: clone, DEFAULT: DEFAULT };
})();
