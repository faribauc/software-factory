# Set up the `factory` label trigger

Optional, and T3 Code only: it uses T3's webhook scheduled tasks. Once set up,
adding the exact label `factory` to an open issue starts one `sf-build` thread
for that issue, a couple of minutes later, which first makes the checks in
[label-trigger.md](label-trigger.md).

## Before you enable it

- **T3 Connect** is linked on the machine that will run the builds, so GitHub
  can reach the webhook URL. Without it, only that machine can call the URL.
  `t3 connect status` shows it.
- **The machine is online**, with T3 Code running, to receive deliveries.
- **T3 lets you run scheduled tasks.** Otherwise `schedule_task` returns no
  webhook URL.
- **You have admin access to the repository**, to manage its webhooks, and
  `gh` is signed in with it.
- **Manual `/sf-build` runs work there**: the repository is a T3 project on that
  machine, with the skills installed.

Every issue that gets the label starts its own build, whatever order the issues
were meant to be built in. Pause the trigger before filing a batch of accepted
issues, as `sf-saas`, `sf-mobile` and `sf-desktop` do.

## Enable it for one repository

One repository has one task and one webhook. Replace `<owner>/<repo>` everywhere
with the name GitHub reports, in the same case
(`gh repo view --json nameWithOwner`).

Steps 1, 3, 5 and 6 change something hosted, or open a public URL that starts
agents. Ask once, before step 1, with the question tool as PRINCIPLES.md says:
those steps as one numbered list, each with the exact command or tool call
below and its real values, the secret and the webhook URL's token masked. Name
a value an earlier step produces (the task's id, the URL file) as that. The
yes covers the list as shown: a retry, a step that failed or one that differs
needs a new question.

1. **Link T3 Connect**, if it isn't linked. It covers the whole
   machine, not one repository: devices signed in to the account can reach it,
   and the URL of every webhook task on it becomes public. The user signs in.
   `t3 connect unlink` undoes it.

   ```bash
   t3 connect
   ```

2. **Get the secret.** The user makes one long random value, for example with
   `openssl rand -hex 32` in their own terminal, and enters the same value in two
   `request_secret` cards: a default one, whose `secretRef` goes in step 3, and
   one with `delivery: "file"`, whose file goes in step 5. Never ask for it in
   chat or print it.
3. **Create the task**, paused, with `schedule_task`: the
   repository's T3 project in `projectId`, `bindToCurrentThread: false` for a new
   thread per run, `enabled: false`, and the schedule and prompt below. The
   webhook URL holds a token, so treat it as a secret: put it in a private file
   with `request_secret` and `delivery: "file"`, passing the `webhookUrl` the
   call returned as `value`. If it returned none, leave `value` out, and the
   user pastes the URL from T3's Scheduled tasks settings into the card.
4. **Check the task in T3's Scheduled tasks settings.** `schedule_task` can't
   set these, so the user does:
   - **Model:** the one set here opens the session. Any model may, as `sf-ship`
     step 2 says.
   - **Workspace:** a new worktree for each run.
   - **Access:** what a manual `/sf-build` has in this project.
5. **Add the webhook on GitHub.** It sends issue events only, as
   JSON, signed with the same secret. Note the id it prints.

   ```bash
   jq -n --rawfile url "<url file>" --rawfile secret "<secret file>" '{
     name: "web", active: true, events: ["issues"],
     config: {url: ($url | rtrimstr("\n")), content_type: "json",
              insecure_ssl: "0", secret: ($secret | rtrimstr("\n"))}
   }' | gh api repos/<owner>/<repo>/hooks --method POST --input - --jq .id
   ```

6. **Turn the task on**, once the user says step 4 is done: `schedule_task`
   with its `scheduledTaskId`
   and `enabled: true`.

### Trigger settings

The `schedule` to pass. Every filter must match.

```json
{
  "type": "webhook",
  "signature": {
    "header": "x-hub-signature-256",
    "prefix": "sha256=",
    "encoding": "hex",
    "secretRef": "<from request_secret>"
  },
  "filters": [
    { "path": "headers.x-github-event", "op": "equals", "value": "issues" },
    { "path": "body.action", "op": "equals", "value": "labeled" },
    { "path": "body.label.name", "op": "equals", "value": "factory" },
    { "path": "body.repository.full_name", "op": "equals", "value": "<owner>/<repo>" },
    { "path": "body.issue.state", "op": "equals", "value": "open" },
    { "path": "body.issue.labels[].name", "op": "notEquals", "value": "factory:building" }
  ],
  "dedupe": {
    "replayKey": "{{headers.x-github-delivery}}",
    "coalesceKey": "{{body.repository.full_name}}#{{body.issue.number}}"
  }
}
```

- The signature is an HMAC-SHA256 of the raw body, so only a sender with the
  secret can start a run.
- `[]` looks at every item, and `notEquals` passes only when no item matches:
  one `factory:building` label is enough to block the run.
- The replay key runs a delivery once in 7 days. The coalescing key joins
  deliveries for one issue that arrive close together (120 seconds by default)
  into one run, which starts when that window closes.

### Prompt

Fixed text. The issue number is the only value taken from the request: titles,
bodies, label text and logins are written by others and never go in it. Keep it
that way if you change the wording.

```text
/sf-build <owner>/<repo>#{{body.issue.number}}

The label trigger started this run. Before anything else, make the checks under
"What a label-started run checks first" in references/label-trigger.md of the
sf-build skill, in order.
If a check fails, stop, give the reason in your final message, and change
nothing on GitHub or in the repository.
```

T3 puts the number in the thread between `<webhook-data-…>` tags, with a line
saying the text is untrusted; check 1 in `label-trigger.md` reads it from
there.

When the task's provider is Codex, start it with `$sf-build` instead of
`/sf-build`.

## Pause it

`schedule_task` with the task's `scheduledTaskId` and `enabled: false`;
`enabled: true` resumes it (ask first). Don't count on a label
added while it was paused: start those issues by hand.

## Remove it

Ask first, in one question for both. Find the task's id with
`list_scheduled_tasks`. The webhook to delete is the one whose id was noted in
step 5 above; use this lookup only to confirm it. If that id is lost and more
than one webhook matches, stop and ask the user which one.

```bash
gh api repos/<owner>/<repo>/hooks --jq '.[] | {id, events, host: (.config.url | split("/")[2])}'
```

Delete the webhook, then the task with `delete_scheduled_task`:

```bash
gh api repos/<owner>/<repo>/hooks/<id> --method DELETE
```

Leave T3 Connect linked if anything else uses it.

## Retry an issue whose build stopped

1. Read the thread's final message and settle what stopped it: accept a spec
   with `sf-spec`, or finish or close the open PR. If accepting the spec added
   the `factory` label to an issue that didn't have it, while the trigger was
   enabled and the issue had no `factory:building` label, that event is the
   retry: stop here, and don't re-add the label or run the build by hand.
2. Check that no thread is still building the issue, then remove
   `factory:building` if the stopped build left it.
3. Run `/sf-build <issue>` by hand (`$sf-build` in Codex), or remove the
   `factory` label and add it again for a new event.

Redelivering the old event from GitHub doesn't retry a run: it keeps its
delivery id, which the replay key has already used. It does help when the
delivery never reached T3, because GitHub doesn't resend a failed one itself.

## Known limit

`lean:` GitHub can't check and add a label in one step, so two runs that read an
issue at the same moment could both build it. The coalescing key, the replay key
and `sf-ship` adding `factory:building` early make that unlikely, not impossible.
If it happens, have each run claim the issue by creating a branch with a fixed
name on GitHub, which only one of them can do.
