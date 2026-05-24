const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();

app.use(express.static("public"));
app.use(express.json());

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Get all notes
app.get("/notes", (req, res) => {
    try {
        const notesData = fs.readFileSync("notes.json");
        const notes = JSON.parse(notesData);
        res.json(notes);
    } catch (error) {
        console.error("Error reading notes:", error);
        res.json([]);
    }
});

// Add new note
app.post("/add-note", (req, res) => {
    try {
        const newNote = req.body.note;
        const notesData = fs.readFileSync("notes.json");
        const notes = JSON.parse(notesData);

        // Create note object with metadata
        const noteObject = {
            text: newNote,
            createdAt: new Date().toISOString(),
            reminder: null
        };

        notes.push(noteObject);
        fs.writeFileSync("notes.json", JSON.stringify(notes, null, 2));

        res.json({
            message: "Note Added Successfully"
        });
    } catch (error) {
        console.error("Error adding note:", error);
        res.status(500).json({ message: "Error adding note" });
    }
});

// Update note
app.post("/update-note", (req, res) => {
    try {
        const index = req.body.index;
        const updatedText = req.body.text;

        const notesData = fs.readFileSync("notes.json");
        const notes = JSON.parse(notesData);

        if (index >= 0 && index < notes.length) {
            // Update text while preserving metadata
            if (typeof notes[index] === "string") {
                notes[index] = {
                    text: updatedText,
                    createdAt: new Date().toISOString(),
                    reminder: null
                };
            } else {
                notes[index].text = updatedText;
            }

            fs.writeFileSync("notes.json", JSON.stringify(notes, null, 2));
            res.json({
                message: "Note Updated Successfully"
            });
        } else {
            res.status(400).json({
                message: "Invalid note index"
            });
        }
    } catch (error) {
        console.error("Error updating note:", error);
        res.status(500).json({ message: "Error updating note" });
    }
});

// Delete note
app.post("/delete-note", (req, res) => {
    try {
        const index = req.body.index;
        const notesData = fs.readFileSync("notes.json");
        const notes = JSON.parse(notesData);

        if (index >= 0 && index < notes.length) {
            notes.splice(index, 1);
            fs.writeFileSync("notes.json", JSON.stringify(notes, null, 2));
            res.json({
                message: "Note Deleted Successfully"
            });
        } else {
            res.status(400).json({
                message: "Invalid note index"
            });
        }
    } catch (error) {
        console.error("Error deleting note:", error);
        res.status(500).json({ message: "Error deleting note" });
    }
});

// Set reminder
app.post("/set-reminder", (req, res) => {
    try {
        const index = req.body.index;
        const reminder = req.body.reminder;

        const notesData = fs.readFileSync("notes.json");
        const notes = JSON.parse(notesData);

        if (index >= 0 && index < notes.length) {
            // Ensure note is an object
            if (typeof notes[index] === "string") {
                notes[index] = {
                    text: notes[index],
                    createdAt: new Date().toISOString(),
                    reminder: reminder
                };
            } else {
                notes[index].reminder = reminder;
            }

            fs.writeFileSync("notes.json", JSON.stringify(notes, null, 2));
            res.json({
                message: "Reminder Set Successfully"
            });
        } else {
            res.status(400).json({
                message: "Invalid note index"
            });
        }
    } catch (error) {
        console.error("Error setting reminder:", error);
        res.status(500).json({ message: "Error setting reminder" });
    }
});

app.listen(3000, () => {
    console.log("Server started on port 3000");
});