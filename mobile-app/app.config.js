const { existsSync } = require('node:fs');
const path = require('node:path');

// app.json holds the static settings. FCM is switched on once
// google-services.json has been downloaded from the Firebase console.
module.exports = ({ config }) => {
  const file = './google-services.json';
  return existsSync(path.join(__dirname, file))
    ? { ...config, android: { ...config.android, googleServicesFile: file } }
    : config;
};
