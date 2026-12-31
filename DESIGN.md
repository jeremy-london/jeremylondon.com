# Jeremy London · 2027

The homepage opens on an original alpine poster. The ridge uses [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) with U.S. Geological Survey 3DEP elevation data. The offline render looks south over Winter Park, Colorado, using Terrarium zoom 14 tiles x 3375–3380 and y 6208–6213. Relief is exaggerated. The painted runs, forest, cabins and rider are illustrative. Parsenn Bowl, Lunch Rock and the bends of Village Way reference the [Winter Park trail map](https://www.winterparkresort.com/-/media/winter-park/winter/wpr-winter-uphill-map.pdf?rev=708785e4016143edad4ba7037d42fe7b). Never use this illustration for navigation.

Each season has three WebP sizes. The build produces an intermediate 2048px panorama for standard-density laptop screens. Keep the preload and CSS media queries in sync. Auto uses Denver’s month once per tab session, with seasons beginning in March, June, September and December. Day and night follow estimated sunrise and sunset at Denver coordinates, calculated in the browser with [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Explicit season and theme choices persist in local storage. Scrolling follows a rider down Village Way and zooms into London Village. The next scene is an interactive carousel of model lab cartridges.

## Visual direction

- Locally hosted Anton display type and white Inter lettering over charcoal, with orange accents and an optional light theme on interior pages.
- The shops link to writing, photography, the model lab and the about page. The daytime wine shop becomes a playable six-string stage after dark.
- Motion stays active independently of device preferences. The keyboard skip link jumps to the cartridge shelf.
- Navigation, identity and links remain usable without WebGL.

## Lab and reading

Three linked lessons use simulated snowboard and resort data. Morning Rush trains logistic regression and scores a staffing decision on unseen days. Glide Lab compares linear and quadratic fits with a bad sensor reading. First Chair evaluates a weekly baseline and a trend model using rolling forecast origins.

A shelf of illustrated cartridges opens guided browser exercises. The vision projects compare 32 × 32 image grids. The sound studio compares frequency bands, tone and duration. Both cluster similar samples within each class locally and forget samples on page exit. Paper and finger directions steer Comet Trail after two consistent predictions. Eye gaze is a close-up image comparison and needs careful alignment.

The writing archive maps filtered posts to a continuous mountain trail. Each numbered stop opens a post in the current sort order. The camera moves in either direction while only the post index wraps. A small, cached mesh projects the visible slopes onto a canvas and stops rendering when idle or out of view. Readers can change type size or use focus mode. Native cross-document view transitions preserve ordinary page navigation.

The camera studio loads self-hosted MediaPipe models on demand. Visitors can teach two pose classes, see a short movement forecast, or classify a camera frame or local image. Frames and examples remain in browser memory. The latent predictor is a small JEPA-inspired experiment using a fixed projection and an online linear predictor.

The browser training experiment fits a small neural network to editable, synthetic samples. Its rotatable perspective plot shows predicted probabilities. Training and validation scores are separate. A fixed ONNX graph performs forward propagation, gradient calculation and weight updates via ONNX Runtime Web with WebGPU when available, CPU WASM as the first fallback and JavaScript as the final fallback. The Ricoh example simulates motion blur at constant speed.

The text and wine projects load [Blink-8M-int8](https://huggingface.co/minishlab/blink-8M-int8) locally on demand. Text classification learns a linear head and an optional diagonal adapter on Blink or a locally quantized [Potion base 2M](https://huggingface.co/minishlab/potion-base-2M) table. Switchboard routes text to three local tools. Next token demonstrates a small causal attention model. The motion lesson compares the pose predictor with copying the last embedding on a simulated orbit. Wine matching compares cosine similarity with six fictional notes.

The text tool extracts explicit links, email addresses, ISO dates and open TODOs locally. It offers an optional read-only WebMCP tool where the browser supports registration.

Articles include section navigation, reading progress, copy-link feedback and related writing. The mobile section menu uses a native disclosure.

## WebMCP

On supported secure pages, start with `get_site_directory`, `list_experiments`, `get_site_preferences` or `search_blog_posts`. These read public metadata and appearance settings. Pass a returned ID to `open_experiment` or `open_blog_post` to navigate. For example, `open_site_page` accepts `{"page":"village"}` and `open_experiment` accepts `{"id":"finger"}`. Opening a new page can discard unsaved samples.

The `set_site_theme` and `set_site_season` tools share the menu’s preference handlers. Each accepts `auto` to restore its default. No tool activates the camera, microphone, playback or model training. On the extraction page, `extract_note_fields` processes only the text passed to it.

## Reference review

These references informed the direction. The site uses original artwork and its own content.

| Reference | Takeaway |
| --- | --- |
| [2Advanced](https://2advanced.com/) | A strong art direction can make a technical experience feel like a place. |
| [Logartis](https://logartis.info/) | Illustration and development can share one personal visual language. Its optional sound entry is more elaborate than this site needs. |
| [Wodniack](https://wodniack.dev/) | A recognizable visual identity can coexist with a concrete work index. |
| [Joe Coleman](https://getcoleman.com/) | Give the work itself room to establish the author's voice. |
| [Anime.js](https://animejs.com/) | Coordinate motion around interaction and scrolling. Native animation covers the effects used here. |
| [Dennis Ritchie](https://www.nokia.com/bell-labs/about/dennis-m-ritchie/) | A direct personal archive can communicate lasting technical credibility. |
| [HeydonWorks](https://heydonworks.com/) | Accessibility and user trust belong in the visible design decisions. |
| [Josh Comeau](https://www.joshwcomeau.com/) | Explain technical ideas through approachable, interactive examples. |
| [Bartosz Ciechanowski](https://ciechanow.ski/) | Let readers manipulate the model behind an explanation. |
| [Neal.fun](https://neal.fun/) | A single playful interaction can make an experiment memorable. |
| [Bruno Simon](https://bruno-simon.com/) | Give visitors agency in a spatial environment while retaining usable controls. |
| [Kim Jong-un Looking at Things](https://kimjongunlookingatthings.tumblr.com/) | A simple recurring visual premise can create a recognizable identity. |
| [Motherfucking Website](https://motherfuckingwebsite.com/) | Keep content legible and responsive, and control page weight. |
| [Lynn Fisher’s archive](https://lynnandtonic.com/archive/) | Preserve a personal history of design work. |
| [Robyn Choi](https://old.robynchoi.me/) | Pair concrete project descriptions with direct links to the work. |
| [Functional Websites](https://www.functionalwebsites.com/) | Use simple visual explanations to make a practical point. |
| [Kodar Labs](https://labs.kodar.ninja/) | Organize experiments so visitors can discover a specific tool. |
| [Kitchen Soap](https://www.kitchensoap.com/) | Technical essays benefit from clear topic navigation and dates. |
| [No Idea Blog](https://www.noidea.dog/) | Connect projects to the writing and source that explain them. |
| [Charity Majors](https://charity.wtf/) | Keep the author's technical voice prominent. |
| [Julia Evans](https://jvns.ca/) | Offer both recent posts and a browsable topic archive. |
| [Zach Holman](https://zachholman.com/) | A concise personal introduction makes a long writing archive easier to enter. |
| [Dan Luu](https://danluu.com/) | Dates and titles support efficient scanning. |
| [Kalzumeus](https://www.kalzumeus.com/) | Describe a personal point of view and surface selected writing. |
| [Staff Engineer](https://staffeng.com/) | Separate practical guides from experience-based stories. |

## Additional references

| Reference | Takeaway |
| --- | --- |
| [Bret Victor](https://worrydream.com/) | Give the site a clear personal thesis and make ideas manipulable. |
| [Lué Studio](https://lue.studio/) | A consistent visual system can carry a studio identity. |
| [Elle’s homepage](https://ellesho.me/) | Keep a personal homepage recognizable as a place of its own. |
| [Stefan Fisk](https://stefanfisk.com/) | Keep contact information direct. |
| [Steve Hoang](https://stevehoang.com/) | The reference could not be reviewed through the text browser. |
| [Adrian Valera](https://www.adrianvalera.com/) | Introduce the engineering role in clear language. |
| [PersonalSit.es](https://personalsit.es/) | Explore many distinct personal voices. |
| [Acko](https://acko.net/) | Make room for mathematical and design experiments. |
| [Vladimir Slepnev](https://vladimirslepnev.me/) | Let demos and writing coexist in a personal collection. |
| [Viszen](https://viszen.tech/) | Use memorable phrasing for concrete services. |
| [Aahana Bobade](https://aahanabobade-portfolio.vercel.app/) | The portfolio required a visual browser to inspect. |
| [Peter Oravec](https://peteroravec.com/) | Spatial exploration can make the portfolio itself a technical demonstration. |
| [Sajid](https://iamsajid.com/) | Showcase small useful tools alongside the portfolio. |
| [Halid](https://halid.dev/) | The reference required a visual browser to inspect. |
| [Toni Video](https://tonivideo.com/) | Keep work and contact paths clear around visual media. |
| [Infinite Imaginations](https://oninross.github.io/infinite-imaginations/#/hello/) | The interactive experience was unavailable to the text browser. |
| [Daniel](https://ddaniel.dev/) | An optional terminal introduction can have a skip control. |
| [Mads Hougesen](https://mhouge.dk/) | Introduce the person and their current work plainly. |
| [Long Nguyen](https://long-nguyen.dev/) | Lead selected work with concrete project names. |
| [Madhav Panchhiwala](https://www.madhavpanchhi.dev/) | Express the connection between design and engineering. |
| [Bazzooka résumé](https://resume-git-master-bazzooka.vercel.app/) | The deployment was unavailable to the text browser. |
| [Ignacio Figueroa](https://ignaciofigueroa.dev/en) | Keep navigation and professional links easy to find. |
| [My Dev Notes](https://mydevnotes-chi.vercel.app/) | The deployment was unavailable to the text browser. |
| [Sheldon Codling](https://www.sheldonc.ca/) | Separate projects, skills and contact information. |
| [LFO Industries](https://www.lfo-industries.com/) | The reference was unavailable to the text browser. |
| [Ariane Bouchard](https://arianebouchard.ca/) | Present visual work and professional experience together. |
| [Javier Morales](https://www.javiermorales.dev/) | Give open source and writing their own navigation paths. |
| [Adrien Lamy](https://adrienlamy.fr/) | The reference required a visual browser to inspect. |
| [JMS](https://jms.dev/) | The reference was unavailable to the text browser. |
| [A Single Div](https://a.singlediv.com/) | Small, constrained visual experiments can be delightful. |
| [Ashish Gogula](https://www.ashishgogula.in/) | Give AI engineering a visible place in the portfolio. |
| [Unity Is Power](https://unityispower.io/) | The reference required a visual browser to inspect. |
| [Cryoarchive](https://cryoarchive.systems/) | An immersive visual premise can carry a separate experiment. |
| [Berkshire Hathaway](https://berkshirehathaway.com/) | Direct, durable navigation has value. |
| [Hackerman](https://hackerman.nu/) | The legacy frames were not available in the text browser. |
| [Khanux](https://khanux.com/) | The reference was unavailable to the text browser. |
| [Lando Norris](https://landonorris.com/) | A strong personal identity can span editorial and media sections. |

## Measuring the journey

Use ordered events in Umami funnels on jeremylondon.com. Check the referring path when comparing entry points.

- Profile discovery follows `profile-explore` → `profile-open`. For inquiries use `contact-view` → `contact-start` → `contact-success`. Start fires on the first edit and success requires a confirmed submission.
- Village discovery follows `village-enter` → `village-open`.
- Project discovery follows `lab-open` → `lab-view` → `lab-engage`. For instrumented training runs follow `lab-start` → `lab-complete`, and compare `lab-error` separately. Group by project and compare source on open or engine when reported. A finished run says nothing about accuracy.
- Reading follows `article-open` → `article-view` → `article-end`. Seeing the last element is only a proxy for reading.

In Umami, create one funnel report per sequence with Event steps in the listed order. For visitors arriving directly, start at the view event. Compare the same date range and segment by device and referrer. Open events identify the clicked surface. View events group the immediately referring section or site into a short source label. Direct includes missing referrers. Use the acquisition report for the original traffic source. A visitor can explore multiple projects in a session, so check project properties before attributing completion to one lesson.

- Local checkpoints follow `lab-view` → `lab-engage` → `lab-save` → `lab-reopen`. Download clicks trigger `lab-export`. Only the lesson ID is sent.
- Village visits follow `village-enter` → `passport-open` → `passport-visit`. A visit records the destination, never the stamps already collected. Use `season-event` for seasonal links.
- Compare `article-view` → `article-end` → `offline-save` against lab saves by section. The offline event only fires after a successful cache write.

The tracker runs in production, respects Do Not Track and excludes searches and fragments. Never attach inputs, samples, sensor data, filenames, predictions or message text to analytics.
