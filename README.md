# বাংলার সভ্যতা · Civilizations of Bengal

An interactive 3D time-travel website through 2,500 years of civilizations on the land that is now Bangladesh. Watch time flow across a 3D relief map of Bangladesh, then step into any era and explore it in first person: walk the streets, talk to people and discover history.

বাংলাদেশের মাটিতে আড়াই হাজার বছরে গড়ে ওঠা সভ্যতাগুলোর ত্রিমাত্রিক সময়-ভ্রমণ। মানচিত্রে টাইমলাইন চালিয়ে দেখুন, তারপর যেকোনো যুগে ক্লিক করে সেই সময়ের নগরে প্রথম-পুরুষ দৃষ্টিতে হেঁটে বেড়ান।

## The nine eras / নয়টি যুগ

| # | Era | Year | Explore |
|---|-----|------|---------|
| 1 | উয়ারী-বটেশ্বর · Wari-Bateshwar | c. 450 BCE | Earthen rampart & moat, the 2,500-year-old road, bead workshops, river port |
| 2 | পুণ্ড্রনগর · Pundranagara (Mahasthangarh) | 3rd c. BCE | Brick citadel on a mound, Brahmi inscription, granary, stupa, Karatoya river |
| 3 | সোমপুর মহাবিহার · Somapura Mahavihara | c. 800 CE | Climb the three-tier cruciform temple, monks’ cells, terracotta plaques |
| 4 | খলিফাতাবাদ · Khalifatabad | 15th c. | Walk inside the Sixty Dome Mosque (60 pillars, 77 domes), Ghora Dighi |
| 5 | জাহাঙ্গীরনগর · Mughal Dhaka | 1610–1757 | Lalbagh Fort, Pari Bibi’s tomb, fountains, muslin weavers, elephant, Buriganga |
| 6 | ঔপনিবেশিক ঢাকা · Colonial Dhaka | c. 1905 | Climb Ahsan Manzil’s grand stair, Buckland Bund, steamer, palanquins, carriages |
| 7 | ভাষা আন্দোলন · Language Movement | 1952 | Dawn Prabhat Feri to the Shaheed Minar, alpona, banners, flowers piling up |
| 8 | মুক্তিযুদ্ধ ও স্বাধীনতা · Liberation | 1971 | National Martyrs’ Memorial on Victory Day, flags, mass graves |
| 9 | আধুনিক ঢাকা · Modern Dhaka | Today | Parliament House (Louis Kahn), metro rail, rickshaw traffic, cricket |

Each world has six or seven golden discovery markers with historical facts, people you can talk to, animals, vehicles, procedural ambient sound and a minimap.

## Controls / নিয়ন্ত্রণ

| Desktop | Mobile |
|---------|--------|
| `W A S D` / arrow keys: walk · `Shift`: run | Left joystick: walk · Run button |
| Mouse (click to capture) or drag: look | Drag on the right side: look |
| `E` / `F` / `Enter`: talk to people, read markers | Tap the on-screen prompt |
| `Space`: jump / skip the intro flight · `M`: area map · `H`: help · `Esc`: menu | Jump button |

On the timeline: `←` `→` change era, `Space` play/pause, `Enter` enter the selected era. Use বাংলা/EN to switch language.

## Run locally

```bash
npm install
npm run dev      # opens http://localhost:5173/dev.html (live source)
npm run site     # production build, copied to index.html + assets/ at the repo root
```

`dev.html` is the source entry. The root `index.html` and `assets/` are the built site, committed so that GitHub Pages can serve it straight from the branch. After changing code, run `npm run site` and commit the result.

Deep links: `#<id>` (e.g. `#pala`, `#modern`), or `?world=<id>` to jump straight into a world. Era ids: `wari`, `pundra`, `pala`, `sultanate`, `mughal`, `colonial`, `language`, `liberation`, `modern`.

## Deploy

Live site: https://real11real.github.io/Civilization-Tour-Bangladesh/

GitHub Pages is set to **Deploy from a branch** (root folder), so every push that includes a fresh `npm run site` build updates the site. `.nojekyll` makes Pages serve the files as they are.

If you switch **Settings → Pages → Source** to **GitHub Actions** instead, `.github/workflows/deploy.yml` builds from source on every push to `main` (or when run manually from the Actions tab), and the committed build is no longer needed.

## How it is built

- **Three.js (WebGL)**: everything is procedural. There are no 3D model, texture or audio files. Brick, terracotta, thatch, marble and concrete textures are drawn on canvases and applied with a world-space triplanar shader with bump mapping.
- **GSAP**: intro, timeline, camera dives, HUD and panel motion.
- **Engine**: geometry batching (few draw calls), instanced NPC crowd with animated limbs and era clothing, instanced animals and vehicles, 2.5D collision with walkable stairs and terraces, sky/cloud and water shaders, bloom and colour grade, adaptive resolution and quality presets.
- **Audio**: WebAudio synthesis (tanpura drone, koel and bird calls, river water, crowd murmur, temple bells, rickshaw bells, steamer horn, footsteps).
- **Map data**: Natural Earth via `world-atlas` (`npm run geo` regenerates `src/data/geo.json`).

## A note on accuracy

The worlds are artistic reconstructions based on archaeology and history, not exact models. Sizes and distances are compressed for play, and conversations are imagined. The text on the discovery panels is drawn from published sources such as Banglapedia, UNESCO and the Department of Archaeology of Bangladesh.
