# LogBridge Expo Mobile

This Expo app is a React Native conversion of the existing PWA in `web/` with the same tracker features and data behavior:

- Load dynamic fields from `GET /fields`
- Save local mobile DB offline
- Add dated entries from those fields
- Show mobile DB output state
- Sync unsynced entries to `POST /sync` in the same text format
- Clear synced entries

## 1) Install dependencies

```bash
cd expo-mobile
npm install
```

## 2) Start backend server (from repo root)

```bash
npm start
```

## 3) Start Expo app

```bash
cd expo-mobile
npm start
```

Then open on Android/iOS using Expo Go.

## Important for physical devices

Set **Server URL** in the app to your machine LAN IP, for example:

`http://192.168.1.20:3000`

The backend and phone must be on the same network.

## Offline behavior

- Fields are cached locally after first successful load.
- Entries are always stored locally in AsyncStorage.
- Sync sends only unsynced entries.
- If offline, app keeps data and can sync later when network is available.
