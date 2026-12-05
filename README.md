# Counterweight

Jiu-jitsu game plans for every matchup. An installable, local-first no-gi training app for six builds and 36 directional matchups. Relative weight and observed reactions are separate inputs; the starting plans are coaching-informed training hypotheses, not promises about what works by body type. The default flow is an editable-selection companion to a seated / lockdown, weave-pass, and scarf-hold game.

## Run and test

```sh
node --test tests/*.test.mjs
python3 -m http.server 8000 --directory docs
```

Visit http://localhost:8000/. Open once online before using offline. No account or cloud data sync; export a JSON backup before clearing browser data.

## Publish

In GitHub repository Settings → Pages choose **Deploy from a branch**, then **main** and **/docs**. The app is served directly from `docs/`. When updating, bump the service worker's cache version along with the app version. Pages serves the UI and bundled app only; profile and logs stay on the device.
