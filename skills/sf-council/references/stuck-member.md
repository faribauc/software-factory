# Moving a stuck member

`sf-council`, step 2, says when a member is stuck. Its seat then moves to
another model, in the same thread where the harness can do that, so the seat
keeps its letter, its lead lens, its ids and what it has read. The seat
keeps its new model in later rounds.

## The new model

For a council member (a build subagent in `sf-ship` picks its next model as
`sf-ship` says): a provider that had a stuck member is at its limit for the
rest of this council, later rounds included: start nothing on it. Among the
other providers, take the first that exists:

1. a model of the seat's own family that another provider offers;
2. a second model from a seated family, in seating order and at most one per
   family;
3. a model of a builder's family, only when the council would otherwise
   have fewer than three seats.

The rules for every seat still hold: not a model that built the change, not a
model that already has a seat, no frontier model, high effort, and the user's
model table when there is one.

- **No model left:** stop the member's task. It leaves the council and the
  others stay. Say so in the report, with any shortfall under three seats. If
  no member is left, stop and tell the user.
- **The user named the members:** don't move the seat to a model they didn't
  name. Stop its task, let it leave, and say so in the report.

## In T3 Code

1. `task_cancel` the member's task. A thread's model can't change while it
   has an active turn, and a turn left held runs at the reset with a stale
   brief.
2. `t3_thread_configure` the member's `childThreadId`, with the new provider,
   model and effort option in `modelSelection`.
3. `t3_thread_send` to that thread: its first provider couldn't run it, the
   thread now runs on another model, and it must carry out this round's
   brief from the start (or the current task, for a build subagent in
   `sf-ship`). Send that brief or task again with the message. The send
   returns a new `taskId`: keep it in place of the old one.
4. `t3_thread_wait` on the thread with `timeoutMs: 15000`. If it is still at
   `status: "starting"`, that provider is at its limit too: move the seat
   again. Otherwise watch it like any member.

## Elsewhere

Stop the subagent and start a new one on the new model with the full brief,
the same letter and lead lens, and the seat's earlier findings from the
ledger.

## What to record

Keep the seat's ids and scores in the ledger, with the model that gave each.
In the report, name each model the seat ran on, the round it moved in, and
the reason.
