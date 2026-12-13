# Little Olive: Restaurant Story

The existing browser game stays intact in the workspace root. This folder contains a separate **Unity source scaffold** targeting **Unity 6.7 LTS (6000.7.0f1)** and **URP**, with Android as the first mobile build target. It is not yet a complete or playable Unity project.

## Honest project status

Unity Hub 3.14.4 is installed. Unity Editor, URP, Android Build Support, licensed character/environment packs, and a playable Unity scene are **not installed or validated yet**. Hub's install screen was interrupted while the computer was in use. No Unity project, APK, 3D scene, online service, or production-ready art asset is claimed as finished.

This scaffold implements the first stage's **restaurant business rules and local save boundary**. It is not a finished game or a substitute for the requested 3D art. It is intentionally kept separate from the working browser game.

## Stage gates

### 0 — Toolchain and project gate

- Install the recommended Unity 6.7 LTS editor in Unity Hub.
- Include Android Build Support, Android SDK/NDK tools, and OpenJDK.
- Create the project from Unity's **Universal 3D (URP)** template; let the editor resolve its version-matched render-pipeline packages.
- Open `Assets/_Project/Scripts` in the generated project and run Unity's compile/import checks.
- Add or enable Unity Test Framework for the project, then run `LittleOlive.Restaurant.Tests` in the EditMode Test Runner.
- Build and run an Android Development Build on a real device before locking the mobile quality settings.

### 1 — Restaurant vertical slice

- Build a compact, handcrafted restaurant interior with a fully lit kitchen, front door, table service, and readable sight lines.
- Add an imported, licensed third-person avatar, walk/run controls, camera follow, and authored humanoid animation; no capsule mannequins as final characters.
- Bind a real customer arrival/seat/order/cooking/serve/leave loop to `RestaurantSimulation`.
- Add responsive mobile-first business UI, recipe/inventory panels, objective feedback, and save/load recovery.
- Verify each gate in the Unity Editor, desktop Play Mode, and a representative Android device before expanding scope.

### 2 — City foundation

- Add a small, performance-budgeted street block around the validated restaurant: walkable sidewalks, storefronts, street lighting, curated landscaping, and a simple minimap.
- Build residential, market, café, clothing shop, park, and recreation destinations as authored scenes/prefabs and interaction hooks. Do not claim a large explorable city until it is actually authored, profiled, and tested.
- Preserve the original 13+ audience target in the game's content, social features, privacy defaults, safety controls, and platform ratings.

### 3 — Progression, homes, and online

- Expand business hiring, vendor inventory, home/property ownership, furnishing, missions, clothing, and persistent account inventory.
- Design authoritative economy transactions, moderation/reporting, age-appropriate chat/privacy controls, service limits, reconnect/error handling, and cloud-backed persistence before public multiplayer tests.
- Integrate Unity Gaming Services only after the actual backend, account, privacy, moderation, operational-cost, and age-rating requirements are approved.

## Art and software procurement

Required software: Unity Hub + Unity 6.7 LTS, the Unity Universal 3D (URP) template, Android SDK/NDK + OpenJDK modules, an Android test device, and a source-control repository. iOS is not part of this first target; iOS release builds require macOS, Xcode, Apple signing, and separate device tests.

The character and world must use coherent, production-quality assets rather than placeholder primitives. Before downloading or importing any external pack, choose an avatar kit with a humanoid rig and locomotion/interaction animations; a modular restaurant/interior kit; a compatible city/foliage/road kit; and compatible food/prop materials. Check each asset's **actual Unity Asset Store or publisher EULA**, mobile redistribution terms, source/export restrictions, attribution requirements, and updates before purchase or bundling. Record the publisher, asset version, EULA, license owner, and imported files in the release inventory. No third-party art is included in this scaffold.

## Restaurant core

- Author `RestaurantCatalog` and `RecipeDefinition` assets in Unity; validate unique IDs and ingredient references before play.
- `RestaurantSimulation` owns prices, purchases, order generation, ingredient use, reputation, goals, upgrades, and daily settlement.
- `IRestaurantSaveStore` makes persistence replaceable. `JsonFileRestaurantSaveStore` keeps this first-stage save in the platform's local persistent-data directory; it is **not cloud sync or an online account**.
- UI and world actors should observe `StateChanged`, request actions from `RestaurantSimulation`, and treat its `RestaurantActionResult` as the gameplay authority.
- EditMode tests cover pantry reservation, arrival gates, serving/rewards, unsuccessful shift startup, and purchases. They are authored but cannot run until Unity and Unity Test Framework are installed.
- Before distributing builds, add schema migrations, save corruption/backup recovery, privacy-aware telemetry policy, input remapping, device-quality presets, and automated play-mode/device checks.

## Open in Unity

Install Unity 6.7 LTS and create a new **Universal 3D (URP)** project. Copy the `Assets/_Project` folder into that project, open it in the editor, then author the catalog and scene through Unity. The game does not yet include a generated scene, art packs, URP configuration, networking, or a runnable build; those are explicitly staged work, not completed features.
