# Old and inherited PRs

Part of the `sf-pr` skill, which says how to file, watch and update a PR.

## Revive an old PR

A clean rebase doesn't prove a PR still belongs. Before rebasing:

1. Read the PR in full (body, commits, review threads, diff) and state the
   smallest goal it was after.
2. Read what landed on the base since it diverged (`git log`, `git diff` from
   the merge base), and search merged and open PRs for the same problem. Did it
   get solved another way? Did the APIs, types or architecture it relies on
   change? Was the code it edits deleted or simplified?
3. Choose one and say why:
   - **UPDATE**: still useful and still the right shape. Rebase in a disposable
     worktree, resolve conflicts by the PR's intent and the base's newer rules,
     compare the series with `git range-diff` so nothing intended is lost and
     nothing already landed comes back, rerun checks, and push with a lease.
   - **REWORK**: still useful, but the implementation is now wrong. Describe the
     smallest rewrite and stop unless the user asked for it.
   - **CLOSE**: obsolete or no longer worth it. Cite the evidence and stop; close
     it only with permission. Age alone is not evidence, and past effort is no
     reason to keep it.

## Take over unfinished work

When you finish someone else's PR, branch or agent thread:

1. Read the original and everything said about it: reviews, the user's later
   corrections, uncommitted changes. Treat it as context, not proof, and don't
   defend the implementation just because it exists.
2. Start a new branch from the original commits and add your work as separate
   commits, unless the user asked to continue in place.
3. Keep credit: preserve authorship and co-author trailers, and name and link
   the original in the PR description. If the PR will be squashed, keep human
   co-authors in the merge commit, using identities you verified, never guessed
   emails.
4. Update it against the current base as in **Revive an old PR**, verify it
   yourself, and file or update the PR as the skill says.
