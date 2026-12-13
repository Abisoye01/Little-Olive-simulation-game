# Little Olive

Little Olive is a browser-playable 3D restaurant and neighborhood game. It
includes a Firebase/LiveKit integration scaffold for accounts and friend-only
social features; online play requires the setup and deployment below.

## Play

- **City:** use WASD or the touch stick to walk. Choose a place to see a gold
  route marker, follow the marker, then press **E** when you arrive. Cancel a
  route at any time.
- **Restaurant:** open for the day, greet walk-in guests, and cook their orders.
  Selecting an order takes your character to the stove; you can cancel the trip.
- **Market:** buy ingredients and outfits.
- **Home:** add furniture to your apartment.
- **Profile:** change your name and appearance.
- **Neighbors:** create an email account, verify it, find players by username,
  send and accept friend requests, message accepted friends, and block or report
  players. Voice/video calls are restricted to accepted friends who both
  self-report an age of 16 or older. Signed-in players can spend online Sparks
  at the market and send Sparks to accepted friends. The owner account can grant
  Sparks to any player by username without spending its own balance.
- Use **Shift** to run, drag the mouse to look around, and the on-screen controls
  on touch devices.

Game progress is saved in this browser's local storage. Account details and
social data use Firebase when configured; passwords are handled only by Firebase
Authentication and are never saved in the game.
The signed-in Sparks wallet syncs through Firestore. Shop purchases use Sparks
when the online balance covers the price, then fall back to local cash. Game
inventory and cooking progress remain local to the browser.

## Enable online social features

These features are not live until you configure and deploy your own services.
Use a recent Node.js LTS and Firebase CLI.

1. Create a Firebase project and web app. Enable **Email/Password** sign-in in
   Firebase Authentication, configure its email verification templates, and
   create a Cloud Firestore database.
2. Copy the web app's `apiKey`, `authDomain`, `projectId`, and `appId` into
   `assets/firebase-config.js`. These are public client identifiers, not server
   secrets. Never put passwords or service-account credentials in that file.
3. Create a LiveKit project. Store its `wss://` server URL, API key, and API
   secret as Firebase Functions secrets; do not put LiveKit credentials in the
   browser.
4. From the project root, select your Firebase project, install the Functions
   dependencies with `npm install --prefix functions`, then set the secrets:

   ```text
   firebase use YOUR_FIREBASE_PROJECT_ID
   firebase functions:secrets:set LIVEKIT_URL
   firebase functions:secrets:set LIVEKIT_API_KEY
   firebase functions:secrets:set LIVEKIT_API_SECRET
   firebase deploy --only firestore:rules,firestore:indexes,functions
   ```

5. Serve the game from an authorized HTTPS origin. Email auth, Firebase and
   browser camera/microphone permissions do not work reliably from `file://`.
   Test with two separate accounts and devices before sharing the site.

The verified owner Firebase account specified in `firestore.rules` is the sole
Sparks administrator. Firestore rules enforce this identity; the admin panel
shown in the browser is not the security boundary. Grants, transfers, and shop
spending are logged and applied atomically. Transfers are limited to accepted
friends and cannot exceed the sender's balance. Currency uses exact safe
integers, with a per-wallet technical ceiling of 9,007,199,254,740,991 Sparks;
the owner can grant currency without deducting from their own balance.

Age bands are self-reported, not independently verified. Reports are stored
privately for moderation, but this project does not include a moderation
dashboard or an age-assurance provider. Calls need a supported browser, HTTPS,
camera/microphone permission, and a configured LiveKit service. Do not treat
the current browser implementation as a native VR or Unity multiplayer build.

## Scope and assets

The browser game uses the locally bundled Three.js r152.2 runtime in
`assets/vendor/three.min.js` (MIT license: `assets/vendor/THREE-LICENSE.txt`).
The current neighborhood, furnishings, and characters are procedurally built
in the game; this version does not contain a production licensed 3D art pack.
Even with the social services deployed, game progress does not sync between
devices and players do not yet share the same live game world.

The separate `UnityProject/` directory is the planned native PC/mobile
development project. A Unity scene, production assets, online services, and
mobile builds remain future work; the browser version should not be mistaken
for those deliverables.
