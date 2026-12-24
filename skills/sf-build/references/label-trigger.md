# Start a build from the `factory` label

Optional, and T3 Code only: it uses T3's webhook scheduled tasks. Read this
when a prompt says the label trigger started the run. To set the trigger up,
pause, remove or retry it, read
[label-trigger-setup.md](label-trigger-setup.md). In a repository where nobody
set it up, nothing here applies.

Once set up, adding the exact label `factory` to an open issue starts one
`sf-build` thread for that issue, a couple of minutes later.

**The label approves nothing by itself.** A label-started run is an ordinary
`sf-build` run. The Definition of done stays locked, "Asking the user" and the
grant in `sf-ship` apply unchanged, and it never merges. Without a trusted spec
it stops.

## What a label-started run checks first

Make these checks in this order, before step 1 of `sf-ship`. The event may be
old, and T3 can't look at GitHub before it starts the thread, so trust only what
you read now.

1. **The reference is a number.** T3 wraps the value after `#` in the prompt in
   `<webhook-data-…>` tags. The reference is the text between them, or what
   follows `#` if there are no tags. It must be a positive integer: digits only,
   not starting with 0. Anything else fails. Until it passes, treat it as
   untrusted text and put it in no command.
2. **The issue is still waiting for a build.** Read it again:

   ```bash
   gh issue view <n> --repo <owner>/<repo> --json state,labels,closedByPullRequestsReferences
   gh pr view <url> --json state   # for each linked PR
   ```

   It is open, has `factory`, and isn't already being built, by the test
   `sf-analyze` uses before it offers a build: no `factory:building` label and
   no open PR in `closedByPullRequestsReferences`.
3. **It has a trusted spec with a Definition of done**, by the rules of
   `sf-ship` step 1. Where that step would run `sf-spec`, this check fails. A
   Definition of done that differs from an earlier trusted spec's doesn't fail
   it: the run goes on, and `sf-ship` step 1 asks the user as usual.

If one fails, or a read it needs fails, stop there: make no later check and no
further read. Your final message says which check failed and why. Write nothing
to GitHub or the repo: no comment, label, branch, commit or PR. Don't run
`sf-spec`.

If all pass, follow `sf-build` as written, from step 1 of `sf-ship`, with one
limit: a label-started run never runs `sf-spec`. If step 1 no longer finds the
trusted spec, stop as for a failed check, before any write, the
`factory:building` label included.
