---
createdAt: '2027-01-01T14:20:00+08:00'
updatedAt: '2027-01-01T14:20:00+08:00'
description: "Formal verification of Chirp’s shared Rust cryptographic core: Kani proofs, TLA+/TLC finite models, shared replays, Batch 1 Phases 1–4 results, two real bugs caught, local reproduction and Phase 5 roadmap."
---

# Formal verification of the shared core

Conventional unit tests work like a flashlight sweeping across dozens of chosen corners of a room—they catch everyday regressions fast. Inside a real-time end-to-end encrypted core, however, the sharpest bugs tend to hide in corners that hand-written tests rarely line up: a fifth clock sample colliding with an unbind, a renewal reply landing one millisecond too late, or a 64-bit sequence counter hitting its ceiling.

To back up the shared [Rust cryptographic core (`chirp-mls-native`)](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/Cargo.toml) used across Apple, Android and Windows with mathematical and mechanical checks, Chirp runs a staged [formal verification](https://en.wikipedia.org/wiki/Formal_verification) effort:

- **Batch 1 (Phases 1–4) passed locally across every target.** Covering report counters and revisions, one-shot tickets and permit deadlines, the 16-level voice key tree, atomic rotation and delivery receipts, the suite passed **40 Kani proof harnesses**, **203 reachability witnesses**, **11 TLC finite-model configurations**, **81 shared Rust replays** and **12 harness self-tests**—and caught and fixed **2 real timing bugs** along the way. The production fixes, proof modules, models and traces live in public [commit `dbbf315`](https://github.com/YouZiFeiLe/Chirp/commit/dbbf315264f16504692c45c0d33b8eb3cd21fe16). **Protocol-level rules still await independent maintainer review.**
- **Batch 2 (Phase 5) is scoped and ready for implementation.** Broken into 15 tasks (5.01–5.15) across six tracks, it expands verification to full cross-purpose key separation, group chat chains, [ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/) protocol proofs for `pqKK` and `SAS`, identity status and the post-quantum tunnel, recovery files, and [Miri](https://github.com/rust-lang/miri) memory-safety checks at the C-FFI boundary.

[Method](#method) · [Batch 1 results](#batch-1) · [Two bugs caught](#findings) · [Boundaries](#boundaries) · [Reproduce locally](#reproduce) · [Batch 2 roadmap](#batch-2)

<FormalVerificationTriadDiagram />

## Why combine three verification layers? {#method}

No single tool answers both “can 64-bit arithmetic in this Rust function overflow?” and “can three interleaved callbacks let an old receipt live one millisecond too long?”. Batch 1 locks three complementary techniques into one closed loop:

1. **Code layer: [Kani Rust Verifier](https://model-checking.github.io/kani/) (bounded [model checking](https://en.wikipedia.org/wiki/Model_checking) over [CBMC](https://www.cprover.org/cbmc/)).** Kani compiles the real production Rust functions, replaces inputs with symbolic values and hands them to the [CaDiCaL](https://github.com/arminbiere/cadical) SAT solver and the [Z3](https://github.com/Z3Prover/z3/releases/tag/z3-4.15.4) [SMT](https://en.wikipedia.org/wiki/Satisfiability_modulo_theories) solver to verify assertions, arithmetic overflow, memory safety and loop-unwinding bounds. Every proof lives behind `#[cfg(kani)]`—**logic is never copied into a shadow implementation to be proved**, and ordinary release builds never compile a single proof file. Each harness also asserts `kani::cover!` reachability witnesses so over-constrained assumptions can never disguise an unexecuted branch as a pass. Across all 40 harnesses, only `p1_visible_milliseconds` (mixed-width subtraction and whole-millisecond division) switches to Z3 after timing out on CaDiCaL; the other 39 run on CaDiCaL.
2. **Ordering layer: [TLA+](https://en.wikipedia.org/wiki/TLA%2B) and the [TLC model checker](https://docs.tlapl.us/using:tlc:start).** Single-step Rust proofs cannot see asynchronous packet reordering or concurrent read/write locks. TLA+ models one-shot tickets, roster changes, atomic switches, lock handoffs and frame-delivery checkpoints as state machines. TLC explores every reachable state in each finite configuration using breadth-first search (**11 configs**, **970,533 distinct states** summed across independent runs, every queue emptied, cross-checked with `-fp 1`) and requires **103 named path witnesses** to confirm that activation, expiry, revocation, grace windows and dual-callback interleavings are genuinely exercised.
3. **Alignment layer: shared replay traces and negative controls.** A spotless model means little if the implementation quietly diverges. Key scenarios are encoded once in JSON (`permit-traces.json`, `delivery-traces.json`, `switch-traces.json`, `handoff-traces.json`) and replayed step by step by both TLC and real Rust / C-FFI tests (**81 targeted replay tests** inside **125 passing library unit tests**). Deliberate negative controls that relax a boundary by 1 nanosecond or 1 millisecond, paired with **12 verification-harness self-tests** ([`test-verify.py`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/test-verify.py)), prove that missing harnesses, timeouts, unsatisfied covers or 1-ms drift are reliably caught.

To keep evidentiary strength unambiguous, every item uses a strict six-level verdict: **proven on implementation** (given stated preconditions), **model-checked (finite config only)**, **bounded check passed**, **regression passed**, **open**, or **failed**. Timeouts, skipped tests, unexpected unreachables or unhandled tool limitations never count as passing.

## Batch 1 (Phases 1–4): What has been verified? {#batch-1}

| Phase & IDs | Core protocol invariants | Kani harnesses / covers | Model & replay evidence | Source anchors |
| --- | --- | ---: | --- | --- |
| Phase 1 · `K1`, `R1` | Monotonic report counters, injective nonces, valid roster bitmaps and non-regressing conflict floors | 7 / 34 | Direct proofs on production Rust, zero stubs | [`reports/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/proofs.rs) · [`ledger/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/ledger/proofs.rs) |
| Phase 2 · `P1` | One-shot permit tickets, monotonic clock headroom, non-revivable permits and authorizations | 6 / 37 | 3 TLC configs; 8 shared traces (65 steps) | [`session/permit.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/permit.rs) · [`Permit.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Permit.tla) |
| Phase 3 · `V1`, `V2` | Single-use voice frame indices, disjoint 16-level tree intervals, pre-commit receive checks | 21 / 83 | Set induction + full-height tree checks; 86 shared delivery cases | [`ratchet.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/ratchet.rs) · [`tree/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/tree/proofs.rs) · [`Delivery.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Delivery.tla) |
| Phase 4 · `A1`, `A2` & `K1`/`R1` rollover | Candidate isolation, atomic switching, first-permit threshold, 5-checkpoint handoff & cross-round reports | 6 / 49 | 7 TLC configs; 1,560 rosters, 29 switch traces (241 steps), 120 handoff cases | [`Switch.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Switch.tla) · [`Handoff.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Handoff.tla) · [`rotation/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/rotation/proofs.rs) |

### Phase 1 · Report sequence numbers, nonces and revisions (K1 / R1) {#phase-1}

Per-peer verification reports travel encrypted under AES-256-GCM. Following [RFC 5116 §3.1](https://www.rfc-editor.org/rfc/rfc5116.html#section-3.1), a directional key must never reuse a nonce, and no peer should ever clear a verification conflict with an older or malformed bitmap.

Phase 1 runs 7 Kani harnesses (34 covers, zero function stubs, independent `u128` expected-value arithmetic) directly against [`reports.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports.rs) and [`ledger.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/ledger.rs):

- **Strict counters and injective nonces (K1).** `Window::reserve` starts at 0, increments by exactly 1 on each successful allocation, and rejects without mutating the counter at `u64::MAX`. Across all `u64` pairs (covering `0`, `1` and `u64::MAX`), `Direction::nonce` produces equal 12-byte nonces if and only if the counters are equal, with four leading zero bytes followed by big-endian encoding of the counter.
- **Valid bitmaps and local revisions (R1).** For any roster size `1 ≤ n ≤ 10` and full `u16` mask, set membership independently checks that only indices below `n` and distinct from the sender may be set, separating an uninitialized row from a valid all-zero mask. Local writes start at revision 1, remain idempotent on unchanged masks, increment by exactly 1 on changes, and reject illegal bits or exhausted revisions without modifying state.
- **Monotonic floors and sticky conflicts (R1).** `Floor::accept` preserves the highest revision for authenticated peer rows; equal-revision differing bitmaps lock the peer into conflict, which neither older rows nor the original value at that revision can clear—only a strictly higher valid revision lifts conflict. A bounded write-back check (`r1_ledger_commits_only_successful_writes`) confirms rejected `Ledger::set` calls leave published revisions, visible rows and candidate rows intact.

### Phase 2 · One-shot tickets, monotonic clocks and permit deadlines (P1) {#phase-2}

During a live call, clients renew media permits roughly every second with a maximum lifetime of three seconds. If a delayed reply arrives after a newer request—or if device sleep pushes the monotonic clock past a deadline—the core must reject cleanly and never revive an expired round.

Phase 2 factors the pure time and ticket rules into private production helper [`voice/session/permit.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/permit.rs) (with whole-millisecond flooring consolidated into [`clock.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/clock.rs) in Phase 4), verifying 6 Kani harnesses (37 covers), 3 TLC configs and 8 shared traces totaling 65 steps:

- **Continuous clock and deadline arithmetic.** `Session::sample` enforces a non-decreasing continuous clock (including device sleep) with at least 121 seconds of headroom below `u64::MAX` to preclude nanosecond overflow; missing, rolled-back or out-of-range reads immediately close the session. Permits strictly require `1 ≤ ttl_ms ≤ 3000` and `refresh_ms = 1000`, computing `min(request_time + ttl_ms × 10⁶, auth, hard)`. Expired authorizations can never be revived, and tighter authorizations can only shorten existing permits.
- **One-shot ticket discipline.** Each new op 64 request replaces any pending ticket, late replies cannot consume a newer ticket, and each ticket succeeds at most once. Even when op 65 fails CBOR decoding before reaching `finish_permit`, an identifiable matching 32-byte ticket is still canceled.
- **Signature cross-layer trace (`renew-at-expiry` vs `renew-before-expiry`).** In [`permit-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/permit-traces.json), tickets A and B are issued at 0 ms and 500 ms; a late reply for A at 600 ms is rejected without touching B; B installs a permit ending at 2,000 ms; ticket C is requested at 1,900 ms. When C’s 3,000 ms reply begins processing at 1,999 ms, **a final clock sample at exactly 2,000 ms must reject and retire the round, whereas a final sample at 1,999 ms must succeed and renew to 4,900 ms**. Both traces execute step-for-step identically in TLC (`PermitReplay`) and real Rust control calls ([`permit_replay.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/tests/permit_replay.rs)).

### Phase 3 · Voice key tree replay protection and pre-commit checks (V1 / V2) {#phase-3}

Chirp’s [16-level binary voice key tree](/en/reference/e2ee-v6#binary-key-tree) spans 65,536 frame indices (0 through 65,535) per round with a 32-slot, 500-millisecond late-frame window. Phase 3 represents the largest proof block in Batch 1, spanning 21 Kani harnesses (83 covers) and 86 shared delivery cases:

- **Arbitrary-step induction on the set specification (V1).** An independent set model ([`verification/mls/ratchet.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/ratchet.rs)) tracks only `next`, a map `late` of gap deadlines, and a ghost `spent` set. Five Kani harnesses prove inductively from the initial state and any valid pre-state that send allocation never rewinds (even after cancel or rebind) and halts at 65,536; newly skipped gaps live 500 ms from first skip without extension; any two surviving late indices lie within 32 of each other and therefore map injectively into the 32-slot ring; and once spent, no frame index can ever become admissible again.
- **Full 16-level production tree checks (V1).** [`voice/tree/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/tree/proofs.rs) keeps all 16 levels intact across 13 harnesses covering the 17 future subtree slots (disjoint, gap-free coverage of `[next, 65536)`), single-level descent, forward trial, recursive gap caching (`Cache::visit`), cancellation, 32-slot expiry scanning and slot zeroization. Documented function stubs (`derive_root`, `derive_children`, `one_level`, `observe_cache`, `stage_leaf`, `stage_gaps`, `discard`) keep solver times bounded, leaving a full mechanical [refinement](https://en.wikipedia.org/wiki/Refinement_(computing)) proof from the concrete tree to the set model open as a future [Verus](https://github.com/verus-lang/verus) pilot. The team also documented a Kani/CBMC symbolic array-indexing discrepancy encountered during `v1_cache_induction`, resolved in the formal proof via explicit slot enumeration and cross-checked natively across all 65,536 leaf indices × 4 deadlines (**262,144 concrete reads**, all matching).
- **Dual-round authentication and pre-commit gating (V2).** During a rotation grace window, [`Binding::process_frame`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session.rs) may try both the active and previous rounds. [`Delivery.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Delivery.tla) and [`delivery_replay.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/tests/delivery_replay.rs) replay the same 86 cases in [`delivery-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/delivery-traces.json), verifying zero-match safety, dual-match rejection without consuming either tree, no consumption on pre-commit failure, and no rollback on post-commit rejection. Separate proofs verify that authenticated audio progress advances the receive tree even when display echoes expire, UI display never grants media permission, and audio echoes permit `>=` last seen while trust-report echoes require strictly `>`. **This check directly uncovered the premature frame-consumption bug detailed below.**

### Phase 4 · Atomic rotation, delivery receipts and cross-round reports (A1 / A2) {#phase-4}

Phase 4 zooms out to the full room lifecycle: isolating staged candidates from live media, handing over the first permit cleanly on same-roster rotation, enforcing receipt limits right up to playback across concurrent callbacks, and guarding cross-round verification reports.

This phase adds 6 Kani harnesses (49 covers, zero new stubs) and 7 TLC configurations totaling **504,304 distinct states** and **77 path witnesses**, paired with shared replays and live multi-threaded / real-clock regressions:

- **Roster transitions and atomic switching (A1).** [`Targets.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Targets.tla) and Rust enumerate 1,560 combinations of prior/target rosters, active-round presence, target kinds, revisions and identity substitutions, confirming exactly 34 are permitted (distinguishing history-free newcomers from incumbents). [`Switch.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Switch.tla) and 29 switch traces totaling 241 steps ([`switch-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/switch-traces.json)) verify candidate isolation, unshiftable 120-second hard cutoffs from the first op 63, retry-resistant anchors on first ops 74/75/68, write-lock rechecks at commit, the **1,001-whole-millisecond threshold** for bundled first permits (`999 ms` and `1,000 ms` activate without a bundled permit; `1,001 ms` installs both the first permit and initial proof; subsequent op 65 renewals never revive a missing initial proof), and permanent teardown on op 69 suspension, removal, leave or revocation even if strong handles remain alive.
- **Five-checkpoint handoff and concurrent callbacks (A2).** [`Handoff.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Handoff.tla) models microsecond time across `process → commit → post → ffi → host` for up to three rounds and two concurrent directional callbacks (`HandoffMC`, `HandoffPair`) plus 120 shared cases ([`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/handoff-traces.json)), checking waiting writers, unbind/rebind, double switches, revocation, zeroing of `written` / receipt / source outputs on failure, and **freezing the active-round limit at receipt issue time**—which caught and fixed the second real bug.
- **K1 send retries and R1 cross-round rollover.** Proofs and replays confirm `Active::send` spends each direction’s counter before sealing so a second-peer failure never rewinds the first peer’s sequence (observed sequence pairs `(1,1)` → `(2,skipped)` → `(3,2)` → `(4,3)`), candidate and rotation-supplement retries reuse exact cached bytes without resealing, and exhausted audio-status counters may only resend the final cached ciphertext. On cross-round rollover ([`rollover.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/ledger/rollover.rs)), mandatory ready-row conflicts reject candidate activation even if a supplement has a higher revision, same-roster retirement retains conflict floors while genuine membership changes start fresh, and `Floor::display` hides peer bitmaps whenever a conflict exists or remaining evidence drops below 1 whole millisecond.
- **Real-thread and wall-clock regressions.** Alongside symbolic proofs, release builds passed 32 consecutive runs of 3 multi-threaded handoff tests and 10 runs of concurrent renewal-vs-switch lock ordering. Isolated three-member wall-clock soak runs (`TestWaitingVoiceControl`, 8 scheduled rotations total across two runs) recorded peak inter-frame gaps of 23.69–24.47 ms with zero gaps ≥ 100 ms and zero send/receive drops. Go `-race` suites passed across 11 room/waiting/10-member simulations, 3 fault/waiting suites and 15 `TestScheduledRotationEcho` scenarios (644 directions: 598 zero-gap; 46 late-activating directions under 300 ms RTT + 200 ms stagger trailed initial proof by 105–116 ms while remaining inside the first permit, properly staying pending under R1 until a fresh echo arrived).

::: details Full Batch 1 catalog: all 40 Kani harnesses and 11 TLC configurations

Every figure below matches `evidence/summary.json` from the reproducible snapshot. The 40 Kani harnesses ran 12,708 underlying checks (12,608 passed, 100 reviewed library-internal unreachable guards, zero unreachable project assertions) and satisfied all 203 reachability covers.

**Kani proof harnesses (40 total)**

| Phase | Harness | Solver | Unwind | Covers | Stubs |
| --- | --- | --- | ---: | ---: | --- |
| 01 · K1 | `reports::ledger::proofs::k1_reserve_advances_or_stops` | CaDiCaL | 33 | 3 | None |
| 01 · K1 | `reports::proofs::k1_nonce_encoding_and_injectivity` | CaDiCaL | 33 | 3 | None |
| 01 · R1 | `reports::proofs::r1_peers_in_roster_order` | CaDiCaL | 11 | 2 | None |
| 01 · R1 | `reports::proofs::r1_allowed_and_validate` | CaDiCaL | 33 | 5 | None |
| 01 · R1 | `reports::proofs::r1_set_local_revision` | CaDiCaL | 33 | 7 | None |
| 01 · R1 | `reports::ledger::proofs::r1_floor_preserves_highest_revision_and_conflicts` | CaDiCaL | 33 | 8 | None |
| 01 · R1 | `reports::ledger::proofs::r1_ledger_commits_only_successful_writes` | CaDiCaL | 49 | 6 | None |
| 02 · P1 | `voice::session::proofs::p1_clock_sample` | CaDiCaL | 33 | 5 | None |
| 02 · P1 | `voice::session::proofs::p1_claim_and_cancel` | CaDiCaL | 33 | 5 | None |
| 02 · P1 | `voice::session::proofs::p1_permit_deadline` | CaDiCaL | 33 | 7 | None |
| 02 · P1 | `voice::session::proofs::p1_commit_boundaries` | CaDiCaL | 33 | 8 | None |
| 02 · P1 | `voice::session::proofs::p1_authorization` | CaDiCaL | 33 | 7 | None |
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
| 03 · V1 | `voice::tree::proofs::v1_cache_induction` | CaDiCaL | 65 | 4 | `derive_children` |
| 03 · V1 | `voice::tree::proofs::v1_advance_future` | CaDiCaL | 18 | 4 | `discard`, `observe_cache` |
| 03 · V1 | `voice::tree::proofs::v1_cancel` | CaDiCaL | 33 | 3 | `discard` |
| 03 · V1 | `voice::tree::proofs::v1_expire_slot` | CaDiCaL | 33 | 3 | None |
| 03 · V1 | `voice::tree::proofs::v1_expire` | CaDiCaL | 33 | 3 | `discard` |
| 03 · V1 | `voice::tree::proofs::v1_tree_operations` | CaDiCaL | 33 | 14 | `discard`, `stage_leaf`, `stage_gaps` |
| 03 · V2 | `voice::session::proofs::v2_receive_commit` | CaDiCaL | 33 | 8 | None |
| 03 · V2 | `voice::progress::proofs::v2_progress_and_display` | CaDiCaL | 33 | 7 | None |
| 03 · V2 | `reports::ledger::proofs::v2_strict_report_echo` | CaDiCaL | 33 | 5 | None |
| 04 · K1 | `reports::ledger::proofs::k1_send_spends_each_attempt` | CaDiCaL | 33 | 6 | None |
| 04 · R1 | `reports::ledger::proofs::r1_merge_rechecks_the_live_floor` | CaDiCaL | 49 | 5 | None |
| 04 · R1 | `reports::ledger::proofs::r1_peer_display_requires_evidence` | CaDiCaL | 33 | 6 | None |
| 04 · A1 | `reports::rotation::proofs::a1_rotation_limits` | CaDiCaL | 33 | 15 | None |
| 04 · A1 | `voice::session::proofs::a1_first_grant_at_commit` | CaDiCaL | 33 | 9 | None |
| 04 · A2 | `voice::session::proofs::a2_receipt_limits_and_generation` | CaDiCaL | 33 | 8 | None |

**TLC finite-model configurations (11 total, all queues = 0, matching `-fp 1` cross-check)**

| Configuration | Phase | Initial | Generated | Distinct | Depth | Witnesses |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `PermitMC.cfg` | 02 · P1 | 1 | 2,744,228 | 106,702 | 13 | 7 |
| `PermitAuth.cfg` | 02 · P1 | 1 | 8,506,038 | 358,977 | 18 | 8 |
| `PermitReplay.cfg` | 02 · P1 | 8 | 81 | 73 | 13 | 0 |
| `Delivery.cfg` | 03 · V2 | 86 | 563 | 477 | 8 | 11 |
| `Targets.cfg` | 04 · A1 | 1,560 | 3,120 | 1,560 | 1 | 0 |
| `SwitchReplay.cfg` | 04 · A1 | 29 | 299 | 270 | 15 | 0 |
| `SwitchMC.cfg` | 04 · A1 | 10 | 46,416 | 3,299 | 11 | 20 |
| `SwitchRotate.cfg` | 04 · A1 | 6 | 660,904 | 43,149 | 12 | 22 |
| `HandoffReplay.cfg` | 04 · A2 | 120 | 748 | 628 | 6 | 0 |
| `HandoffMC.cfg` | 04 · A2 | 9 | 271,404 | 131,374 | 10 | 17 |
| `HandoffPair.cfg` | 04 · A2 | 2 | 701,268 | 324,024 | 15 | 18 |
:::

## What real bugs did formal verification catch? {#findings}

The clearest payoff of formal verification is that it caught two subtle timing bugs that standard tests had missed. Both are fixed and locked into regression suites; toggle between them below to inspect the exact before-and-after behavior:

<VerificationBugsDiagram />

1. **Caught in Phase 3: premature leaf consumption on final-sample failure.** On the baseline source (`5b5503b1` / `8dcbd9f`), `Binding::process_frame` performed a fifth final clock read after passing its fourth check. If an unbind (`rx, 1, sample`) or an earlier active-round permit expiry (`rx, 2, activeEnd`) occurred right during that fifth sample, the call returned a rejection and zeroed output, **yet had already executed `Tree::commit`**—advancing `next` from 0 to 1 or evicting a still-valid late frame. Adding [`Receipt::check_receive_commit`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session.rs#L275-L289) before `Tree::commit` rechecks frame admissibility, source/authorization limits, active-round deadline and binding generation together. In an isolated A/B comparison on the baseline tree, the 86 shared delivery cases jumped from **74 passing / 12 failing** to **86 passing / 0 failing** with that single fix alone.
2. **Caught in Phase 4: ordinary renewal extending an already-issued previous-round receipt.** Suppose the previous round’s grace window runs to 1,000 ms while the new active round starts with a shorter 250 ms permit. A previous-round frame authenticated at 0 ms must respect both bounds; yet when op 65 renewed the active round at 100 ms, the prior implementation (`c3b46fce`) rechecked against the newly renewed active deadline and reported **900 ms** remaining on the already-in-flight receipt. The fix has [`Receipt::for_delivery`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session.rs#L251-L256) freeze `min(receipt.until, active.deadline())` before releasing the read guard, while rechecks take the earliest live bound so a receipt can only shorten, never lengthen: at 100 ms only **150 ms** remain; at 249.999 ms `chirp_voice_valid_source` returns status 2 and zeroes outputs because less than 1 whole millisecond remains; at 250 ms the receipt expires. If the previous round’s grace window is still live, a fresh frame arriving at 250 ms can still authenticate and receive its own 750 ms receipt. As a negative control, mutating the expected value in [`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/handoff-traces.json#L13) from 150 to 151 caused both TLC and Rust replay to fail immediately—confirming 1-millisecond sensitivity.

## What is proven—and what stays outside the boundary? {#boundaries}

Formal verification is valuable only when its scope is stated as candidly as its results. Passing finite models and bounded proofs does not mean an entire application is unconditionally secure:

| Layer | Verified in this suite | Explicit assumptions & out-of-scope items |
| --- | --- | --- |
| Shared Rust core | Input validation, state transitions, deadline arithmetic, sequence/bitmap rules, context binding and zeroed failure outputs | Trusts `rustc`, Kani and CBMC semantics for the used Rust subset; full unbounded refinement between the 16-level concrete tree and the set specification remains open (Verus candidate) |
| Crypto primitives & RNG | Key purpose, direction, sequence numbers and call counts across both success and authentication failure | Trusts OpenMLS, rustls, cryptographic primitives pinned in `Cargo.lock` and the OS CSPRNG to satisfy their contracts; does not prove mathematical hardness of ML-KEM-1024, ML-DSA-87 or AES-256-GCM |
| Go room coordination | Tolerates packet loss, delay, duplicates, wrong-round replies and staggered activation over an ordered local decision stream | Go handles quorum agreement, eligibility and transactions while Rust sees only per-device material; finite TLC bounds (1–3 peers, ≤ 3 rounds, 2 callbacks) do not extrapolate to 10 peers or arbitrary scheduling |
| Host & clocks | Continuous clocks including sleep, covering jumps, failures, rollback and upper bounds; certificate Unix seconds modeled separately | Trusts the host to obey C-FFI pointer, ownership, ref-count and receipt-recheck contracts; stops at Rust checkpoints and does not cover speakers, network delivery, CPU register remanence, constant-time execution or physical side channels |

Full Kani and TLC runs were executed on Apple silicon macOS (`aarch64-apple-darwin`). iOS (device and simulator), Android (arm64 / x86_64) and Windows (x64) were verified for build isolation via `cargo check --locked --lib`, confirming zero proof, replay or vector files enter production dependencies and that all 18 exported `chirp_*` C ABI symbols match `ChirpMLSNative.h`. See [security boundaries](/en/reference/security) and [checks and evidence](/en/reference/security-audit) for runtime and deployment limits.

## Reproduce locally and verify input fingerprints {#reproduce}

No account, server, signing key or client installer is required to reproduce Batch 1 from scratch on the public source tree.

### Prerequisites and full rerun {#setup}

On macOS or Linux, install Python 3.8+, Git, `curl`, [rustup](https://rustup.rs/) with the pinned Rust `1.101.0` toolchain, a native C toolchain and Java capable of running TLC (reference runs used OpenJDK 25; on macOS the runner also detects JDKs bundled with IDEs such as Android Studio, or honors `JAVA_HOME`).

Check out the exact public commit carrying Batch 1 and run the full verifier and self-tests from the repository root:

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-verify &&
cd chirp-verify &&
git switch --detach dbbf315264f16504692c45c0d33b8eb3cd21fe16 &&
python3 verification/mls/verify.py --setup &&
python3 -B verification/mls/test-verify.py
```

The first run with `--setup` downloads and SHA-256-verifies [Kani 0.69.0](https://github.com/model-checking/kani/releases/tag/kani-0.69.0), [TLC v1.8.0](https://github.com/tlaplus/tlaplus/releases/tag/v1.8.0) and [Z3 4.15.4](https://github.com/Z3Prover/z3/releases/tag/z3-4.15.4) (pinned for macOS arm64/x64 and Linux arm64/x64 with glibc 2.34/2.39+), installs `beta-2026-12-22` alongside your existing toolchains without changing your default Rust version, and stores all artifacts under `.build/verification-mls/`. From an empty project cache on Apple silicon macOS, setup, all 40 Kani proofs, 11 TLC configs, 81 Rust replays and 12 self-tests took roughly **18 minutes 28 seconds** (1,108 s; warm cache 1,082 s).

Both commands must exit `0`: the first ends with `PASS kani + tlc + replay`, and the second ends with `Ran 12 tests` and `OK`. Omit `--setup` on subsequent runs; for focused debugging you may pass `--only replay`, `--only tlc` or `--only kani` (partial runs never replace a full verification pass).

### Compare both SHA-256 input digests {#fingerprints}

[`verify.py`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/verify.py) checks that none of the **84 verification inputs** mutate during execution and prints two SHA-256 digests. On `dbbf315`, they must match verbatim:

| Input set (84 files total) | Reference SHA-256 digest |
| --- | --- |
| Native Rust sources, Kani proofs, C header, `rust-toolchain.toml`, `Cargo.toml` and `Cargo.lock` | `6e9fb57115d79f345b5edd2d10d3fc2e75668e7bfee274900a8c6debbb7d093c` |
| Verification scripts, TLA+ models and configs, `ratchet.rs` spec, shared JSON traces and native test vectors | `c4415cf0ffa6099aca6d81fa3d98f69c768de2066c92e8d47a25d6152b6c3af3` |

If you also inspect the standalone offline verification archive (`Chirp-Verification-1-4-6e9fb571-c4415cf0`, containing the 84 raw input files, `evidence/SHA256SUMS`, `evidence/summary.json` and offline `REPORT.html`), place it beside a full checkout and run `shasum -a 256 -c ../Chirp-Verification-1-4-6e9fb571-c4415cf0/evidence/SHA256SUMS` (or `sha256sum -c` on Linux) to confirm all 84 files report `OK` before running the full verifier.

### Optional: all 125 Rust unit tests and release-build isolation {#unit-tests}

While `verify.py` selects the 81 designated replay tests, you can run all **125** Rust library unit tests in the same workspace:

```sh
CARGO_HOME="$PWD/.build/cargo-home" \
  cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml --lib -- --format pretty
```

To confirm release-build isolation, run `cargo build --locked --release --lib --manifest-path Client/apple/MLS/native/Cargo.toml` and check the emitted `.d` dependency file: it must list production modules (`ledger.rs`, `permit.rs`, `tree.rs`, `rotation.rs`, `voice/ffi.rs`) and contain zero references to `proofs.rs`, `_replay.rs`, `rollover.rs`, `ratchet.rs` or `*-traces.json`.

## Batch 2 (Phase 5): What comes next? {#batch-2}

With Batch 1 securing report counters, permit timing, the voice ratchet and atomic rotation, **Batch 2 (Phase 5, baseline `b9c79a5f` / `dbbf3152`, estimated 31–55 person-days)** is planned across six tracks and 15 tasks covering the rest of the shared Rust core:

1. **Baseline freeze and complete key-usage inventory (5.01–5.02).** Trace every export forward from `Room::build_once` ([RFC 9420 §8.5](https://www.rfc-editor.org/rfc/rfc9420.html#section-8.5)) and backward from `crypto::seal`, voice framing and the TLS record layer to catalog every label, context, direction and nonce source—verifying unique `(logical key, nonce)` usage across chat, reports, supplements, voice, `pqKK`, recovery and TLS ([RFC 5116 §3.1](https://www.rfc-editor.org/rfc/rfc5116.html#section-3.1)).
2. **Chat send chain, 16 KiB packet bounds and receive delivery (5.03–5.04).** Verify `Sender::step/advance`, `Round::seal/open`, `Chat::message` and `Session::check_chat` across 1–10 peers, 0/1/4096/4097-byte UTF-8 bodies, CBOR length boundaries, the 16 KiB packet cap and `u64::MAX - 1`, backed by the first shared chat replay trace driving TLC and control ops 57–59.
3. **Cross-purpose and cross-round keying for reports and voice (5.05–5.06).** Connect K1 and V1 directly to actual key-derivation inputs, random IVs, AAD and round-switch zeroization.
4. **Pairwise `pqKK`, short-code `SAS` and ProVerif protocol proofs (5.07–5.09).** Verify [Noise-style](https://noiseprotocol.org/noise.html) three-step `pqKK` state transitions (ops 41–43) and ordinary vs candidate-pairing `SAS` outputs (ops 30–38, ensuring candidate mode exports a 32-byte pairing key at most once after local match and mutual confirmation), alongside independent **[ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/)** models proving session agreement, directional correspondence and key secrecy under ideal primitives and manual comparison.
5. **Identity status, post-quantum tunnel and v2 recovery files (5.10–5.12).** Separate valid signatures from access permission (bans, revocations, revision floors and Unix-second clocks), verify [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) tunnel readiness and login channel binding (ops 20–28), and check v2 `.chirpkey` (96 B) and `.chirproot` (32 B) encryption plus bidirectional Rust–Go recovery interop.
6. **Deterministic CBOR, 60 control ops, C-FFI and Miri memory checks (5.13–5.15).** Document caller obligations for all 60 control operations in [ChirpMLSNative.h](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/include/ChirpMLSNative.h) and every production `unsafe` block; check [deterministic CBOR (RFC 8949)](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1) 256 KiB bounds, `0 / −1 / −2` return semantics and buffer ownership; run targeted **[Miri](https://github.com/rust-lang/miri)** checks alongside the real C bridge across all 18 exports, evaluate **[Loom](https://docs.rs/loom/latest/loom/)** for atomic generation/lock interleavings if needed, and close with a single-commit full rerun and maintainer sign-off.

::: details Phase 5 full 15-task plan and first shared chat trace

**Phase 5 task breakdown (planned, estimated 31–55 person-days)**

| Tasks | Target modules & deliverables | Est. days |
| --- | --- | ---: |
| 5.01 | Lock Phase 1–4 baseline, digests and precondition ownership | 1–2 |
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
