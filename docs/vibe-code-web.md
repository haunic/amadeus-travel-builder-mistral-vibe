# Amadeus Travel Builder skills in Vibe Code Web: step-by-step guide

**Goal:** when you ask Vibe Code Web to build a travel app, it knows the Amadeus Travel
Builder APIs (flights, activities, airports, cities, airlines).

**Time:** about 15 minutes. **Tools:** a web browser only, no terminal.

---

## What you will end up with

| Where | What | Who changes it |
|---|---|---|
| github.com/haunic/amadeus-travel-builder-mistral-vibe (this repository) | The skills, packaged for Vibe | **Nobody. You never touch it.** Vibe only downloads a copy. |
| **Your own** GitHub repository (created in Part A) | A copy of the skills in the folder `.vibe/plugins/amadeus-travel-builder/` | You, through a pull request that Vibe opens |
| Vibe Code Web | A project linked to your repository | You |

Why your own repository? Vibe Code Web runs in a cloud sandbox and only sees the GitHub
repository linked to your project. It reads skills from the `.vibe/plugins/` folder of
that repository. There is no other place to put them.

When Part C is done, your repository contains exactly this:

```text
my-travel-app/                         <- your repository
├── README.md
└── .vibe/
    └── plugins/
        └── amadeus-travel-builder/
            ├── plugin.json            <- tells Vibe "this is a plugin"
            ├── .claude-plugin/
            ├── README.md
            ├── LICENSE
            ├── icon.png
            └── skills/
                ├── activity-search/      (SKILL.md + references/)
                ├── airline-code-lookup/  (SKILL.md)
                ├── airport-city-search/  (SKILL.md)
                ├── city-search/          (SKILL.md)
                ├── flight-search/        (SKILL.md + references/)
                └── nearest-airports/     (SKILL.md)
```

You don't create any of these files by hand. Vibe copies them in Part C.

---

## Part A: create your own repository (GitHub, 2 min)

Skip Part A if you already have a repository where you want to build the travel app.

1. Go to **https://github.com/new**.
2. **Owner:** your own account.
3. **Repository name:** `my-travel-app` (or any name you like).
4. Select **Private**.
5. Tick **Add a README file**. This matters: Vibe needs a repository that already has a
   `main` branch, and an empty repository has none.
6. Click **Create repository**.

## Part B: create a Vibe Code Web project (Mistral, 3 min)

1. Open Mistral Vibe in your browser and click the **Code** tab.
2. In the left sidebar, click the **+** button at the top of the **Projects** list.
3. **First time only:** GitHub asks you to install the **Mistral GitHub App**.
   - Choose your GitHub account.
   - Choose **Only select repositories**, then pick `my-travel-app`.
   - Click **Install**, then **Authorize**.
4. Back in Vibe, select `my-travel-app`, then click **Continue**.
5. **Project name:** `My travel app`. Click **Create Project**.

If `my-travel-app` doesn't appear in the list, go to
**https://github.com/settings/installations**, click **Configure** next to the Mistral
app, add `my-travel-app` under **Repository access**, click **Save**, then go back to step 2.

## Part C: add the skills to your repository (Vibe session, 5 min)

1. In the sidebar, click your project **My travel app**.
2. Click **+ New session**. If it asks for a branch, keep **main**.
3. Copy **all** of the text below, paste it into the prompt box, and send it.

```text
Add the Amadeus Travel Builder plugin to this repository so Vibe loads it in future sessions.

1. Download https://github.com/haunic/amadeus-travel-builder-mistral-vibe
   (branch main; a shallow download is fine).
2. Copy the folder plugins/amadeus-travel-builder from it, unchanged, to
   .vibe/plugins/amadeus-travel-builder/ at the root of this repository.
   Do not edit, rename, translate or rewrite any file, and leave nothing out:
   plugin.json, .claude-plugin/, skills/ (with every references/ folder), README.md,
   LICENSE and icon.png must all be there.
3. Check that .vibe/plugins/amadeus-travel-builder/plugin.json exists and that there are
   exactly 6 files matching skills/*/SKILL.md. Show me the list of files you copied.
4. Do not add any API key, .env file or secret.
5. The repository you download from is read-only for this task: do not fork it,
   commit to it, push to it or open anything on it. All changes go into THIS
   project's repository.
6. Commit on a new branch named add-amadeus-travel-builder with the message
   "Add Amadeus Travel Builder plugin for Vibe", push it, and open a pull request.
   Change nothing else in the repository.
```

4. Wait until the session shows a **Pull request** link (usually 1 to 3 minutes).

## Part D: merge the pull request (GitHub, 2 min)

1. Click the **Pull request** link in the Vibe session. It opens on GitHub.
2. Check the address bar: it must say **github.com/YOUR-NAME/my-travel-app/pull/...**.
   If it says `haunic/amadeus-travel-builder-mistral-vibe` or `AmadeusITGroup`, stop: don't merge anything, and close the session.
3. Click the **Files changed** tab. Every file path must start with
   `.vibe/plugins/amadeus-travel-builder/`. There should be exactly 17 files.
4. Click the **Conversation** tab, then **Merge pull request**, then **Confirm merge**.

## Part E: check that Vibe sees the skills (Vibe, 2 min)

Vibe reads skills only when a session starts, so use a **new** session.

1. Click **My travel app** in the sidebar, then **+ New session** (branch: **main**).
2. Paste and send:

```text
Do not read, open or search any file for this question.
List the skills in your available skill list whose names start with
"amadeus-travel-builder:". If there are none, say "none".
```

| Vibe's answer | Meaning | What to do |
|---|---|---|
| Lists 6 names, and the session shows **no** file reads or commands | **It works** | Go to Part F |
| Says "none" | Not loaded | Go to "If Part E fails" |
| Opens or reads files to answer | Doesn't prove anything | Go to "If Part E fails" |

The 6 expected names: `amadeus-travel-builder:activity-search`,
`amadeus-travel-builder:airline-code-lookup`, `amadeus-travel-builder:airport-city-search`,
`amadeus-travel-builder:city-search`, `amadeus-travel-builder:flight-search`,
`amadeus-travel-builder:nearest-airports`.

## Part F: use it

Start a **+ New session** for each feature and describe what you want. Example:

```text
Build a round-trip flight comparison web page using the Amadeus Travel Builder APIs.
Read AMADEUS_API_KEY and AMADEUS_GATEWAY_URL from environment variables.
Open a pull request when done.
```

**Your Amadeus API key:**
- Get one here: https://eu1.ironcladapp.com/public-launch/6aaa463f6f95614fe0f6db9d
- **Never** paste it into Vibe or commit it to the repository.
- Add it only where your app runs (e.g. your hosting provider's environment variables),
  under the name `AMADEUS_API_KEY`.

---

## If Part E fails

**Option 1: move the skills to the project skills folder.** Vibe also reads `.agents/skills/`.
In a **+ New session**, paste:

```text
Move each folder .vibe/plugins/amadeus-travel-builder/skills/<name>/ unchanged to
.agents/skills/<name>/ (keep every references/ folder), then delete
.vibe/plugins/amadeus-travel-builder/. Commit on a new branch, push and open a pull request.
Do not touch any repository other than this project's.
```

Merge it (Part D), then repeat Part E, this time looking for names **without** the prefix:
`activity-search`, `airline-code-lookup`, `airport-city-search`, `city-search`,
`flight-search`, `nearest-airports`.

**Option 2: add the skills in Mistral's Skills page (last resort).** Mistral documents
this for Vibe Work. Its docs don't say whether Vibe Code sessions use these skills.
Repeat for each of the 6 skills:

1. Open the GitHub page of the skill's `SKILL.md`, e.g.
   https://github.com/haunic/amadeus-travel-builder-mistral-vibe/blob/main/plugins/amadeus-travel-builder/skills/flight-search/SKILL.md
   (replace `flight-search` with each skill name).
2. In Mistral Vibe, open the sidebar, click **Context**, then **Skills**, then **New Skill**.
3. **Title:** the skill name, e.g. `flight-search`.
4. **Description:** copy the text after `description:` at the top of the `SKILL.md`.
5. **SKILL.md:** copy the whole `SKILL.md` content.
6. Only for `flight-search` and `activity-search`: attach every file from that skill's
   `references/` folder. Download each one from GitHub with the **Download raw file** button.
7. Click **Create Skill**.

Then repeat Part E.

---

## Facts and limits

- Your project only gets updates when you re-run Part C and Part D.
- Vibe Code Web can't store secrets yet, so the agent can't call the live Amadeus API
  during a session. It writes the code; you run it with your key.
- The Mistral button names in Parts B and C come from Mistral's documentation
  (docs.mistral.ai/vibe/code/web). If a label differs slightly on your screen, look for the
  closest match.
