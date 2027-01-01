---
createdAt: '2027-01-01T14:20:00+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "Formal verification of Chirp’s shared Rust cryptographic core: Batch 1 (Phases 1–4) hardened, verified and signed off by the developer across 42 Kani harnesses, 11 TLC configs, shared replays, mutation controls and Phase 5 roadmap."
---

# Formal verification of the shared core

Conventional unit tests work like a flashlight sweeping across dozens of chosen corners of a room—they catch everyday regressions fast. Inside a real-time end-to-end encrypted core, however, the sharpest bugs tend to hide in corners that hand-written tests rarely line up: a fifth clock sample colliding with an unbind, a permit shortened and then renewed while an older receipt is still in flight, a rejected short permit mutating receive progress, or a 64-bit sequence counter hitting its ceiling.

To back up the shared [Rust cryptographic core (`chirp-mls-native`)](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/Cargo.toml) used across Apple, Android and Windows with mathematical and mechanical checks, Chirp runs a staged [formal verification](https://en.wikipedia.org/wiki/Formal_verification) effort:

- **Batch 1 (Phases 1–4) is hardened, locally re-verified, and reviewed and signed off by the developer / protocol maintainer.** Covering report counters and revisions, one-shot tickets and permit deadlines, the 16-level voice key tree, atomic rotation and delivery receipts, the suite passed **42 Kani proof harnesses**, **234 reachability covers**, **11 TLC finite-model configurations** (**1,962,901 distinct states** and **124 path witnesses**), **87 shared Rust replays** (inside **131** passing library unit tests), **14 harness self-tests** and **3 automated mutation controls**—catching and fixing **4 real timing and commit-boundary defects** plus **2 cleanup-order hardenings** across initial runs and review. All production fixes, proof modules, models, diagnostics and traces live in public [commit `4c52973`](https://github.com/YouZiFeiLe/Chirp/commit/4c529730b1f5a548eb06b9aafcb9d4cf818163be), with the wire protocol, C header and existing test vectors unchanged. Developer sign-off represents protocol-maintainer verification rather than an independent third-party commercial security audit.
- **Batch 2 (Phase 5) is scoped and ready for implementation.** Anchored on the hardened, signed-off Batch 1 baseline (`4c52973` / `d4078a9`) and broken into 15 tasks (5.01–5.15) across six tracks, it expands verification to full cross-purpose key separation, group chat chains, [ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/) protocol proofs for `pqKK` and `SAS`, identity status and the post-quantum tunnel, recovery files, and [Miri](https://github.com/rust-lang/miri) memory-safety checks at the C-FFI boundary.

[Method](#method) · [Batch 1 results](#batch-1) · [Bugs caught](#findings) · [Boundaries](#boundaries) · [Reproduce locally](#reproduce) · [Batch 2 roadmap](#batch-2)

<FormalVerificationTriadDiagram />

## Why combine three verification layers? {#method}

No single tool answers both “can 64-bit arithmetic in this Rust function overflow?” and “can a mid-flight permit cut followed by a renewal revive an already-issued receipt?”. Batch 1 locks three complementary techniques into one closed loop:

1. **Code layer: [Kani Rust Verifier](https://model-checking.github.io/kani/) (bounded [model checking](https://en.wikipedia.org/wiki/Model_checking) over [CBMC](https://www.cprover.org/cbmc/)).** Kani compiles the real production Rust functions, replaces inputs with symbolic values and hands them to the [CaDiCaL](https://github.com/arminbiere/cadical) SAT solver and the [Z3](https://github.com/Z3Prover/z3/releases/tag/z3-4.15.4) [SMT](https://en.wikipedia.org/wiki/Satisfiability_modulo_theories) solver to verify assertions, arithmetic overflow, memory safety and loop-unwinding bounds. Every proof lives behind `#[cfg(kani)]`—**logic is never copied into a shadow implementation to be proved**, and ordinary release builds never compile a single proof file. Each harness also asserts `kani::cover!` reachability witnesses so over-constrained assumptions can never disguise an unexecuted branch as a pass. Across all 42 harnesses (14,395 total checks: 14,288 passed, 107 reviewed library/tool-internal unreachable guards, zero unreachable project assertions, all 77 unsupported-construct guards `SUCCESS`), only `p1_visible_milliseconds` switches to Z3; the other 41 run on CaDiCaL.
2. **Ordering layer: [TLA+](https://en.wikipedia.org/wiki/TLA%2B) and the [TLC model checker](https://docs.tlapl.us/using:tlc:start).** Single-step Rust proofs cannot see asynchronous packet reordering or concurrent read/write locks. TLA+ models one-shot tickets, roster changes, atomic switches, mid-flight permit shortenings, lock handoffs and frame-delivery checkpoints as state machines. TLC explores every reachable state in each finite configuration using breadth-first search (**11 configs**, **26,006,419 generated states**, **1,962,901 distinct states** summed across independent runs, every queue emptied, cross-checked with `-fp 1`) and requires **124 named path witnesses** to confirm that activation, expiry, revocation, grace windows, mid-flight shortenings and dual-callback interleavings are genuinely exercised.
3. **Alignment layer: shared replay traces, automated mutations and self-tests.** A spotless model means little if the implementation quietly diverges. Key scenarios are encoded once in JSON (`permit-traces.json` 12 traces / 97 steps, `delivery-traces.json` 86 cases, `switch-traces.json` 29 traces / 241 steps, `handoff-traces.json` 126 cases) and replayed step by step by both TLC and real Rust / C-FFI tests (**87 targeted replay tests** inside **131 passing library unit tests**). Review hardening also builds 3 isolated V1 cache/slot mutation controls directly into `verify.py --mutations`, paired with **14 verification-harness self-tests** ([`test-verify.py`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/test-verify.py)) and 1-ns / 1-ms negative controls to prove missing harnesses, timeouts, unsatisfied covers or 1-ms drift cannot slip through.

To keep evidentiary strength unambiguous, every item uses a strict six-level verdict: **proven on implementation** (given stated preconditions), **model-checked (finite config only)**, **bounded check passed**, **regression passed**, **open**, or **failed**. Timeouts, skipped tests, unexpected unreachables or unhandled tool limitations never count as passing.

## Batch 1 (Phases 1–4): What has been verified and signed off? {#batch-1}

| Phase & IDs | Core protocol invariants | Kani harnesses / covers | Model & replay evidence | Source anchors |
| --- | --- | ---: | --- | --- |
| Phase 1 · `K1`, `R1` | Monotonic report counters, 8-slot send ring, injective nonces, valid roster bitmaps and cross-roster write-back | 7 / 39 | Direct proofs on production Rust covering add, remove and same-size roster swaps; zero stubs | [`reports/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/proofs.rs) · [`ledger/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/ledger/proofs.rs) |
| Phase 2 · `P1` | One-shot permit tickets, monotonic clock headroom, expired-auth closure and staged permit commits | 6 / 38 | 3 TLC configs (with sweep & auth-anchor assertions); 12 shared traces (97 steps) | [`session/permit.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session/permit.rs) · [`Permit.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Permit.tla) |
| Phase 3 · `V1`, `V2` | Single-use voice frame indices, disjoint 16-level tree intervals, pre-commit receive checks and full 32-byte tag checks | 21 / 85 | Set induction + full-height tree checks; 86 shared delivery cases; 3 `--mutations`; 4,194,304 full-ring cases | [`ratchet.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/ratchet.rs) · [`tree/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/tree/proofs.rs) · [`Delivery.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Delivery.tla) |
| Phase 4 · `A1`, `A2` & `K1`/`R1` rollover | Candidate isolation, atomic switching, first-permit threshold, 5-checkpoint handoff, 32-slot shorten history, activation plan & terminal key zeroing | 8 / 72 | 7 TLC configs (1,522,073 distinct states); 1,560 rosters, 29 switch traces (241 steps), 126 handoff cases | [`Switch.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Switch.tla) · [`Handoff.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Handoff.tla) · [`rotation/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/rotation/proofs.rs) |

### Phase 1 · Report sequence numbers, nonces and revisions (K1 / R1) {#phase-1}

Per-peer verification reports travel encrypted under AES-256-GCM. Following [RFC 5116 §3.1](https://www.rfc-editor.org/rfc/rfc5116.html#section-3.1), a directional key must never reuse a nonce, and no peer should ever clear a verification conflict with an older or malformed bitmap.

Phase 1 runs 7 Kani harnesses (39 covers, 1,664 passed checks, 16 library-internal unreachables, zero function stubs, independent `u128` expected-value arithmetic) directly against [`reports.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports.rs) and [`ledger.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/ledger.rs):

- **Strict counters, 8-slot history and injective nonces (K1).** `Window::reserve` starts at 0, increments by exactly 1 on each successful allocation while updating only its matching slot in the 8-entry recent-send ring, and rejects at `u64::MAX` without mutating the counter or any of the 8 slots. Across all `u64` pairs (covering `0`, `1` and `u64::MAX`), `Direction::nonce` produces equal 12-byte nonces if and only if the counters are equal, with four leading zero bytes followed by big-endian encoding of the counter.
- **Valid bitmaps and local revisions (R1).** For any roster size `1 ≤ n ≤ 10` and full `u16` mask, set membership independently checks that only indices below `n` and distinct from the sender may be set, separating an uninitialized row from a valid all-zero mask. Local writes start at revision 1, remain idempotent on unchanged masks, increment by exactly 1 on changes, and reject illegal bits or exhausted revisions without modifying state.
- **Monotonic floors, sticky conflicts and cross-roster write-back (R1).** `Floor::accept` preserves the highest revision for authenticated peer rows; equal-revision differing bitmaps lock the peer into conflict, which neither older rows nor the original value at that revision can clear—only a strictly higher valid revision lifts conflict. The hardened write-back check (`r1_ledger_commits_only_successful_writes`, 9 covers) spans additions, removals and same-size roster swaps, confirming rejected `Ledger::set` calls preserve published revisions, visible rows and candidate rows, same-roster candidates only reserve, and cross-roster candidates never touch the prior roster’s published revisions.

### Phase 2 · One-shot tickets, monotonic clocks and permit deadlines (P1) {#phase-2}

During a live call, clients renew media permits roughly every second with a maximum lifetime of three seconds. If a delayed reply arrives after a newer request—or if device sleep pushes the monotonic clock past a deadline—the core must reject cleanly, never revive an expired round, and never let a rejected short permit mutate receive-tree state.

Phase 2 factors the pure time and ticket rules into private production helper [`voice/session/permit.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session/permit.rs) (with whole-millisecond flooring consolidated into [`clock.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/clock.rs) in Phase 4), verifying 6 Kani harnesses (38 covers, 1,047 passed checks, zero unreachables), 3 TLC configs and 12 shared traces totaling 97 steps:

- **Continuous clock, expired-auth closure and staged commits.** `Session::sample` enforces a non-decreasing continuous clock (including device sleep) with at least 121 seconds of headroom below `u64::MAX` to preclude nanosecond overflow; missing, rolled-back or out-of-range reads immediately close the session. Permits strictly require `1 ≤ ttl_ms ≤ 3000` and `refresh_ms = 1000`, computing `min(request_time + ttl_ms × 10⁶, auth, hard)`. Review hardening ensures [`permit::authorization`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session/permit.rs#L16-L24) (op 67) closes the session immediately whenever a non-zero previous authorization has expired even if the new duration overflows (overflow alone still only rejects the update), while [`Session::finish_permit`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs#L816-L901) stages only `Fresh` counters, display metadata and pending tree advancement until the final clock check passes inside the same media write lock.
- **One-shot ticket discipline and transition assertions.** Each op 64 request on the matching active round cancels any pending ticket (even when the state byte exceeds 4, while a mismatched round leaves the valid ticket intact), late replies cannot consume a newer ticket, and each ticket succeeds at most once; op 65 decode failures still cancel an identifiable matching 32-byte ticket. [`PermitProperties.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/PermitProperties.tla) adds dedicated transition assertions for `sweep` cleanup and `authBegin` anchor replacement.
- **12 cross-layer boundary traces (97 steps).** Alongside the signature `renew-at-expiry` vs `renew-before-expiry` pair (reply entering at 1,999 ms must reject and retire the round if the final sample hits 2,000 ms, or renew to 4,900 ms at 1,999 ms), [`permit-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/permit-traces.json) now adds `sweep-and-replace-anchor`, `sweep-grace-only`, `cut-then-renew` (cut to 250 ms after issue, then renewed to 3,100 ms at 100 ms—only 150 ms left and rejected at 250 ms) and `invalid-replacement`, all executing step-for-step identically in TLC (`PermitReplay`) and real Rust control calls ([`permit_replay.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session/tests/permit_replay.rs)).

### Phase 3 · Voice key tree replay protection and pre-commit checks (V1 / V2) {#phase-3}

Chirp’s [16-level binary voice key tree](/en/reference/e2ee-v6#binary-key-tree) spans 65,536 frame indices (0 through 65,535) per round with a 32-slot, 500-millisecond late-frame window. Phase 3 represents the largest proof block in Batch 1, spanning 21 Kani harnesses (85 covers, 7,402 passed checks, 71 library-internal unreachables) and 86 shared delivery cases:

- **Arbitrary-step induction on the set specification (V1).** An independent set model ([`verification/mls/ratchet.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/ratchet.rs)) tracks only `next`, a map `late` of gap deadlines, and a ghost `spent` set. Five Kani harnesses prove inductively from the initial state and any valid pre-state that send allocation never rewinds (even after cancel or rebind) and halts at 65,536; newly skipped gaps live 500 ms from first skip without extension; any two surviving late indices lie within 32 of each other and therefore map injectively into the 32-slot ring; and once spent, no frame index can ever become admissible again.
- **Full 16-level production tree checks, automated mutations and CBMC diagnostic (V1).** [`voice/tree/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/tree/proofs.rs) keeps all 16 levels intact across 13 harnesses covering the 17 future subtree slots, single-level descent, forward trial, recursive gap caching (`Cache::visit`, checking all 32 label bytes slot by slot with the original anomaly input required as a reachable cover), cancellation, 32-slot expiry scanning and slot zeroization; `v1_tree_operations` (15 covers) also permits distinct monotone timestamps between trial and commit. Documented function stubs (`derive_root`, `derive_children`, `one_level`, `observe_cache`, `stage_leaf`, `stage_gaps`, `discard`) keep solver times bounded, leaving a full mechanical [refinement](https://en.wikipedia.org/wiki/Refinement_(computing)) proof from the concrete tree to the set model open as a future [Verus](https://github.com/verus-lang/verus) pilot. During review, the team isolated the earlier Kani/CBMC symbolic array-indexing discrepancy into a standalone 2-slot pure-C reproducer ([`diagnostics/cbmc-slot.c`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/diagnostics/cbmc-slot.c)) that traces the issue to CBMC 6.11.0’s generated verification conditions prior to the solver without touching Rust or product code; `verify.py --mutations` runs 3 isolated negative-control mutations (`cache-byte`, `cache-residue`, `commit-slot`), and a separate native full-ring enumeration checks all 65,536 leaves with 31 pre-filled slots across **4,194,304 concrete combinations** (reported outside the 87 targeted replays), all matching.
- **Dual-round authentication and pre-commit gating (V2).** During a rotation grace window, [`Binding::process_frame`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs) may try both the active and previous rounds. [`Delivery.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Delivery.tla) and [`delivery_replay.rs`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session/tests/delivery_replay.rs) replay the same 86 cases in [`delivery-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/delivery-traces.json), verifying zero-match safety, dual-match rejection without consuming either tree, no consumption on pre-commit failure, and no rollback on post-commit rejection. Separate proofs verify that authenticated audio progress advances the receive tree even when display echoes expire, UI display never grants media permission, and audio echoes permit `>=` last seen while trust-report echoes require strictly `>`.

### Phase 4 · Atomic rotation, delivery receipts and cross-round reports (A1 / A2) {#phase-4}

Phase 4 zooms out to the full room lifecycle: isolating staged candidates from live media, handing over the first permit cleanly on same-roster rotation, enforcing receipt limits across mid-flight shortenings, renewals and concurrent callbacks right up to playback, and guarding cross-round verification reports.

After hardening, this phase spans **8 Kani harnesses** (72 covers, 4,175 passed checks, 20 library-internal unreachables, zero new stubs) and **7 TLC configurations** totaling **1,522,073 distinct states** and **87 path witnesses**, paired with shared replays, large-scale native enumerations and live multi-threaded / wall-clock regressions:

- **Roster transitions and atomic switching (A1).** [`Targets.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Targets.tla) and Rust enumerate 1,560 combinations of prior/target rosters, active-round presence, target kinds, revisions and identity substitutions, confirming exactly 34 are permitted. [`Switch.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Switch.tla) and 29 switch traces totaling 241 steps ([`switch-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/switch-traces.json)) verify candidate isolation, unshiftable 120-second hard cutoffs from the first op 63, retry-resistant anchors on first ops 74/75/68, write-lock rechecks at commit, the **1,001-whole-millisecond threshold** for bundled first permits (`999 ms` and `1,000 ms` activate without a bundled permit; `1,001 ms` installs both the first permit and initial proof; subsequent op 65 renewals never revive a missing initial proof), and permanent teardown on op 69 suspension, removal, leave or revocation. Hardened [`SwitchMC.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/SwitchMC.tla) permits jumping to any later configured time, covering earlier base-round hard cutoffs, four strictly separated sample times and expiry after threshold-installed first grants.
- **Five-checkpoint handoff, 32-slot shorten history and concurrent callbacks (A2).** [`Handoff.tla`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/Handoff.tla) models microsecond time across `process → commit → post → ffi → host` for up to three rounds and two concurrent directional callbacks (`HandoffMC`, `HandoffPair`, with arbitrary forward time jumps) plus **126 shared cases** ([`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/handoff-traces.json), adding 6 `afterShorten` cases), checking waiting writers, unbind/rebind, double switches, revocation and zeroed outputs on failure. To close the review catch where a post-issue cut followed by a renewal restored lost lifetime, each binding now tracks up to the latest 32 shortenings in [`ReceiptHistory`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs#L308-L350) without changing the two-`u64` public `Receipt` or C ABI—verified by new Kani harness `a2_receipt_history` (6 covers) and a separate native replay of 512 send/receive receipt pairs across 615 permit changes each.
- **K1 send retries, terminal key zeroing and R1 activation plan.** Proofs and replays confirm [`Active::send`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/ledger.rs#L70-L86) spends each direction’s counter before sealing so a second-peer failure never rewinds the first peer’s sequence, and hardening confirms both report sending and audio-status sending ([`Channel::packet`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/progress.rs#L61-L76)) immediately zeroize that direction’s send key on `u64::MAX` even if sealing fails, caching nothing on failure. On cross-round rollover, new Kani harness `r1_activation_orders_ready_and_supplement` (10 covers) checks two-peer [`Ledger::activation_plan`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/ledger.rs#L240-L273) (directly expanding full `Ledger::activate` timed out at 900 s in Kani, so Kani certifies `activation_plan` while an isolated native enumeration checks full 1–10 peer `Ledger::activate` across 55 ordinary activations, 9,217 rotations covering 76,102 peer slots and 330 mandatory-conflict rejections). `Floor::display` hides peer bitmaps whenever a conflict exists or remaining evidence drops below 1 whole millisecond.
- **Real-thread, desktop C-bridge and wall-clock regressions.** Alongside symbolic proofs, release builds passed 32 alternating 1-thread and 4-thread runs of 8 concurrency tests (dual callbacks, switches and rejected short permits), and the macOS desktop engine Go adapter ([`abi_darwin.go`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/windows/engine/abi_darwin.go)) linked against the release static library passed 14 suites under `-race`. Isolated three-member wall-clock soak runs (`TestWaitingVoiceControl`, 8 scheduled rotations total across two runs) recorded peak inter-frame gaps of 25.18–48.67 ms with zero gaps ≥ 100 ms and zero send/receive drops. Go `-race` suites passed across 11 room/waiting/10-member simulations, 3 fault/waiting suites and 15 `TestScheduledRotationEcho` scenarios (644 directions: 598 zero-gap; 46 late-activating directions under 300 ms RTT + 200 ms stagger trailed initial proof by 105–113 ms while remaining inside the media permit, properly staying pending under R1 until a fresh echo arrived).

::: details Full Batch 1 catalog: all 42 Kani harnesses and 11 TLC configurations

Every figure below matches public commit [`4c52973`](https://github.com/YouZiFeiLe/Chirp/commit/4c529730b1f5a548eb06b9aafcb9d4cf818163be) and the signed-off Batch 1 review record. The 42 Kani harnesses ran 14,395 underlying checks (14,288 passed, 107 reviewed library/tool-internal unreachable guards, zero unreachable project assertions, all 77 unsupported-construct guards `SUCCESS`) and satisfied all 234 reachability covers.

**Kani proof harnesses (42 total)**

| Phase | Harness | Solver | Unwind | Covers | Stubs |
| --- | --- | --- | ---: | ---: | --- |
| 01 · K1 | `reports::ledger::proofs::k1_reserve_advances_or_stops` | CaDiCaL | 33 | 5 | None |
| 01 · K1 | `reports::proofs::k1_nonce_encoding_and_injectivity` | CaDiCaL | 33 | 3 | None |
| 01 · R1 | `reports::proofs::r1_peers_in_roster_order` | CaDiCaL | 11 | 2 | None |
| 01 · R1 | `reports::proofs::r1_allowed_and_validate` | CaDiCaL | 33 | 5 | None |
| 01 · R1 | `reports::proofs::r1_set_local_revision` | CaDiCaL | 33 | 7 | None |
| 01 · R1 | `reports::ledger::proofs::r1_floor_preserves_highest_revision_and_conflicts` | CaDiCaL | 33 | 8 | None |
| 01 · R1 | `reports::ledger::proofs::r1_ledger_commits_only_successful_writes` | CaDiCaL | 49 | 9 | None |
| 02 · P1 | `voice::session::proofs::p1_clock_sample` | CaDiCaL | 33 | 5 | None |
| 02 · P1 | `voice::session::proofs::p1_claim_and_cancel` | CaDiCaL | 33 | 5 | None |
| 02 · P1 | `voice::session::proofs::p1_permit_deadline` | CaDiCaL | 33 | 7 | None |
| 02 · P1 | `voice::session::proofs::p1_commit_boundaries` | CaDiCaL | 33 | 8 | None |
| 02 · P1 | `voice::session::proofs::p1_authorization` | CaDiCaL | 33 | 8 | None |
| 02 · P1 | `voice::session::proofs::p1_visible_milliseconds` | **Z3** | 33 | 5 | None |
| 03 · V1 | `voice::ratchet::proofs::v1_initial_and_allocate` | CaDiCaL | 33 | 3 | None |
| 03 · V1 | `voice::ratchet::proofs::v1_media` | CaDiCaL | 33 | 5 | None |
| 03 · V1 | `voice::ratchet::proofs::v1_progress` | CaDiCaL | 33 | 4 | None |
| 03 · V1 | `voice::ratchet::proofs::v1_expiry_and_cancellation` | CaDiCaL | 33 | 2 | None |
| 03 · V1 | `voice::ratchet::proofs::v1_late_set_fits_ring` | CaDiCaL | 33 | 2 | None |
| 03 · V1 | `voice::tree::proofs::v1_tree_origin` | CaDiCaL | 49 | 1 | `derive_root` |
| 03 · V1 | `voice::tree::proofs::v1_slot_clear` | CaDiCaL | 33 | 1 | None |
| 03 · V1 | `voice::tree::proofs::v1_future_partition` | CaDiCaL | 33 | 2 | None |
| 03 · V1 | `voice::tree::proofs::v1_descend_level` | CaDiCaL | 65 | 2 | `derive_children` |
| 03 · V1 | `voice::tree::proofs::v1_forward_trial` | CaDiCaL | 33 | 3 | `one_level` |
| 03 · V1 | `voice::tree::proofs::v1_skipped_partition` | CaDiCaL | 33 | 3 | None |
| 03 · V1 | `voice::tree::proofs::v1_advance_level` | CaDiCaL | 33 | 4 | None |
| 03 · V1 | `voice::tree::proofs::v1_cache_induction` | CaDiCaL | 65 | 5 | `derive_children` |
| 03 · V1 | `voice::tree::proofs::v1_advance_future` | CaDiCaL | 18 | 4 | `discard`, `observe_cache` |
| 03 · V1 | `voice::tree::proofs::v1_cancel` | CaDiCaL | 33 | 3 | `discard` |
| 03 · V1 | `voice::tree::proofs::v1_expire_slot` | CaDiCaL | 33 | 3 | None |
| 03 · V1 | `voice::tree::proofs::v1_expire` | CaDiCaL | 33 | 3 | `discard` |
| 03 · V1 | `voice::tree::proofs::v1_tree_operations` | CaDiCaL | 33 | 15 | `discard`, `stage_leaf`, `stage_gaps` |
| 03 · V2 | `voice::session::proofs::v2_receive_commit` | CaDiCaL | 33 | 8 | None |
| 03 · V2 | `voice::progress::proofs::v2_progress_and_display` | CaDiCaL | 33 | 7 | None |
| 03 · V2 | `reports::ledger::proofs::v2_strict_report_echo` | CaDiCaL | 33 | 5 | None |
| 04 · K1 | `reports::ledger::proofs::k1_send_spends_each_attempt` | CaDiCaL | 33 | 7 | None |
| 04 · R1 | `reports::ledger::proofs::r1_merge_rechecks_the_live_floor` | CaDiCaL | 49 | 11 | None |
| 04 · R1 | `reports::ledger::proofs::r1_activation_orders_ready_and_supplement` | CaDiCaL | 49 | 10 | None |
| 04 · R1 | `reports::ledger::proofs::r1_peer_display_requires_evidence` | CaDiCaL | 33 | 6 | None |
| 04 · A1 | `reports::rotation::proofs::a1_rotation_limits` | CaDiCaL | 33 | 15 | None |
| 04 · A1 | `voice::session::proofs::a1_first_grant_at_commit` | CaDiCaL | 33 | 9 | None |
| 04 · A2 | `voice::session::proofs::a2_receipt_limits_and_generation` | CaDiCaL | 33 | 8 | None |
| 04 · A2 | `voice::session::proofs::a2_receipt_history` | CaDiCaL | 33 | 6 | None |

**TLC finite-model configurations (11 total, all queues = 0, matching `-fp 0` and `-fp 1`)**

| Configuration | Phase | Initial | Generated | Distinct | Depth | Witnesses |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `PermitMC.cfg` | 02 · P1 | 1 | 2,636,206 | 99,693 | 13 | 12 |
| `PermitAuth.cfg` | 02 · P1 | 1 | 8,307,721 | 340,549 | 18 | 14 |
| `PermitReplay.cfg` | 02 · P1 | 12 | 121 | 109 | 13 | 0 |
| `Delivery.cfg` | 03 · V2 | 86 | 563 | 477 | 8 | 11 |
| `Targets.cfg` | 04 · A1 | 1,560 | 3,120 | 1,560 | 1 | 0 |
| `SwitchReplay.cfg` | 04 · A1 | 29 | 299 | 270 | 15 | 0 |
| `SwitchMC.cfg` | 04 · A1 | 12 | 217,333 | 12,766 | 12 | 22 |
| `SwitchRotate.cfg` | 04 · A1 | 12 | 12,349,951 | 627,274 | 15 | 26 |
| `HandoffReplay.cfg` | 04 · A2 | 126 | 790 | 664 | 6 | 0 |
| `HandoffMC.cfg` | 04 · A2 | 9 | 1,436,132 | 447,683 | 11 | 19 |
| `HandoffPair.cfg` | 04 · A2 | 2 | 1,054,183 | 431,856 | 17 | 20 |
:::

## What real bugs did formal verification catch? {#findings}

The clearest payoff of formal verification and hardening review is that it caught subtle timing and commit-boundary bugs that standard tests had missed. Every issue below is fixed, locked into regression suites and signed off by the developer; toggle between them to inspect the exact before-and-after behavior:

<VerificationBugsDiagram />

1. **Caught in Phase 3: premature leaf consumption on final-sample failure.** On the baseline source (`5b5503b1` / `8dcbd9f`), `Binding::process_frame` performed a fifth final clock read after passing its fourth check. If an unbind (`rx, 1, sample`) or an earlier active-round permit expiry (`rx, 2, activeEnd`) occurred right during that fifth sample, the call returned a rejection and zeroed output, **yet had already executed `Tree::commit`**—advancing `next` from 0 to 1 or evicting a still-valid late frame. Adding [`Receipt::check_receive_commit`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs#L286-L300) before `Tree::commit` rechecks frame admissibility, source/authorization limits, active-round deadline and binding generation together. In an isolated A/B comparison on the baseline tree, the 86 shared delivery cases jumped from **74 passing / 12 failing** to **86 passing / 0 failing** with that single fix alone.
2. **Caught in Phase 4: ordinary renewal extending an already-issued previous-round receipt.** Suppose the previous round’s grace window runs to 1,000 ms while the new active round starts with a shorter 250 ms permit. A previous-round frame authenticated at 0 ms must respect both bounds; yet when op 65 renewed the active round at 100 ms, the prior implementation (`c3b46fce`) rechecked against the newly renewed active deadline and reported **900 ms** remaining on the already-in-flight receipt. The fix has [`Receipt::for_delivery`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs#L262-L267) freeze `min(receipt.until, active.deadline())` before releasing the read guard, while rechecks take the earliest live bound so a receipt can only shorten, never lengthen: at 100 ms only **150 ms** remain; at 249.999 ms `chirp_voice_valid_source` returns status 2 and zeroes outputs because less than 1 whole millisecond remains; at 250 ms the receipt expires. As a negative control, mutating the expected value in [`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/handoff-traces.json#L13) from 150 to 151 caused both TLC and Rust replay to fail immediately—confirming 1-millisecond sensitivity.
3. **Caught in Batch 1 review (A2): mid-flight permit shortening followed by renewal reviving lost receipt time.** Suppose a receipt was issued at 0 ms while the active round had a long deadline (3,000 ms), then op 65 shortened the active deadline to 250 ms, and at 100 ms another renewal extended it to 3,100 ms. Checking only at issue time and recheck time missed the intermediate cut—on `a2edfab9`, querying at 100 ms still reported **900 ms** left instead of **150 ms**. Without altering the public two-`u64` `Receipt` or C ABI, each binding now maintains a bounded 32-slot [`ReceiptHistory`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs#L308-L350): every shortening records the prior generation, tightens all retained bounds and allocates a fresh generation for subsequent frames (extensions and equal deadlines consume no slot). Both send and receive receipts therefore respect the earliest cut since issue, and evicted older receipts are rejected early—locked down by Kani harness `a2_receipt_history`, 6 `afterShorten` cases ([`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/handoff-traces.json#L19-L24)) and `cut-then-renew`.
4. **Caught in Batch 1 review (P1 & K1): rejected short permit mutating audio/tree state, plus two cleanup-order hardenings.** When a prior permit remained valid to 3,000 ms and a 300 ms permit requested at 100 ms expired right at its final clock sample (400 ms), the prior implementation rejected the permit yet had already applied authenticated audio status—advancing the received report sequence from 1 to 2 and mutating receive-tree progress. [`Session::finish_permit`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session.rs#L816-L901) now stages only `Fresh` counters, display metadata and pending tree advancement (`Channel`, `Secret` and `Tree` remain non-`Clone`) until the final check passes inside the same media write lock, while still consuming the claimed ticket and expiring stale state on rejection. Review hardening also fixed two cleanup orders: [`permit::authorization`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/session/permit.rs#L16-L24) (op 67) now closes the session immediately if a non-zero prior authorization has expired even when the new duration overflows, and both [`Active::send`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/reports/ledger.rs#L70-L86) and [`Channel::packet`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/src/voice/progress.rs#L61-L76) zeroize the directional send key immediately upon spending `u64::MAX` even if sealing fails, without caching failed output.

## What is proven—and what stays outside the boundary? {#boundaries}

Formal verification is valuable only when its scope is stated as candidly as its results. Even with Batch 1 hardened and signed off by the developer, passing finite models and bounded proofs does not mean an entire application is unconditionally secure:

| Layer | Verified in this suite | Explicit assumptions & out-of-scope items |
| --- | --- | --- |
| Shared Rust core | Input validation, state transitions, deadline arithmetic, sequence/bitmap rules, shorten history, context binding and zeroed failure outputs | Trusts `rustc`, Kani and CBMC semantics for the used Rust subset; full unbounded refinement between the 16-level concrete tree and the set specification remains open (Verus candidate); full `Ledger::activate` timed out at 900 s in Kani so Kani certifies two-peer `activation_plan` (1–10 peer activation covered by native enumeration); `cbmc-slot.c` checks only the identified symbolic-stride pattern |
| Crypto primitives & RNG | Key purpose, direction, sequence numbers and call counts across both success and authentication failure | Trusts OpenMLS, rustls, cryptographic primitives pinned in `Cargo.lock` and the OS CSPRNG to satisfy their contracts; does not prove mathematical hardness of ML-KEM-1024, ML-DSA-87 or AES-256-GCM |
| Go room coordination | Tolerates packet loss, delay, duplicates, wrong-round replies and staggered activation over an ordered local decision stream | Go handles quorum agreement, eligibility and transactions while Rust sees only per-device material; finite TLC bounds (1–3 peers, ≤ 3 rounds, 2 callbacks, bounded timestamps and ops) do not extrapolate to 10 peers or arbitrary scheduling |
| Host & clocks | Continuous clocks including sleep, covering jumps, failures, rollback and upper bounds; certificate Unix seconds modeled separately | Trusts the host to obey C-FFI pointer, ownership, ref-count and receipt-recheck contracts; stops at Rust checkpoints and does not cover speakers, network delivery, CPU register remanence, constant-time execution or physical side channels |

Full Kani and TLC runs were executed on Apple silicon macOS (`aarch64-apple-darwin`). iOS (device and simulator), Android (arm64 / x86_64) and Windows (x64) were verified for build isolation via `cargo check --locked --lib`, confirming zero proof, replay or vector files enter production dependencies and that all 18 exported `chirp_*` C ABI symbols match `ChirpMLSNative.h`. See [security boundaries](/en/reference/security) and [checks and evidence](/en/reference/security-audit) for runtime and deployment limits.

## Reproduce locally and verify input fingerprints {#reproduce}

No account, server, signing key or client installer is required to reproduce Batch 1 from scratch on the public source tree.

### Prerequisites and full rerun {#setup}

On macOS or Linux, install Python 3.8+, Git, `curl`, [rustup](https://rustup.rs/) with the pinned Rust `1.101.0` toolchain, a native C toolchain and Java capable of running TLC (reference runs used OpenJDK 25; on macOS the runner also detects JDKs bundled with IDEs such as Android Studio, or honors `JAVA_HOME`).

Check out the exact public commit carrying the hardened, signed-off Batch 1 suite and run the full verifier (including `--mutations` negative controls) plus self-tests from the repository root:

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-verify &&
cd chirp-verify &&
git switch --detach 4c529730b1f5a548eb06b9aafcb9d4cf818163be &&
python3 verification/mls/verify.py --setup --mutations &&
python3 -B verification/mls/test-verify.py -v
```

The first run with `--setup` downloads and SHA-256-verifies [Kani 0.69.0](https://github.com/model-checking/kani/releases/tag/kani-0.69.0), [TLC v1.8.0](https://github.com/tlaplus/tlaplus/releases/tag/v1.8.0) and [Z3 4.15.4](https://github.com/Z3Prover/z3/releases/tag/z3-4.15.4) (pinned for macOS arm64/x64 and Linux arm64/x64 with glibc 2.34/2.39+), installs `beta-2026-12-22` alongside your existing toolchains without changing your default Rust version, and stores all artifacts under `.build/verification-mls/`. A complete run across all 42 Kani harnesses (900 s timeout per harness), 3 isolated mutation controls, 11 TLC configs (600 s per config) and 87 Rust replays (1,200 s total) typically takes several tens of minutes; run wall-clock voice soak tests (`-tags voice_soak`) separately after all solvers exit.

Both commands must exit `0`: the first ends with `PASS kani + tlc + replay`, and the second ends with `Ran 14 tests` and `OK`. Omit `--setup` on subsequent runs; `--mutations` may be omitted during routine regressions, and for focused debugging you may pass `--only replay`, `--only tlc` or `--only kani` (partial runs never replace a full verification pass).

### Compare both SHA-256 input digests {#fingerprints}

[`verify.py`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/verify.py) hashes the exact on-disk bytes of all **84 verification inputs** (43 native inputs + 41 model, script and vector files) before and after execution and prints two SHA-256 digests. On `4c52973`, they must match verbatim:

| Input set (84 files total) | Reference SHA-256 digest |
| --- | --- |
| Native Rust sources, Kani proofs, C header, `rust-toolchain.toml`, `Cargo.toml` and `Cargo.lock` (43 files) | `a00cd3caf24f1b7c34c0970faf0942591b618fc395501816978d3b2b4aa0a715` |
| Verification scripts, TLA+ models and configs, `ratchet.rs` spec, shared JSON traces and native test vectors (41 files) | `657c65ebead09e6fefb3af9591689ced7b31c0d4cc37ef69fe0ddaeb0f2cf1f0` |

[`.gitattributes`](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/.gitattributes) pins every verification text file to LF line endings while keeping binary CBOR vectors raw; test checkouts with both `core.autocrlf=true` and `false` produced byte-identical hashes across all 84 files. If an older working copy checked files out with CRLF, stash any local edits and verify from a fresh checkout.

### Optional: all 131 Rust unit tests and release-build isolation {#unit-tests}

While `verify.py` selects the 87 designated replay tests, you can run all **131** Rust library unit tests in the same workspace:

```sh
CARGO_HOME="$PWD/.build/cargo-home" \
  cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml --lib -- --format pretty
```

To confirm release-build isolation, run `cargo build --locked --release --lib --manifest-path Client/apple/MLS/native/Cargo.toml` and check the emitted `.d` dependency file: it must list production modules (`ledger.rs`, `permit.rs`, `tree.rs`, `rotation.rs`, `voice/ffi.rs`) and contain zero references to `proofs.rs`, `_replay.rs`, `rollover.rs`, `ratchet.rs` or `*-traces.json`.

## Batch 2 (Phase 5): What comes next? {#batch-2}

With Batch 1 hardened and signed off by the developer—securing report counters, permit timing, the voice ratchet, atomic rotation and delivery receipts—**Batch 2 (Phase 5, anchored on the signed-off Batch 1 baseline `4c52973` / `d4078a9`, estimated 31–55 person-days)** is planned across six tracks and 15 tasks covering the rest of the shared Rust core:

1. **Baseline freeze and complete key-usage inventory (5.01–5.02).** Lock the hardened Batch 1 baseline (42 Kani harnesses, 234 covers, 87 replays, 11 TLC configs and digests), then trace every export forward from `Room::build_once` ([RFC 9420 §8.5](https://www.rfc-editor.org/rfc/rfc9420.html#section-8.5)) and backward from `crypto::seal`, voice framing and the TLS record layer to catalog every label, context, direction and nonce source—verifying unique `(logical key, nonce)` usage across chat, reports, supplements, voice, `pqKK`, recovery and TLS ([RFC 5116 §3.1](https://www.rfc-editor.org/rfc/rfc5116.html#section-3.1)).
2. **Chat send chain, 16 KiB packet bounds and receive delivery (5.03–5.04).** Verify `Sender::step/advance`, `Round::seal/open`, `Chat::message` and `Session::check_chat` across 1–10 peers, 0/1/4096/4097-byte UTF-8 bodies, CBOR length boundaries, the 16 KiB packet cap and `u64::MAX - 1`, backed by the first shared chat replay trace driving TLC and control ops 57–59.
3. **Cross-purpose and cross-round keying for reports and voice (5.05–5.06).** Connect K1 and V1 directly to actual key-derivation inputs, random IVs, AAD and round-switch zeroization.
4. **Pairwise `pqKK`, short-code `SAS` and ProVerif protocol proofs (5.07–5.09).** Verify [Noise-style](https://noiseprotocol.org/noise.html) three-step `pqKK` state transitions (ops 41–43) and ordinary vs candidate-pairing `SAS` outputs (ops 30–38, ensuring candidate mode exports a 32-byte pairing key at most once after local match and mutual confirmation), alongside independent **[ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/)** models proving session agreement, directional correspondence and key secrecy under ideal primitives and manual comparison.
5. **Identity status, post-quantum tunnel and v2 recovery files (5.10–5.12).** Separate valid signatures from access permission (bans, revocations, revision floors and Unix-second clocks), verify [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) tunnel readiness and login channel binding (ops 20–28), and check v2 `.chirpkey` (96 B) and `.chirproot` (32 B) encryption plus bidirectional Rust–Go recovery interop.
6. **Deterministic CBOR, 60 control ops, C-FFI and Miri memory checks (5.13–5.15).** Document caller obligations for all 60 control operations in [ChirpMLSNative.h](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/Client/apple/MLS/native/include/ChirpMLSNative.h) and every production `unsafe` block; check [deterministic CBOR (RFC 8949)](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1) 256 KiB bounds, `0 / −1 / −2` return semantics and buffer ownership; run targeted **[Miri](https://github.com/rust-lang/miri)** checks alongside the real C bridge across all 18 exports, evaluate **[Loom](https://docs.rs/loom/latest/loom/)** for atomic generation/lock interleavings if needed, and close with a single-commit full rerun and maintainer sign-off.

::: details Phase 5 full 15-task plan and first shared chat trace

**Phase 5 task breakdown (planned, estimated 31–55 person-days)**

| Tasks | Target modules & deliverables | Est. days |
| --- | --- | ---: |
| 5.01 | Lock signed-off Batch 1 baseline (42 harnesses / 234 covers / 87 replays / 11 configs), digests and precondition ownership | 1–2 |
| 5.02–5.04 | Full key-export/seal table, chat send chain & 16 KiB proofs, receive commit & first shared trace | 6–10 |
| 5.05–5.06 | Cross-purpose/round report & audio-status separation; voice frame allocation to `frame::seal` mapping | 4–7 |
| 5.07–5.09 | `pqKK` state & retry proofs, ordinary vs candidate `SAS` bounds, independent ProVerif protocol models | 8–14 |
| 5.10–5.12 | Identity status vs access table, tunnel readiness & login traces, bidirectional v2 recovery vectors | 6–11 |
| 5.13–5.14 | Deterministic CBOR & 60-op ABI matrix, `unsafe` obligation audit, Miri memory checks & real C bridge | 4–8 |
| 5.15 | Full rerun on one commit, verify unchanged protocol/ABI/isolation, consolidate open items for sign-off | 2–3 |

**First shared chat trace (control ops 57–59, two-member round)**

1. **Pre-encryption size rejection:** Alice submits a file descriptor at sequence 0 that pushes the packet over 16 KiB → rejected before sealing; Alice’s next sequence stays 0.
2. **Chat before first voice permit:** Alice sends valid text 0 and Bob receives before obtaining his first voice permit → delivered once; both next sequences advance to 1.
3. **Replay rejected:** Bob receives sequence 0 again → rejected without delivery; Bob still expects 1.
4. **Authentication failure does not advance:** Alice seals descriptor 1 once; Bob first sees a tampered packet and then the authentic copy → first fails without advancing, second advances Bob to 2.
5. **Strict in-order rejection:** Branching before Bob receives 1, Alice sends 2 and 2 is delivered first → Bob rejects 2 and keeps waiting for 1; delivering 1 then 2 advances Bob to 3.
6. **Post-commit disqualification does not roll back:** Branching before 1, Bob loses eligibility after committing 1 but before returning → no delivery, committed sequence 1 is not rolled back.
7. **Post-seal delivery failure never reuses key:** Branching before Alice sends 1, delivery fails after sealing → step 1’s message key is never reused in the same round, matching the host no-auto-resend rule.
:::

For empirical cross-client integration runs—including 100 scheduled rotations and 100 MiB resumed attachment verification—see [Security checks and test evidence](/en/reference/security-audit). If you are modifying the shared core locally, see [Build the server and core tests](/en/development/building#tests).
