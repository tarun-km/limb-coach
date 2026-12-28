# LimbCoach

> Offline Indian-language training and home-practice coach for new upper-limb prosthesis and one-handed technique users.

Part of the **[Open-Source Arena](https://github.com/tarun-km/opensource-arena)**: free, open-source tools that help disabled people live independently. Read [why this exists](ABOUT.md).

Status: **MVP, not yet tested with users.** It runs, but no clinician, native-speaking translator or disabled user has
checked it. All lesson text and translations are drafts.

| Today | Lesson, right arm affected | Same lesson, Marathi, left arm affected | Mirror practice |
|---|---|---|---|
| ![Today screen with a progress ring and four practice items](docs/screenshots/03-today.png) | ![Lesson step with a drawn picture of a hook holding a sponge](docs/screenshots/05-lesson.png) | ![The same step in Marathi with picture and buttons flipped](docs/screenshots/06-lesson-marathi-left.png) | ![Mirror practice session showing two hands and a timer](docs/screenshots/09-mirror-session.png) |

## Run the MVP

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

```sh
git clone -b mvp-v1 https://github.com/tarun-km/limb-coach.git
cd limb-coach
npm start
```

Open <http://localhost:8080>. For made-up demo data, open <http://localhost:8080/?demo=1>.
You can also double-click `index.html`. Lessons work that way too, but offline saving on a phone needs a web address.

```sh
npm test               # logic, translations, pictures
npm run test:browser   # real screens in Chrome or Edge
npm run screenshots    # the same, and rewrites docs/screenshots
```

To use it on a phone, put the folder on any HTTPS web host. The camera and offline mode need HTTPS or localhost.

## What works, what is mock, what is not built

**Works**

- Setup by pictures: language, affected arm, artificial arm or not
- 9 lessons with 42 moving pictures: shirt, eating, bathing, opening a bottle, putting on the device, using the hook,
  using it as a helper, skin care, device care
- Pictures flip to your affected side, and the main button moves to your working hand
- "Could you do it?" after each lesson, and a daily plan that repeats what is still hard
- Mirror practice: asks if the clinic agreed, then reflects your good hand on camera so you see two, or shows drawn hands
- Practice locks again if you feel worse, and points to "When to get help"
- Printable A4 picture sheet, and a lesson as one picture to send on WhatsApp
- Daily reminder as a file for the phone's calendar
- English, Marathi, Hindi, Tamil and Bengali, with three text sizes
- Works offline after the first visit. The app is about 140 KB. No account, and nothing is sent anywhere

**Mock or draft**

- Demo data is an invented person. It never mixes with real practice
- Lesson text, warning signs and mirror steps are drafts awaiting a clinician: see [docs/REVIEW.md](docs/REVIEW.md)
- Marathi, Hindi, Tamil and Bengali are machine-assisted drafts
- Drawn pictures stand in for the real videos planned for version 1

**Not built yet**

- Filmed videos and recorded human voice. Reading aloud uses the phone's own voice, and many phones have none for Marathi
- Above-elbow devices, powered hands, children, people missing both hands
- An Android app for the Play Store

**Not tested**

- Real phones, real cameras, screen readers, or how it sounds
- Whether any of this helps anyone. No user testing has been done

## More screens

| Language | Which arm (Marathi) | Learn | Could you do it? | Before mirror practice |
|---|---|---|---|---|
| ![Language choice](docs/screenshots/01-language.png) | ![Choosing the affected arm by picture](docs/screenshots/02-side-marathi.png) | ![Lesson list with pictures](docs/screenshots/04-learn.png) | ![Three large answer buttons](docs/screenshots/07-could-you-do-it.png) | ![Session length and safety note](docs/screenshots/08-mirror.png) |

| When to get help (Hindi) | Settings, large text (Tamil) | Today (Bengali) | Shared picture (Hindi) | Printable sheet (Marathi) |
|---|---|---|---|---|
| ![Warning signs](docs/screenshots/10-get-help.png) | ![Settings](docs/screenshots/11-settings-large-tamil.png) | ![Today screen](docs/screenshots/12-today-bengali.png) | ![Bathing lesson as one tall picture](docs/screenshots/shared-lesson-hindi.png) | ![Picture sheet page](docs/screenshots/13-picture-sheet.png) |

The look follows RonDesignLab's [Veri health app case study](https://rondesignlab.com/cases/veri-healthcare-cgm-tracker-app):
warm white, near-black and lime, large rounded cards and a ring dial. All pictures and icons here are our own.

## How it is built

Plain HTML, CSS and JavaScript, with no packages. `strings.js` holds every word in all languages, `core.js` the logic,
`art.js` the pictures, `app.js` the screens and `sw.js` the offline cache. Raise the cache number in `sw.js` when you
change any of them. The thinking behind it is in [the problem](docs/mvp/01-problem.md),
[what exists](docs/mvp/02-landscape.md) and [the solution](docs/mvp/03-solution.md).

## At a glance

| Metric | Value |
|---|---|
| Problems solved | 3 |
| Highest priority | 80/125 |
| Average severity / reach / feasibility | 3.7 / 4.0 / 4.7 (out of 5) |
| How well existing tools cover it | 2.0/5 on average (lower = bigger gap) |
| People it serves | Upper-limb loss |
| India-specific problems | 1 of 3 |
| Estimated effort for v1 | M (1-3 months) |
| Problems backed by published sources | 2 of 3 (3 citations) |

## Who it is for

A recently amputated farm worker in rural Maharashtra who got a body-powered or basic device at a camp, speaks Marathi, and lives 150 km from the nearest OT

## The one job it must do flawlessly

Teach daily tasks and device care step by step with short videos and audio in the user's language, with no internet

## Version 1

- 30-60 second task videos (dressing, eating, wash, device care)
- Voice-over in Hindi, Marathi, Tamil, Bengali
- Mirror-therapy timer using the front camera flipped
- Daily practice plan with reminders
- Share-to-WhatsApp of lessons
- Printable picture sheet for clinics

**Deliberately not in v1:**

- Diagnosis or pain treatment advice
- Live tele-therapy
- Prosthesis control

## Usability bar (non-negotiable)

- Fully offline after one download
- Under 60 MB
- Picture-led, low literacy
- Clinician-reviewed content
- No account

## How we will know it works

Success is measured with real users, not demos:

- 8 of 10 new users complete a lesson unaided in 5 minutes
- 60 percent still practising after 4 weeks
- 3 clinics adopt the sheets

## Why people will use it

Their alternative is English YouTube or nothing; local-language short lessons they can replay at home.

## What exists today, and the gap

| Problem | Best existing solution | Covers it | What is still missing |
|---|---|---:|---|
| ULM-048 Mirror therapy has no easy home tools | Physical mirror box (₹300), YouTube videos in English | 2/5 | No local-language guided home protocol |
| ULM-080 Lack of prosthetic training and occupational therapy | English videos from prosthetic vendors and Amputee Coalition | 2/5 | No local-language offline training |
| ULM-088 User manuals and training in local languages | Vendor manuals in English | 2/5 | Local training |

We only build where a real gap remains. If you know a free, working solution we missed, please open an issue: we would rather point people to it than duplicate it.

## Problems this project solves

Each row is also an open issue you can pick up.

| ID | Problem | Group | Severity | Reach | Feasibility | Priority | Existing solution covers it | Verdict |
|---|---|---|---:|---:|---:|---:|---:|---|
| [ULM-048](docs/problems/ULM-048.md) | Mirror therapy has no easy home tools | Upper-limb loss | 4/5 | 4/5 | 5/5 | **80**/125 | 2/5 | Build |
| [ULM-080](docs/problems/ULM-080.md) | Lack of prosthetic training and occupational therapy | Upper-limb loss | 4/5 | 4/5 | 4/5 | **64**/125 | 2/5 | Build |
| [ULM-088](docs/problems/ULM-088.md) | User manuals and training in local languages | Upper-limb loss | 3/5 | 4/5 | 5/5 | **60**/125 | 2/5 | Build |

Scores are 1 to 5 and are researcher judgements, not measurements. Priority = severity x reach x feasibility (max 125).

## How it reaches people

Hospital OT departments, ALIMCO and BMVSS camps, NGOs, WhatsApp, Play Store

## Technical direction

Flutter or PWA with bundled video; open-licensed content with OT partners; Bhashini/AI4Bharat TTS for voice-over where recording is not possible

**Builds on or contributes to:**

- AI4Bharat Indic TTS
- Kolibri (offline content)

## Risks

Needs clinician partners to produce and sign off content; content liability; reach into remote areas

## Validate with

Prosthetic centre OTs, new amputees at BMVSS/ALIMCO camps

## Citations

1. <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5500638/>
2. <https://pubmed.ncbi.nlm.nih.gov/27256539/>
3. <https://www.mdpi.com/1424-8220/26/2/734>

Market context for assistive technology (prices, market sizes, WHO access figures) is in the hub: [market-context.md](https://github.com/tarun-km/opensource-arena/blob/main/research/market-context.md).

## Contributing

Everyone is welcome: fork this repo, create your own branch, and send a pull request. I am open to changes to anything here, including the scope and the design, as long as it serves the people this is for. If you live with the disability this project serves, your feedback matters most. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Disclaimer

This project is an early MVP that has not been tested with users. The problem statements were researched with AI-assisted web research; unsourced entries and verdicts about existing tools are researcher judgement and may be wrong. It is not a medical device or an emergency service, and nothing here should be relied on for health or safety until it has been tested with real users and qualified professionals. Product names mentioned belong to their owners. Full disclaimer: [ABOUT.md](ABOUT.md#disclaimer-these-projects-belong-to-everyone).

## Licence

[MIT](LICENSE). Free for everyone, forever.
