# WhiskerWise

Expense-splitting / budgeting app (Splitwise-style). Built with Expo + React Native.

## Stack

- Expo SDK 56, React Native 0.85, React 19
- expo-router (file-based routing)
- TypeScript

## Get started

```bash
npm install
npm run ios      # or: android | web
```

## Structure

```
src/
  app/             # expo-router routes (screens / pages)
  components/
    atoms/         # smallest primitives (ThemedText, ThemedView, ExternalLink)
    molecules/     # composed UI (Collapsible)
    organisms/     # complex sections (AppTabs)
  hooks/           # shared hooks
  theme/           # design tokens (colors, spacing, fonts)
  global.css       # NativeWind / web styles
```

Components follow **atomic design**: build up from `atoms` → `molecules` → `organisms`; screens live in `src/app`.
