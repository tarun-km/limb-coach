# LimbCoach

> Offline Indian-language training and home-practice coach for new upper-limb prosthesis and one-handed technique users.

Part of the **[Open-Source Arena](https://github.com/tarun-km/opensource-arena)**: free, open-source tools that help disabled people live independently. Read [why this exists](ABOUT.md).

Status: **Build**: a real gap remains, and this project designs and builds the answer.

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

This project is at the research and design stage. The problem statements were researched with AI-assisted web research; unsourced entries and verdicts about existing tools are researcher judgement and may be wrong. It is not a medical device or an emergency service, and nothing here should be relied on for health or safety until it has been tested with real users and qualified professionals. Product names mentioned belong to their owners. Full disclaimer: [ABOUT.md](ABOUT.md#disclaimer-these-projects-belong-to-everyone).

## Licence

[MIT](LICENSE). Free for everyone, forever.
