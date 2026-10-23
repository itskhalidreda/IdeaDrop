/**
 * IdeaDrop - Auto-Updater & GitHub Releases Manager
 */

const { app } = require('electron');
const https = require('https');

function isNewerVersion(remote, local) {
  if (!remote || !local) return false;
  const parse = v => (v || '').replace(/[^0-9.]/g, '').split('.').map(n => parseInt(n, 10) || 0);
  const r = parse(remote);
  const l = parse(local);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

function fetchLatestGitHubRelease() {
  const currentVersion = app.getVersion();
  return new Promise((resolve) => {
    const req = https.get({
      hostname: 'api.github.com',
      path: '/repos/itskhalidreda/IdeaDrop/releases/latest',
      headers: {
        'User-Agent': 'IdeaDrop-App/' + currentVersion,
        'Accept': 'application/vnd.github.v3+json'
      },
      timeout: 7000
    }, (res) => {
      let rawData = '';
      res.on('data', chunk => rawData += chunk);
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const release = JSON.parse(rawData);
            const rawTag = release.tag_name || '';
            const cleanTag = rawTag.replace(/^v/i, '');
            const hasUpdate = isNewerVersion(cleanTag, currentVersion);

            let downloadUrl = release.html_url;
            if (Array.isArray(release.assets)) {
              const exeAsset = release.assets.find(a => a.name && (a.name.endsWith('.exe') || a.name.includes('Setup')));
              if (exeAsset && exeAsset.browser_download_url) {
                downloadUrl = exeAsset.browser_download_url;
              }
            }

            resolve({
              success: true,
              currentVersion,
              latestVersion: cleanTag,
              hasUpdate,
              releaseName: release.name || (`v${cleanTag}`),
              releaseNotes: release.body || '',
              publishedAt: release.published_at,
              htmlUrl: release.html_url,
              downloadUrl: downloadUrl
            });
          } else if (res.statusCode === 404) {
            resolve({
              success: true,
              currentVersion,
              latestVersion: currentVersion,
              hasUpdate: false,
              isUpToDate: true
            });
          } else {
            resolve({
              success: false,
              currentVersion,
              error: `Update check failed (HTTP ${res.statusCode})`
            });
          }
        } catch (_) {
          resolve({ success: false, currentVersion, error: 'Failed to parse update information' });
        }
      });
    });

    req.on('error', (err) => {
      resolve({ success: false, error: err?.message || 'Network error (offline)', isOffline: true, currentVersion });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false, error: 'Connection timed out', isOffline: true, currentVersion });
    });
  });
}

function fetchGitHubReleaseByTag(tag) {
  const currentVersion = app.getVersion();
  return new Promise((resolve) => {
    const cleanTag = (tag || '').startsWith('v') ? tag : `v${tag}`;
    const req = https.get({
      hostname: 'api.github.com',
      path: `/repos/itskhalidreda/IdeaDrop/releases/tags/${cleanTag}`,
      headers: {
        'User-Agent': 'IdeaDrop-App/' + currentVersion,
        'Accept': 'application/vnd.github.v3+json'
      },
      timeout: 7000
    }, (res) => {
      let rawData = '';
      res.on('data', chunk => rawData += chunk);
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const release = JSON.parse(rawData);
            resolve({
              success: true,
              tag: release.tag_name,
              name: release.name,
              body: release.body,
              publishedAt: release.published_at,
              htmlUrl: release.html_url
            });
          } else {
            resolve({ success: false, error: 'Release not found' });
          }
        } catch (e) {
          resolve({ success: false, error: e.message });
        }
      });
    });

    req.on('error', (e) => resolve({ success: false, error: e.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false, error: 'Request timeout' });
    });
  });
}

module.exports = {
  isNewerVersion,
  fetchLatestGitHubRelease,
  fetchGitHubReleaseByTag
};
