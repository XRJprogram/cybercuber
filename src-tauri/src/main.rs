#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde_json::{json, Value};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, WebviewWindow};

fn get_user_dir(app: &AppHandle) -> Result<PathBuf, String> {
    #[cfg(target_os = "windows")]
    {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            let dir = PathBuf::from(appdata).join("cybercuber");
            let _ = fs::create_dir_all(&dir);
            return Ok(dir);
        }
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let _ = fs::create_dir_all(&dir);
    Ok(dir)
}

fn get_sessions_dir(user_dir: &Path) -> PathBuf {
    user_dir.join("sessions")
}

fn safe_file_name(id: &str) -> String {
    let base: String = id
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if base.is_empty() {
        "session.json".to_string()
    } else {
        format!("{base}.json")
    }
}

fn atomic_write_json(path: &Path, value: &Value) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let tmp = path.with_extension("json.tmp");
    let text = serde_json::to_string_pretty(value).map_err(|e| e.to_string())?;
    fs::write(&tmp, text).map_err(|e| e.to_string())?;
    fs::rename(&tmp, path).map_err(|e| e.to_string())
}

fn read_json_file(path: &Path) -> Option<Value> {
    if !path.exists() {
        return None;
    }
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}

fn save_data_to_disk(user_dir: &Path, data: &Value) -> Result<(), String> {
    let sessions = data
        .get("sessions")
        .and_then(|v| v.as_array())
        .ok_or_else(|| "invalid sessions array".to_string())?;

    let sess_dir = get_sessions_dir(user_dir);
    fs::create_dir_all(&sess_dir).map_err(|e| e.to_string())?;

    let mut keep = HashSet::new();
    let mut index_sessions = Vec::new();

    for s in sessions {
        let id = s.get("id").and_then(|v| v.as_str()).unwrap_or("session");
        let name = s.get("name").and_then(|v| v.as_str()).unwrap_or("Session");
        let event = s.get("event").and_then(|v| v.as_str()).unwrap_or("333");
        let goal_ms = s.get("goalMs").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let created_at = s.get("createdAt").and_then(|v| v.as_i64()).unwrap_or(0);
        let solves = s.get("solves").cloned().unwrap_or_else(|| json!([]));

        let fname = safe_file_name(id);
        keep.insert(fname.clone());

        let sess_payload = json!({
            "id": id,
            "name": name,
            "event": event,
            "solves": solves
        });
        atomic_write_json(&sess_dir.join(&fname), &sess_payload)?;

        index_sessions.push(json!({
            "id": id,
            "name": name,
            "event": event,
            "goalMs": goal_ms,
            "createdAt": created_at,
            "file": fname
        }));
    }

    if let Ok(entries) = fs::read_dir(&sess_dir) {
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.ends_with(".json") && !keep.contains(&name) {
                let _ = fs::remove_file(entry.path());
            }
        }
    }

    let active_id = data
        .get("activeSessionId")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .or_else(|| {
            index_sessions
                .first()
                .and_then(|v| v.get("id"))
                .and_then(|v| v.as_str())
                .map(|s| s.to_string())
        })
        .unwrap_or_else(|| "session_1".to_string());

    let index_payload = json!({
        "version": 2,
        "activeSessionId": active_id,
        "sessions": index_sessions
    });
    atomic_write_json(&user_dir.join("index.json"), &index_payload)
}

#[tauri::command]
fn read_settings(app: AppHandle) -> Option<Value> {
    let dir = get_user_dir(&app).ok()?;
    read_json_file(&dir.join("settings.json"))
}

#[tauri::command]
fn write_settings(app: AppHandle, data: Value) -> Result<(), String> {
    let dir = get_user_dir(&app)?;
    atomic_write_json(&dir.join("settings.json"), &data)
}

#[tauri::command]
fn read_data(app: AppHandle) -> Option<Value> {
    let dir = get_user_dir(&app).ok()?;
    let index_path = dir.join("index.json");
    let legacy_path = dir.join("data.json");

    // Auto-migrate legacy monolithic data.json -> index.json + sessions/<id>.json
    if !index_path.exists() && legacy_path.exists() {
        if let Some(legacy) = read_json_file(&legacy_path) {
            if save_data_to_disk(&dir, &legacy).is_ok() {
                let _ = fs::rename(&legacy_path, dir.join("data.json.bak"));
            }
        }
    }

    let index = read_json_file(&index_path)?;
    let meta_list = index.get("sessions")?.as_array()?;
    if meta_list.is_empty() {
        return None;
    }

    let sess_dir = get_sessions_dir(&dir);
    let mut sessions = Vec::new();
    for meta in meta_list {
        let id = meta.get("id").and_then(|v| v.as_str()).unwrap_or("session");
        let name = meta.get("name").and_then(|v| v.as_str()).unwrap_or("Session");
        let event = meta.get("event").and_then(|v| v.as_str()).unwrap_or("333");
        let goal_ms = meta.get("goalMs").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let created_at = meta.get("createdAt").and_then(|v| v.as_i64()).unwrap_or(0);

        let s_file = read_json_file(&sess_dir.join(safe_file_name(id)));
        let solves = match s_file {
            Some(Value::Array(arr)) => Value::Array(arr),
            Some(Value::Object(map)) => map.get("solves").cloned().unwrap_or_else(|| json!([])),
            _ => json!([]),
        };

        sessions.push(json!({
            "id": id,
            "name": name,
            "event": event,
            "goalMs": goal_ms,
            "createdAt": created_at,
            "solves": solves
        }));
    }

    let active_id = index
        .get("activeSessionId")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .unwrap_or_else(|| {
            sessions[0]
                .get("id")
                .and_then(|v| v.as_str())
                .unwrap_or("session_1")
                .to_string()
        });

    Some(json!({
        "version": 2,
        "activeSessionId": active_id,
        "sessions": sessions
    }))
}

#[tauri::command]
fn write_data(app: AppHandle, data: Value) -> Result<(), String> {
    let dir = get_user_dir(&app)?;
    save_data_to_disk(&dir, &data)
}

#[tauri::command]
fn get_data_dir(app: AppHandle) -> Result<String, String> {
    let dir = get_user_dir(&app)?;
    Ok(dir.to_string_lossy().to_string())
}

#[tauri::command]
fn win_minimize(window: WebviewWindow) -> Result<(), String> {
    window.minimize().map_err(|e| e.to_string())
}

#[tauri::command]
fn win_toggle_maximize(window: WebviewWindow) -> Result<bool, String> {
    let max = window.is_maximized().map_err(|e| e.to_string())?;
    if max {
        window.unmaximize().map_err(|e| e.to_string())?;
        Ok(false)
    } else {
        window.maximize().map_err(|e| e.to_string())?;
        Ok(true)
    }
}

#[tauri::command]
fn win_close(window: WebviewWindow) -> Result<(), String> {
    window.close().map_err(|e| e.to_string())
}

#[tauri::command]
fn win_start_drag(window: WebviewWindow) -> Result<(), String> {
    window.start_dragging().map_err(|e| e.to_string())
}

#[tauri::command]
fn win_set_fullscreen(window: WebviewWindow, fullscreen: bool) -> Result<(), String> {
    window.set_fullscreen(fullscreen).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            read_settings,
            write_settings,
            read_data,
            write_data,
            get_data_dir,
            win_minimize,
            win_toggle_maximize,
            win_close,
            win_start_drag,
            win_set_fullscreen
        ])
        .run(tauri::generate_context!())
        .expect("error while running cybercuber");
}
