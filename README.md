# Chaotic Pendulum (`chaos-pendulum`)

A tactile, full-screen CNC metal double pendulum desk sculpture for phones, tablets, and desktop browsers. Grab the outer blade, brass bearing joint, or counterweight to position or catch the pendulum mid-flight, or flick and release to watch deterministic chaos unfold with brushed chamfer highlights and subtle ball-bearing spin audio.

- **Zero clutter & zero computer trail lines**: No neon trajectory lines, parameter sliders, formulas, or mode buttons on the stage. The top bar gently fades away while you watch or play; tap empty background space (or press `Tab`, `Esc`, or `?`) anytime to bring it back.
- **Real-photo optical desk backdrop & framing lock (`v002`)**: Import, drag-and-drop, or paste a photo of your own desk in **?** — the brushed CNC aluminum arms, brass bearings, and walnut plinth reflect your room’s ambient light and cast seamless contact and cutout-blade shadows directly onto the photo. Align position, scale, and depth-of-field blur in Framing mode, then lock to grab and flick the arms right on your desk.
- **Desktop shortcuts**: Press `1`–`3` or `Enter` to launch distinct chaotic spins, `Space` or `R` to rest the pendulum, `M` to toggle bearing audio, `?` for Help, and `Ctrl+S` / `⌘S` to download the standalone offline HTML file.
- **100% offline & private**: Zero external runtime CDNs, 3D models, images, or audio files. Only your language, sound preferences, and optional local backdrop photo (`IndexedDB`) are stored locally on your device.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/chaos-pendulum/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If you are actively holding the pendulum, reopen the app after finishing. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

To keep a version, download its offline HTML before updating. The saved file stays on that version even when connected to the internet. Keep the old file and download a new copy after updating the website.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. Download it again for updates.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen. Launch once online to cache the app.

Automatic uses the browser’s primary language or English if unsupported. Choose from 18 languages. Only language and bearing-sound preferences are saved locally.

## Version history

Open Help (?) and expand **Version history** while online. The three most recent older releases appear first. Choose **Open** to try a fixed version in a separate tab or **Download** to keep its standalone HTML. Each release has separate preferences. Your current tab and installed version stay in place.

On an authorized release, `node tools/publish.mjs` archives the previous published build and keeps the preview number. Verify the previous deployment first. To backfill a reviewed release, run `node tools/history.mjs <full-commit-id>` with its confirmed Git ID on the history of `origin/main`. Check the resulting `history/index.json`, matching HTML, license and isolated storage. Exclude unsafe versions in `tools/blocked-versions.json` and remove their files and index entries.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). Fill all 18 localized display names in `tools/directory-names.json` before publishing.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Product Story](docs/PRODUCT-STORY.md)
