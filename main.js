console.log("✅ main.js loaded successfully!");

// Access Premiere API
const ppro = require("premierepro");

// Simple in-memory counter for incremental saves (resets when panel reloads)
let incrementalSaveCounter = 1;

// ---------------------------------------------
// LOGGING HELPER
// ---------------------------------------------
function log(msg, color) {
    const body = document.getElementById("plugin-body");
    if (!body) {
        console.log(msg);
        return;
    }

    body.innerHTML += color
        ? `<span style="color:${color}">${msg}</span><br />`
        : `${msg}<br />`;
}

// ---------------------------------------------
// POPULATE APPLICATION INFO
// ---------------------------------------------
async function populateProjectInfo() {
    const project = await ppro.Project.getActiveProject();

    if (!project) {
        log("There is no active project found", "red");
        return;
    }

    log(`Active project: ${project.name}`);

    const sequence = await project.getActiveSequence();
    if (!sequence) {
        log("There is no active sequence found", "red");
    } else {
        log(`Active sequence: ${sequence.name}`);
    }
}

// Wire populate + clear right away (script is at bottom of HTML)
document.querySelector("#btnPopulate")
    .addEventListener("click", populateProjectInfo);

document.querySelector("#clear-btn")
    .addEventListener("click", () => {
        const body = document.getElementById("plugin-body");
        if (body) {
            body.innerHTML = "";
        }
    });

// ---------------------------------------------
// THEME HANDLING
// ---------------------------------------------
function updateTheme(theme) {
    let panelBody = document.getElementById("plugin-body");
    let panelHeading = document.getElementById("plugin-heading");

    if (!panelBody || !panelHeading) {
        return;
    }

    const isDark = theme.includes("dark");

    panelBody.style.color = isDark ? "#fff" : "#000";
    panelHeading.style.color = isDark ? "#fff" : "#000";
}

document.theme.onUpdated.addListener((theme) => updateTheme(theme));
updateTheme(document.theme.getCurrent());


// ---------------------------------------------
// INCREMENTAL AUTOSAVE FUNCTION
//    (Saves right next to the main project file)
// ---------------------------------------------
async function createIncrementalSave() {
    console.log("➡ createIncrementalSave() called — TOP OF FUNCTION REACHED");

    const project = await ppro.Project.getActiveProject();
    if (!project) {
        console.log("❌ No project open.");
        log("No project open. Please open a project first.", "red");
        return;
    }

    if (!project.path) {
        console.log("❌ Project has never been saved. Save it once manually first.");
        log("Project has never been saved. Please save it once before using ProSave.", "red");
        return;
    }

    const originalPath = project.path;
    console.log("📁 Original project path:", originalPath);

    // Find last path separator (handles both \ and /)
    const lastSlashIndex = Math.max(
        originalPath.lastIndexOf("\\"),
        originalPath.lastIndexOf("/")
    );

    if (lastSlashIndex === -1) {
        console.log("❌ Could not parse project path.");
        log("Could not parse project path. Incremental save failed.", "red");
        return;
    }

    // Folder portion (without trailing slash)
    const folderPath = originalPath.substring(0, lastSlashIndex);
    // File name portion
    const fileName = originalPath.substring(lastSlashIndex + 1);

    // Base name without extension
    const dotIndex = fileName.lastIndexOf(".");
    const baseName = dotIndex > -1 ? fileName.substring(0, dotIndex) : fileName;

    // Use the same separator style as the original path
    const sep = originalPath.includes("\\") ? "\\" : "/";

    console.log("📂 Folder:", folderPath);
    console.log("📄 Base name:", baseName);

    // Build incremental number (01, 02, 03, …)
    const num = String(incrementalSaveCounter).padStart(2, "0");
    const newFileName = `${baseName}_IncrementalAutoSave${num}.prproj`;
    const newFullPath = `${folderPath}${sep}${newFileName}`;

    console.log("💾 Attempting incremental save to:", newFullPath);
    log(`Creating incremental autosave: ${newFileName}`);

    try {
        const ok = await project.saveAs(newFullPath);

        if (ok) {
            console.log(`✅ Incremental autosave created: ${newFileName}`);
            log(`✅ Incremental autosave created: ${newFileName}`);
            incrementalSaveCounter += 1;
        } else {
            console.log("⚠ project.saveAs() returned FALSE — possible path / permission issue.");
            log("⚠ Incremental save failed (saveAs returned false).", "red");
        }
    } catch (err) {
        console.log("❌ ERROR during incremental save:", err);
        log("❌ Error during incremental save. See console for details.", "red");
    }
}

// ---------------------------------------------
// TIMED AUTOSAVE SYSTEM
// ---------------------------------------------
let autosaveInterval = null;

function startAutosave(minutes) {
    if (autosaveInterval) {
        clearInterval(autosaveInterval);
    }

    const ms = minutes * 60 * 1000;

    console.log(`⏱ Autosave interval set: ${minutes} minutes`);
    log(`⏱ Autosave enabled: every ${minutes} minute(s).`);

    autosaveInterval = setInterval(() => {
        console.log("⏱ Auto-Incremental Save triggered");
        log("⏱ Auto-Incremental Save triggered");
        createIncrementalSave();
    }, ms);
}

function stopAutosave() {
    if (autosaveInterval) {
        clearInterval(autosaveInterval);
        autosaveInterval = null;
        console.log("⏹ Autosave stopped");
        log("⏹ Autosave stopped");
    }
}

// ---------------------------------------------
// EVENT LISTENERS FOR BUTTONS (EXCEPT POPULATE/CLEAR)
// ---------------------------------------------
document.addEventListener("DOMContentLoaded", () => {

    // Manual Incremental Save
    const saveBtn = document.getElementById("runIncrementalSave");
    if (saveBtn) {
        saveBtn.addEventListener("click", () => {
            console.log("🔥 Running manual incremental autosave!");
            createIncrementalSave();
        });
    }

    // Timed Autosave Buttons
    const btn5  = document.getElementById("auto5");
    const btn10 = document.getElementById("auto10");
    const btn15 = document.getElementById("auto15");
    const btnStop = document.getElementById("stopAuto");

    if (btn5)  btn5.addEventListener("click",  () => startAutosave(5));
    if (btn10) btn10.addEventListener("click", () => startAutosave(10));
    if (btn15) btn15.addEventListener("click", () => startAutosave(15));
    if (btnStop) btnStop.addEventListener("click", stopAutosave);
});
