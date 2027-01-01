---
createdAt: '2026-12-24T22:24:00+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: A personal note from Chirp developer YouZiFeiLe.
---

# A Note from the Developer

<p class="coast-note-author">
  <img src="/chirp.png" width="36" height="36" alt="YouZiFeiLe" />
  <span>YouZiFeiLe</span>
</p>

**Getting friends who glaze over the moment someone says “public key” into a voice room—without cutting a single corner on security—nearly broke me while building Chirp V6.**

The original dream was simple enough: a genuine, end-to-end encrypted alternative to TeamSpeak that even the least tech-savvy friend could open and just use. In practice, usability and security sit on opposite ends of a very stubborn seesaw. For months, my routine was a loop of designing a scheme, writing it out, staring at it until I hated it, tearing it all down, and starting over again. Every screen, prompt, and button placement was tuned and retuned around one question: *would a friend pause here on their first try?*

The good news is that all the headaches eventually got tucked neatly behind the curtain. On the surface you just click and talk; underneath, Chirp quietly runs per-frame voice encryption, a dual-scale ratchet, and a nested post-quantum TLS 1.3 tunnel. I already did the suffering so you don’t have to.

I also pushed **deniability** as far as I reasonably could. What I still haven’t nailed is full privacy *from the server itself*—hiding metadata completely—and I plan to chip away at that as a long-term goal. To be completely honest, though, Chirp is built for tight-knit friend groups. Obsessing over total anonymity from the server inside a circle of buddies who talk every night has diminishing returns. In the real world, social engineering beats hackers every time—and no amount of cryptography can save you from the friend who uses your name as punctuation during a police interview. *(Kidding. Mostly.)*

Which brings us to the **security boundary**. Every end-to-end encrypted voice tool rests on one hard assumption: **every participant’s device must be trusted.** Once an endpoint is compromised, the finest cryptography in the world is just a punchline. If an attacker is already inside your computer, they can tap your microphone and snap a photo with your webcam—they aren’t going to waste an afternoon fighting post-quantum math. That’s the boundary every secure messenger shares. For the exact same reason, Chirp also can’t stop your friend from setting a voice recorder next to their speakers.

One last confession: **Chirp has not undergone an independent third-party security audit.** The reason is painfully simple—audits are very, very expensive. Knowing my own limits, I didn’t modify a single line of OpenMLS’s cryptographic core; I call the upstream crate directly to keep the odds of accidentally inventing a bug as low as possible, and I’ve kept the surrounding encryption glue as lean and boring as I could. Fewer moving parts, fewer places to trip. Batch 1 of the shared cryptographic core’s [formal verification](/en/reference/formal-verification) has now completed hardening, review, and sign-off, and I’ll continue publishing progress on the next batches openly in real time. For now, the design holds up in theory and remains unfalsified. I know transparency and candor can’t take the place of an independent third-party audit—but rest assured, Chirp never compromises on security.

If it helps you and your friends talk freely a little later into the night, every single scrapped draft was worth it.
