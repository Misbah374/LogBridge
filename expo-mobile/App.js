import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { StatusBar } from "expo-status-bar";

const STORAGE_KEYS = {
  mobileDB: "mobileDB",
  fields: "fields",
  serverUrl: "serverUrl"
};

// fallback server (you can change once and forget)
const DEFAULT_SERVER = "";

const PRIMARY_COLOR = "#023c69";

// ---------------- UTILS ----------------

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return `${d}-${m}-${y}`;
}

function toDateInput(date) {
  return date.toISOString().split("T")[0];
}

function createSyncPacket(db) {
  return db.filter(item => !item.synced);
}

function normalizeServerUrl(url = "") {
  return url.trim().replace(/\/+$/, "");
}

function renderDB(db) {
  let out = "MOBILE DB STATE:\n\n";

  db.forEach(item => {
    out += `Day: ${item.day}\n`;

    Object.keys(item.data).forEach(k => {
      out += `  ${k}: ${item.data[k]}\n`;
    });

    out += `  Synced: ${item.synced}\n`;
    out += "----------------------\n";
  });

  return out;
}

// ---------------- APP ----------------

export default function App() {
  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER);
  const [mobileDB, setMobileDB] = useState([]);
  const [fields, setFields] = useState([]);
  const [fieldValues, setFieldValues] = useState({});
  const [dateValue, setDateValue] = useState(toDateInput(new Date()));
  const [pickerDate, setPickerDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [status, setStatus] = useState("Ready");

  const output = useMemo(() => renderDB(mobileDB), [mobileDB]);

  useEffect(() => {
    init();
  }, []);

  // ---------------- INIT ----------------
  async function init() {
    try {
      const [dbRaw, fieldsRaw, urlRaw] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.mobileDB),
        AsyncStorage.getItem(STORAGE_KEYS.fields),
        AsyncStorage.getItem(STORAGE_KEYS.serverUrl)
      ]);

      if (dbRaw) setMobileDB(JSON.parse(dbRaw));

      if (fieldsRaw) {
        const parsed = JSON.parse(fieldsRaw);
        setFields(parsed);
        initFieldValues(parsed);
      }

      const initialUrl = normalizeServerUrl(urlRaw || DEFAULT_SERVER);
      setServerUrl(initialUrl);

      if (!initialUrl) {
        setStatus("Enter server URL");
        Alert.alert("Please enter server URL first");
        return;
      }

      await loadFields(initialUrl);
    } catch (err) {
      setStatus("Init error");
    }
  }

  function initFieldValues(f) {
    const obj = {};
    f.forEach(field => (obj[field] = ""));
    setFieldValues(obj);
  }

  async function saveDB(next) {
    setMobileDB(next);
    await AsyncStorage.setItem(STORAGE_KEYS.mobileDB, JSON.stringify(next));
  }

  async function saveServerUrl(url) {
    const normalized = normalizeServerUrl(url);
    setServerUrl(normalized);
    await AsyncStorage.setItem(STORAGE_KEYS.serverUrl, normalized);
  }

  // ---------------- LOAD FIELDS ----------------
  async function loadFields(urlFromAction = serverUrl) {
    const activeUrl = normalizeServerUrl(urlFromAction);

    if (!activeUrl) {
      setStatus("Enter server URL");
      Alert.alert("Please enter server URL first");
      return;
    }

    try {
      setStatus("Checking server...");

      const res = await fetch(`${activeUrl}/fields`);
      if (!res.ok) {
        throw new Error("Request failed");
      }

      const json = await res.json();

      if (Array.isArray(json.fields) && json.fields.length) {
        setFields(json.fields);
        initFieldValues(json.fields);

        await AsyncStorage.setItem(
          STORAGE_KEYS.fields,
          JSON.stringify(json.fields)
        );

        setStatus("Online - fields loaded");
      } else {
        setStatus("Online - no fields returned");
      }
    } catch {
      setStatus("Offline - cannot reach server");
    }
  }

  // ---------------- ADD ENTRY ----------------
  async function submitEntry() {
    if (!fields.length) {
      Alert.alert("Fields not loaded");
      return;
    }

    const entry = {};
    fields.forEach(f => {
      entry[f] = fieldValues[f] || "N/A";
    });

    const next = [
      ...mobileDB,
      {
        day: dateValue,
        data: entry,
        synced: false
      }
    ];

    await saveDB(next);

    // reset inputs
    const reset = {};
    fields.forEach(f => (reset[f] = ""));
    setFieldValues(reset);

    setStatus("Entry added");
  }

  // ---------------- SYNC ----------------
  async function syncData() {
    const activeUrl = normalizeServerUrl(serverUrl);

    if (!activeUrl) {
      setStatus("Enter server URL");
      Alert.alert("Please enter server URL first");
      return;
    }

    const packet = createSyncPacket(mobileDB);

    if (!packet.length) {
      Alert.alert("No data to sync");
      return;
    }

    let formatted = "";

    packet.forEach(item => {
      formatted += "------------------------\n";
      formatted += `Date       : ${formatDate(item.day)}\n`;

      Object.keys(item.data).forEach(k => {
        formatted += `${k.padEnd(11)}: ${item.data[k]}\n`;
      });

      formatted += "------------------------\n";
    });

    try {
      const res = await fetch(`${activeUrl}/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ data: formatted })
      });

      const json = await res.json();

      if (json.status === "SUCCESS") {
        Alert.alert("Sync successful");

        // REMOVE synced data completely
        const remaining = mobileDB.filter(item => item.synced);

        await saveDB(remaining);

        setStatus("Synced & cleared");

      } else {
        Alert.alert("Sync failed");
      }
    } catch {
      Alert.alert("Server unreachable");
      setStatus("Offline - retry later");
    }
  }

  // ---------------- DATE PICKER ----------------
  function onDateChange(_, selected) {
    if (Platform.OS === "android") setShowPicker(false);
    if (!selected) return;

    setPickerDate(selected);
    setDateValue(toDateInput(selected));
  }

  // ---------------- UI ----------------
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView>
        <Text style={styles.title}>Daily Tracker</Text>

        <Text>Status: {status}</Text>

        <Text>Server URL</Text>
        <TextInput
          style={styles.input}
          value={serverUrl}
          onChangeText={saveServerUrl}
          autoCapitalize="none"
        />

        <Pressable style={styles.button} onPress={loadFields}>
          <Text style={styles.buttonText}>Reload Fields</Text>
        </Pressable>

        <Text>Date</Text>
        <Pressable style={styles.input} onPress={() => setShowPicker(true)}>
          <Text>{dateValue}</Text>
        </Pressable>

        {showPicker && (
          <DateTimePicker
            value={pickerDate}
            mode="date"
            onChange={onDateChange}
          />
        )}

        {fields.map(field => (
          <TextInput
            key={field}
            placeholder={field}
            style={styles.input}
            value={fieldValues[field]}
            onChangeText={text =>
              setFieldValues(prev => ({ ...prev, [field]: text }))
            }
          />
        ))}

        <Pressable style={styles.button} onPress={submitEntry}>
          <Text style={styles.buttonText}>Add Entry</Text>
        </Pressable>

        <Pressable style={styles.button} onPress={syncData}>
          <Text style={styles.buttonText}>Sync</Text>
        </Pressable>

        <Text style={{ marginTop: 20 }}>Output</Text>
        <Text>{output}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------- STYLES ----------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#ffffff"
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 10
  },
  input: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    marginVertical: 5
  },
  button: {
    backgroundColor: PRIMARY_COLOR,
    padding: 12,
    marginVertical: 5
  },
  buttonText: {
    color: "white",
    textAlign: "center"
  }
});