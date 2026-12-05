// Ask the browser to check this app's own service worker, not an unrelated URL.
export async function checkForAppUpdate(registration, serviceWorkers, report, reload, timeout = 15000, online = globalThis.navigator?.onLine !== false) {
 if (!registration) {
  report('Updates aren’t available in this browser.');
  return;
 }
 const deadline = Date.now() + timeout;
 const bounded = work => {
  let timer;
  return Promise.race([
   work,
   new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), Math.max(0, deadline - Date.now())); }),
  ]).finally(() => clearTimeout(timer));
 };

 try {
  let waiting = registration.waiting;
  if (!waiting) {
   if (!online) {
    report('You’re offline. Reconnect to check for updates.');
    return;
   }
   const previous = registration.active;
   await bounded(registration.update());
   const installing = registration.installing;
   if (installing) {
    report('Downloading the update…');
    let cleanup;
    try {
     await bounded(new Promise((resolve, reject) => {
      const changed = () => {
       if (installing.state === 'redundant') reject(new Error('install failed'));
       else if (['installed', 'activating', 'activated'].includes(installing.state)) resolve();
      };
      cleanup = () => installing.removeEventListener('statechange', changed);
      installing.addEventListener('statechange', changed);
      changed();
     }));
    } finally { cleanup?.(); }
   }
   waiting = registration.waiting;
   if (!waiting) {
    if (previous && registration.active !== previous && serviceWorkers.controller === registration.active) reload();
    else report('You’re up to date.');
    return;
   }
  }

  report('Installing the update…');
  let cleanup;
  try {
   await bounded(new Promise((resolve, reject) => {
    const changed = () => {
     if (serviceWorkers.controller === waiting) resolve();
     else if (waiting.state === 'redundant') reject(new Error('activation failed'));
    };
    cleanup = () => {
     serviceWorkers.removeEventListener('controllerchange', changed);
     waiting.removeEventListener('statechange', changed);
    };
    serviceWorkers.addEventListener('controllerchange', changed);
    waiting.addEventListener('statechange', changed);
    waiting.postMessage({ type: 'COUNTERWEIGHT_ACTIVATE_UPDATE' });
    changed();
   }));
  } finally { cleanup?.(); }
  reload();
 } catch {
  report('Couldn’t complete the update check. Check your connection and try again.');
 }
}
