# Accent Lab

A small phone web app for practicing an American English accent.

- **Scoring:** Azure Speech pronunciation assessment, sound by sound, plus rhythm and intonation.
- **Coach voice:** an American Azure neural voice.
- **Your key:** you paste your own Azure Speech key in Setup. It is saved only in your browser and sent only to Microsoft.
- **Your data:** scores and progress stay in your browser. Recordings are never saved.
- **Cost:** use the Free F0 tier (5 audio hours and 500,000 voice characters a month) and it can never cost money.

It's a static site with no build step. `speech-sdk.min.js` is Microsoft's Speech SDK for JavaScript 1.53.0 (MIT license, see `speech-sdk-LICENSE.txt`).
