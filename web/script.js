// ===============================
// MOBILE TEMP DATABASE
// ===============================
let mobileDB = JSON.parse(localStorage.getItem("mobileDB")) || [];
let fields = JSON.parse(localStorage.getItem("fields")) || [];

// ===============================
// INIT
// ===============================
async function init() {
  await loadFields();
  renderMobileData();
}

init();

// ===============================
// LOAD FIELDS FROM SERVER
// ===============================
async function loadFields() {
  const container = document.getElementById("fieldsContainer");

  if (fields.length > 0) {
    renderFields();
    return;
  }

  container.innerHTML = "Loading fields...";

  try {
    const response = await fetch(`http://${window.location.hostname}:3000/fields`);
    const result = await response.json();

    fields = result.fields;

    if (!fields || fields.length === 0) {
      container.innerHTML = "No fields found. Initialize track.txt.";
      return;
    }

    // SAVE LOCALLY
    localStorage.setItem("fields", JSON.stringify(fields));

    renderFields();

  } catch (err) {
    console.warn("Offline mode: using saved fields");
    if (fields.length === 0) {
      container.innerHTML = "Offline & no saved fields";
    } else {
      renderFields();
    }
  }
}

// ===============================
// saveDB
// ===============================

function saveDB() {
  localStorage.setItem("mobileDB", JSON.stringify(mobileDB));
}

// ===============================
// RENDER INPUT FIELDS
// ===============================
function renderFields() {
  const container = document.getElementById("fieldsContainer");
  container.innerHTML = "";

  fields.forEach(field => {
    const input = `
      <div>
        <label>${field}:</label>
        <input type="text" id="${field}">
      </div>
    `;
    container.innerHTML += input;
  });
}

// ===============================
// ADD ENTRY
// ===============================
function submitEntry() {
  const date = document.getElementById("dateInput").value;

  if (!date) {
    alert("Please select date");
    return;
  }

  if (!fields || fields.length === 0) {
    alert("Fields not loaded yet");
    return;
  }

  let entry = {};

  fields.forEach(field => {
    const input = document.getElementById(field);
    const value = input ? input.value : "";
    entry[field] = value || "N/A";
  });

  addEntry(date, entry);

  renderMobileData();

  // Clear inputs after submission
  fields.forEach(field => {
    document.getElementById(field).value = "";
  });
}

// ===============================
// ADD ENTRY TO DB
// ===============================
function addEntry(day, entry) {
  mobileDB.push({
    day: day,
    data: entry,
    synced: false
  });
}

// ===============================
// RENDER MOBILE DB
// ===============================
function renderMobileData() {
  let output = "MOBILE DB STATE:\n\n";

  mobileDB.forEach(item => {
    output += `Day: ${item.day}\n`;

    for (let key in item.data) {
      output += `  ${key}: ${item.data[key]}\n`;
    }

    output += `  Synced: ${item.synced}\n`;
    output += "----------------------\n";
  });

  document.getElementById("output").textContent = output;
}

// ===============================
// CLEAR SYNCED DATA
// ===============================
function clearSynced() {
  mobileDB = mobileDB.filter(item => !item.synced);
  renderMobileData();
}

// ===============================
// CREATE SYNC PACKET
// ===============================
function createSyncPacket() {
  return mobileDB.filter(item => !item.synced);
}

// ===============================
// DATE FORMAT (YYYY-MM-DD → DD-MM-YYYY)
// ===============================
function formatDate(dateStr) {
  const [year, month, day] = dateStr.split("-");
  return `${day}-${month}-${year}`;
}

// ===============================
// SYNC DATA TO SERVER
// ===============================
async function syncData() {
  const packet = createSyncPacket();

  if (packet.length === 0) {
    alert("No data to sync");
    return;
  }

  let formatted = "";

  packet.forEach(item => {
    formatted += "------------------------\n";
    formatted += `Date       : ${formatDate(item.day)}\n`;

    for (let key in item.data) {
      let value = item.data[key] || "N/A";
      formatted += `${key.padEnd(11)}: ${value}\n`;
    }

    formatted += "------------------------\n";
  });

  try {
    const response = await fetch(`http://${window.location.hostname}:3000/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ data: formatted })
    });

    const result = await response.json();

    if (result.status === "SUCCESS") {
      alert("Sync successful!");

      // Mark synced
      mobileDB.forEach(item => {
        if (!item.synced) item.synced = true;
      });

      clearSynced();

    } else {
      alert("Sync failed!");
    }

  } catch (err) {
    console.error(err);
    alert("Error connecting to server");
  }
}