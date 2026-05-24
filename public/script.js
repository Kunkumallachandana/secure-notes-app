// Initialize the app
const addBtn = document.getElementById("addBtn");
const clearBtn = document.getElementById("clearBtn");
const noteInput = document.getElementById("noteInput");
const notesList = document.getElementById("notesList");
const emptyState = document.getElementById("emptyState");
const noteCount = document.getElementById("noteCount");
const reminderCount = document.getElementById("reminderCount");

// PIN Modal Elements
const pinModal = document.getElementById("pinModal");
const pinInput = document.getElementById("pinInput");
const pinSubmitBtn = document.getElementById("pinSubmitBtn");
const pinError = document.getElementById("pinError");
const togglePinVisibility = document.getElementById("togglePinVisibility");
const pinModalText = document.getElementById("pinModalText");

// Reminder Modal Elements
const reminderModal = document.getElementById("reminderModal");
const reminderDate = document.getElementById("reminderDate");
const reminderTime = document.getElementById("reminderTime");
const reminderMessage = document.getElementById("reminderMessage");
const setReminderBtn = document.getElementById("setReminderBtn");

// Edit Modal Elements
const editModal = document.getElementById("editModal");
const editNoteInput = document.getElementById("editNoteInput");
const saveEditBtn = document.getElementById("saveEditBtn");

// Header Elements
const settingsBtn = document.getElementById("settingsBtn");
const logoutBtn = document.getElementById("logoutBtn");

// Search and Filter
const searchInput = document.getElementById("searchInput");
const filterSelect = document.getElementById("filterSelect");

// State
let isPinSet = localStorage.getItem("appPin") !== null;
let editingNoteIndex = null;
let reminderNoteIndex = null;
let allNotes = [];

// PIN Functions
function initializePinModal() {
    if (!isPinSet) {
        pinModalText.textContent = "Set your 4-digit PIN to protect your notes:";
        pinSubmitBtn.textContent = "Set PIN";
        showModal(pinModal);
    } else {
        pinModalText.textContent = "Enter your PIN to access your notes:";
        pinSubmitBtn.textContent = "Unlock";
        showModal(pinModal);
    }
}

pinSubmitBtn.addEventListener("click", async () => {
    const pin = pinInput.value.trim();
    pinError.classList.remove("show");
    
    if (!pin) {
        pinError.textContent = "Please enter your PIN";
        pinError.classList.add("show");
        return;
    }

    if (!isPinSet) {
        if (pin.length < 4) {
            pinError.textContent = "PIN must be at least 4 characters";
            pinError.classList.add("show");
            return;
        }
        // Set the PIN
        localStorage.setItem("appPin", pin);
        isPinSet = true;
        closePinModal();
        loadNotes();
    } else {
        // Verify the PIN
        const storedPin = localStorage.getItem("appPin");
        if (pin !== storedPin) {
            pinError.textContent = "Incorrect PIN";
            pinError.classList.add("show");
            pinInput.value = "";
            return;
        }
        closePinModal();
        loadNotes();
    }
});

togglePinVisibility.addEventListener("click", () => {
    const isPassword = pinInput.type === "password";
    pinInput.type = isPassword ? "text" : "password";
    togglePinVisibility.innerHTML = isPassword ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
});

pinInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        pinSubmitBtn.click();
    }
});

function closePinModal() {
    pinModal.classList.remove("show");
    pinInput.value = "";
    pinError.classList.remove("show");
}

// Logout Function
logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("appPin");
    isPinSet = false;
    pinInput.value = "";
    noteInput.value = "";
    notesList.innerHTML = "";
    initializePinModal();
});

// Modal Functions
function showModal(modal) {
    modal.classList.add("show");
}

function closeReminderModal() {
    reminderModal.classList.remove("show");
    reminderDate.value = "";
    reminderTime.value = "";
    reminderMessage.value = "";
    reminderNoteIndex = null;
}

function closeEditModal() {
    editModal.classList.remove("show");
    editNoteInput.value = "";
    editingNoteIndex = null;
}

// Load Notes
async function loadNotes() {
    try {
        const response = await fetch("/notes");
        const data = await response.json();
        
        // Handle both old format (simple strings) and new format (objects with metadata)
        allNotes = data.map((note) => {
            if (typeof note === "string") {
                return { text: note, createdAt: new Date().toISOString(), reminder: null };
            }
            return note;
        });
        
        displayNotes(allNotes);
        updateStats();
    } catch (error) {
        console.error("Error loading notes:", error);
    }
}

// Display Notes with Filtering and Searching
function displayNotes(notesToDisplay) {
    notesList.innerHTML = "";

    if (notesToDisplay.length === 0) {
        emptyState.classList.add("show");
    } else {
        emptyState.classList.remove("show");
    }

    notesToDisplay.forEach((noteObj, index) => {
        // Find the original index in allNotes
        const originalIndex = allNotes.findIndex(n => 
            (n.text === noteObj.text || n === noteObj.text) && 
            (!n.createdAt || !noteObj.createdAt || n.createdAt === noteObj.createdAt)
        );
        
        const li = document.createElement("li");
        li.className = "note-item";
        
        const noteDate = noteObj.createdAt ? new Date(noteObj.createdAt).toLocaleDateString() : new Date().toLocaleDateString();
        let reminderHTML = "";
        
        if (noteObj.reminder) {
            const reminderDateTime = new Date(noteObj.reminder.date + "T" + noteObj.reminder.time);
            reminderHTML = `
                <div class="note-reminder">
                    <i class="fas fa-bell"></i>
                    <strong>${reminderDateTime.toLocaleString()}</strong> - ${escapeHtml(noteObj.reminder.message)}
                </div>
            `;
        }
        
        const noteText = typeof noteObj === "string" ? noteObj : noteObj.text;
        
        li.innerHTML = `
            <div class="note-header">
                <span class="note-date">${noteDate}</span>
                ${noteObj.reminder ? '<span class="note-badge"><i class="fas fa-bell"></i> Reminder Set</span>' : ''}
            </div>
            ${reminderHTML}
            <div class="note-content">${escapeHtml(noteText)}</div>
            <div class="note-actions">
                <button class="note-btn btn-reminder" onclick="openReminderModal(${originalIndex})">
                    <i class="fas fa-bell"></i> Reminder
                </button>
                <button class="note-btn btn-edit" onclick="openEditModal(${originalIndex})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="note-btn btn-delete" onclick="deleteNote(${originalIndex})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        notesList.appendChild(li);
    });
}

// Filter and Search Notes
function filterNotes() {
    const searchTerm = searchInput.value.toLowerCase();
    const filterValue = filterSelect.value;
    const today = new Date().toDateString();
    
    let filtered = allNotes.filter(note => {
        const noteText = typeof note === "string" ? note : note.text;
        const matchesSearch = noteText.toLowerCase().includes(searchTerm);
        
        if (filterValue === "today") {
            const noteDate = note.createdAt ? new Date(note.createdAt).toDateString() : new Date().toDateString();
            return matchesSearch && noteDate === today;
        } else if (filterValue === "with-reminder") {
            return matchesSearch && note.reminder;
        }
        
        return matchesSearch;
    });
    
    displayNotes(filtered);
}

searchInput.addEventListener("input", filterNotes);
filterSelect.addEventListener("change", filterNotes);

// Add Note
addBtn.addEventListener("click", async () => {
    const noteText = noteInput.value.trim();

    if (!noteText) {
        alert("Please enter a note!");
        return;
    }

    try {
        await fetch("/add-note", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ note: noteText })
        });

        noteInput.value = "";
        noteInput.focus();
        loadNotes();
    } catch (error) {
        console.error("Error adding note:", error);
        alert("Failed to add note");
    }
});

// Clear Input
clearBtn.addEventListener("click", () => {
    noteInput.value = "";
    noteInput.focus();
});

// Edit Note
function openEditModal(index) {
    editingNoteIndex = index;
    const noteText = typeof allNotes[index] === "string" ? allNotes[index] : allNotes[index].text;
    editNoteInput.value = noteText;
    showModal(editModal);
}

saveEditBtn.addEventListener("click", async () => {
    const updatedText = editNoteInput.value.trim();
    
    if (!updatedText) {
        alert("Please enter a note!");
        return;
    }

    try {
        await fetch("/update-note", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ 
                index: editingNoteIndex,
                text: updatedText 
            })
        });

        closeEditModal();
        loadNotes();
    } catch (error) {
        console.error("Error updating note:", error);
        alert("Failed to update note");
    }
});

// Delete Note
async function deleteNote(index) {
    if (!confirm("Are you sure you want to delete this note?")) {
        return;
    }

    try {
        await fetch("/delete-note", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ index: index })
        });

        loadNotes();
    } catch (error) {
        console.error("Error deleting note:", error);
        alert("Error deleting note");
    }
}

// Reminder Functions
function openReminderModal(index) {
    reminderNoteIndex = index;
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    const note = allNotes[index];
    reminderDate.value = (note.reminder?.date) || today;
    reminderTime.value = (note.reminder?.time) || "09:00";
    reminderMessage.value = (note.reminder?.message) || "";
    
    showModal(reminderModal);
}

setReminderBtn.addEventListener("click", async () => {
    const date = reminderDate.value;
    const time = reminderTime.value;
    const message = reminderMessage.value.trim();

    if (!date || !time) {
        alert("Please select both date and time");
        return;
    }

    try {
        await fetch("/set-reminder", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                index: reminderNoteIndex,
                reminder: {
                    date: date,
                    time: time,
                    message: message
                }
            })
        });

        closeReminderModal();
        loadNotes();
    } catch (error) {
        console.error("Error setting reminder:", error);
        alert("Failed to set reminder");
    }
});

// Update Stats
function updateStats() {
    noteCount.textContent = allNotes.length;
    const notesWithReminder = allNotes.filter(n => n.reminder).length;
    reminderCount.textContent = notesWithReminder;
}

// Utility Functions
function escapeHtml(text) {
    const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
}

// Keyboard Shortcuts
noteInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && e.ctrlKey) {
        addBtn.click();
    }
});

// Close modals on Escape
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        closeEditModal();
        closeReminderModal();
    }
});

// Initialize App
initializePinModal();