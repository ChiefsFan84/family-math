# Family Math

A math practice app for Tate. Adding, subtracting, multiplying, and dividing.
Pick the numbers, pick how high to go, then pick a game: Standard, Speed, or Multiple Choice.

## How to run it on the iPhone (Expo Go)

One time setup:
1. On the PC, install Node.js (the "LTS" version) from https://nodejs.org
2. On the iPhone, install **Expo Go** from the App Store (free).

Every time you want to run it:
1. Open this `tate-math` folder in File Explorer.
2. Click the address bar at the top, type `cmd`, and press Enter. A black window opens.
3. First time only, type: `npm install` and press Enter. Wait for it to finish.
4. Type: `npx expo start` and press Enter. A QR code shows up.
5. Open the iPhone Camera and point it at the QR code. Tap the link. It opens in Expo Go.

The phone and PC must be on the same Wi-Fi. If Windows asks about the firewall, click Allow.
If the phone can't connect, stop it (Ctrl + C) and try: `npx expo start --tunnel`

The PC has to stay on with that window open while Tate plays.

## Voice answers
Voice works in the web version only (Chrome or Safari, on an https link). Expo Go can't do speech
recognition. To try it on the PC: run `npx expo start --web` and use Chrome. The "Tap to talk"
button shows up on the play screen.

## Files
- `App.js` : all the screens
- `src/problems.js` : makes the math problems and the multiple choice answers
- `src/voice.js` : speak-your-answer (web only)
