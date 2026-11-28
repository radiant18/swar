# Swar 🎤

**Your voice, understood.**

Swar is a voice-first mobile web app for people in India whose speech is hard to understand: stroke survivors, oral cancer patients, people with cerebral palsy or Parkinson's, and people who stammer. They speak naturally in their own way. Swar works out what they mean and says it clearly for them, out loud and in big text, in the listener's language.

Team **alpha** · India Runs on Voice (Scaler × Wispr) · Round 2 · Theme: **Everyday access for all**

## The core flow
1. **Setup (with family):** the user says 10 everyday phrases ("paani chahiye", "dard ho raha hai"…) twice each. A family member listens, plays them back and taps **Confirm**, or corrects what each one means. This becomes their **personal phrase bank**.
2. **Talk:** the user holds one giant mic button and speaks, even if the speech is slurred, slow or repeated.
3. **Understand:** Swar compares the sound with **their own recordings** (not a generic voice model), then optionally adds Indian-language speech recognition and AI with context (where they are, time of day, what they said recently).
4. **Speak:**
   - **Sure:** shows "**I need water, please.**" in huge text and says it aloud.
   - **Not fully sure:** shows the top 3 guesses as big picture buttons. The tapped one is spoken.
   - **Unsure:** says nothing and offers *Say again* or *Type it*. It never guesses silently.
5. **Learn:** every confirmed sentence is saved as another example of how this person says it, so Swar gets better with use.

Also: 10 quick phrase buttons (work offline), a red **I need help** button (speaks for help twice, finds location, one tap to call or WhatsApp family), and settings for language, listener's language, voice speed, voice and text size.

## Why it works on speech other apps can't understand
Normal speech recognition is trained on typical voices, so it fails on dysarthric or broken speech. Swar doesn't need to understand *anyone's* speech, only **this one person's phrases**. It turns each recording into MFCC sound features (mean/variance normalised, plus deltas) and compares them with dynamic time warping, which handles slow or stretched speech. Confidence is **personal**: it is calibrated against how much this person's own repeats of a phrase vary.

**Test on generated Hindi speech** (10 phrases, 2 clean takes each as the phrase bank):

| Test input | Correct phrase ranked #1 | What Swar did |
|---|---|---|
| Slightly slower + light noise | 10/10 | Spoke directly (10/10) |
| Very slow, muffled, pitch-shifted, noisy (slurred-like) | 10/10 | Asked with 3 options, correct one first (10/10) |
| Same, said twice with a pause | 10/10 | Treated as one attempt |
| Phrases **not** in the bank | n/a | Never spoke a wrong sentence (4/4) |

After the family confirms a slurred phrase **once**, the same slurred input is understood and spoken directly.

## Run it (no keys needed)
```bash
npm install
npm run dev
```
Open http://localhost:3000 on a phone or in a mobile-sized browser window, and allow the microphone.

Without any keys, Swar runs fully **on-device**: voice matching in the browser and the phone's built-in voice. Optional keys (copy `.env.example` to `.env.local`):

| Key | Adds |
|---|---|
| `ANTHROPIC_API_KEY` | AI understanding with context (Claude), and translating custom phrases into the listener's language |
| `SARVAM_API_KEY` | Indian-language speech recognition (auto-detects mixed languages) and natural Indian voices |

## Privacy
Recordings, the phrase bank and settings are stored **only on the user's phone** (IndexedDB). Nothing is uploaded unless the optional speech recognition is switched on, and then only the single clip being understood is sent.

## Tech
Next.js 15 · React 19 · Tailwind 4 · Web Audio + MediaRecorder · in-browser MFCC + DTW · Claude API (optional) · Sarvam AI (optional) · PWA with an offline service worker

## Next steps (roadmap)
- **Their own voice:** rebuild the user's voice from old WhatsApp voice notes, with family consent, so Swar speaks as them.
- **Call mode:** speak the clear sentence into a live phone call.
- **50+ phrases**, shared phrase packs for hospitals and pharmacies, and encrypted backup for families.
- Pilots with speech therapists and cancer hospitals (voice banking before surgery).

## Team alpha
<!-- add team member names -->
