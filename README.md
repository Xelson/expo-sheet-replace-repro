# expo-sheet-replace-repro

Minimal repro: on iOS, a react-native-screens native-stack **`router.replace()` fired while an
`@expo/ui/swift-ui` `BottomSheet` (hosted on the outgoing screen) is still presented** tears the
live UIKit sheet presentation apart without coordination.

## Observable artifacts on the incoming screen

1. **Gray rectangle flash** — the sheet presentation's dimming/container layer flashes over the
   incoming screen just below the status bar for a few frames during the replace transition.
2. **Native frame corruption (historical, pre expo/expo#47713)** — a native view on the incoming
   screen got its UIView frame stomped to a huge rect while the Yoga/shadow-tree layout stayed
   correct (e.g. `onLayout` reports 94x94 but `measureInWindow` reports an enormous rect), and
   touches broke. `@expo/ui` 57.0.7 contains the #47713 touch fix; this repro still measures both
   values live on screen to show whether the geometry half persists.

## What the app does (fully autonomous, no taps needed)

- `app/index.tsx` (Screen A):
  - t = 1.5s — presents an `@expo/ui/swift-ui` `BottomSheet` (`Host` > `BottomSheet` > `Group`
    with `presentationDetents([{ height: 280 }])` + `background('#00000080')` > `RNHostView`
    wrapping a react-native `<View>` with `<Text>` and a `<Pressable>`). The `RNHostView`
    wrapping RN content is essential — it is the codepath that attaches
    `RCTSurfaceTouchHandler`.
  - t = 3.0s — calls `router.replace('/form')` **without closing the sheet**.
- `app/form.tsx` (Screen B, the victim):
  - A round 94x94 `Pressable` (tap to increment the counter) and a `TextInput`.
  - Instrumentation: `onLayout` records the Yoga size; `measureInWindow` polls the UIView frame
    every 500ms for 5s. Both are rendered live as text (`yoga: 94x94` / `native: WxH @ (x,y)`),
    with a red **MISMATCH!** label if they diverge by more than 2pt — so frame corruption is
    self-evident in a screenshot with zero interaction.

### Control case

Flip `CLOSE_SHEET_FIRST` to `true` at the top of `app/index.tsx`: the sheet is dismissed and the
app waits 700ms before the replace. That sequence is clean — no gray flash, no mismatch.

## Steps to reproduce

```sh
npm install --legacy-peer-deps
npx expo run:ios
# watch the simulator: Screen A -> sheet slides up -> replace -> Screen B
```

## Expected

`replace` while a sheet is presented should coordinate with (dismiss) the presentation before the
outgoing screen is torn down. The incoming screen should render with no leftover presentation
layers and correct native geometry.

## Actual (verified on the versions below, screenshots in `docs/`)

1. **Uncoordinated presentation teardown.** For a few frames after the replace, the incoming
   Screen B is rendered *inside the sheet presentation's container* — rounded bottom corners
   with the presentation's gray backdrop layer visible behind it
   (`docs/03-replace-transition-b-in-sheet-container.png`).
2. **Native frame corruption — still present, and now invisible to JS.** Screen B's round
   94x94 `Pressable` is actually rendered as a **94 x 209pt capsule** (height stomped to 2.2x,
   measured from screenshot pixels; origin and width stay correct). It covers the `TextInput`
   below it and **persists indefinitely** (still corrupted 12s later,
   `docs/04-screen-b-frame-corrupted.png` / `docs/05-screen-b-still-corrupted-12s-later.png`).
   Crucially, the on-screen
   instrumentation shows `yoga: 94x94`, `native: 94x94 @ (154,216)`, "yoga/native agree" —
   on the New Architecture `measureInWindow` answers from the shadow tree, so JS-side
   measurement can no longer detect that the actual UIKit view frame is wrong. Only the pixels
   show it.

Both artifacts reproduced deterministically on every run.

The `CLOSE_SHEET_FIRST = true` control case is clean (verified,
`docs/06-control-close-sheet-first-clean.png`): no teardown artifacts, the Pressable renders
at exactly 94x94 and the labels agree with the pixels.

## Environment (versions this repro was built/verified with)

| component | version |
| --- | --- |
| expo | 57.0.7 (SDK 57) |
| @expo/ui | 57.0.7 |
| expo-router | 57.0.7 |
| react-native | 0.86.0 |
| react-native-screens | 4.25.2 |
| react | 19.2.3 |
| iOS simulator | iPhone 17 Pro, iOS 26.5 |
| Xcode | 26.5 (17F42) |
| macOS | 26.4 |

Screenshots from the automated run are in `docs/`.
