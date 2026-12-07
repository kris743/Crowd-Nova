# CROWD NOVA — Video Production Report

## 1. Environment & Deliverable Status (Honest Assessment)
In the current workspace environment:
- **`ffmpeg`**, **`moviepy`**, **`playwright`**, and **`gtts`/`pyttsx3`** are **not installed**, and live Chrome DevTools automation (`DevToolsActivePort`) is not active.
- Therefore, **`.mp4` video files (`Crowd_Nova_Implementation_Video.mp4` and `Crowd_Nova_Demo_Video.mp4`) have NOT been rendered or fabricated**.
- Instead, the complete production kit has been generated in `Crowd-Nova-Project-Videos/` with 1920×1080 graphics, architecture/database/AI diagrams, synchronized `.srt` subtitles, and publication-grade PDF scripts.

---

## 2. Generated Deliverables in `Crowd-Nova-Project-Videos/`
| File | Status | Purpose |
|---|---|---|
| `Implementation_Video_Script.pdf` | ✅ Created | Full 6:15 scene-by-scene technical script, code walkthrough cues, narration & checklist |
| `Demo_Video_Script.pdf` | ✅ Created | Full 5:10 product demo script, browser actions, zoom cues, narration & checklist |
| `Video_Assets/01_Impl_Title_Card_1080p.png` | ✅ Created | 1920×1080 (16:9) title card for Video 1 |
| `Video_Assets/02_System_Architecture_1080p.png` | ✅ Created | 1920×1080 architecture diagram verified from `frontend/`, `backend/`, `ai-service/` |
| `Video_Assets/03_Database_Schema_Flow_1080p.png` | ✅ Created | 1920×1080 Supabase tables & RBAC security diagram |
| `Video_Assets/04_AI_YOLO11_Pipeline_1080p.png` | ✅ Created | 1920×1080 YOLO11 + ByteTrack + TF.js fallback + 5-state alert diagram |
| `Video_Assets/05_Demo_Title_Card_1080p.png` | ✅ Created | 1920×1080 (16:9) title card for Video 2 |
| `Video_Assets/06_Closing_End_Card_1080p.png` | ✅ Created | 1920×1080 closing slide with required tagline |
| `Video_Assets/Implementation_Subtitles.srt` | ✅ Created | Synchronized English SRT subtitles for Video 1 |
| `Video_Assets/Demo_Subtitles.srt` | ✅ Created | Synchronized English SRT subtitles for Video 2 |
| `Crowd_Nova_Implementation_Video.mp4` | ⏳ Needs Manual Recording/Export | Assemble using OBS / Clipchamp / DaVinci Resolve / `ffmpeg` |
| `Crowd_Nova_Demo_Video.mp4` | ⏳ Needs Manual Recording/Export | Record live browser scenes + assemble with assets |

---

## 3. Scenes Requiring Manual Screen Recording
### Video 1 (Project Implementation)
- **Code Walkthrough Clips**: `backend/server.js`, `backend/routes/navigation.js`, `backend/routes/emergency.js`, `ai-service/main.py`, `ai-service/models/detector.py`, `frontend/src/pages/admin/AdminCrowd.jsx`, `frontend/src/pages/visitor/VisitorMap.jsx` *(never open `.env` files on camera)*.
- **Diagram Inserts**: Drop `01`–`04` and `06` PNG slides directly onto the timeline.

### Video 2 (Product Demonstration — `http://localhost:5173`)
1. **Scene 2**: Homepage `/` — CROWD NOVA branding, top-left **Sign In**, English/Hindi & Light/Dark toggles, Pilgrim Guest Mode.
2. **Scene 3**: `/visitor/map` — vector category markers, popup info card, legend, OSRM route, and **Plan My Visit** circuit.
3. **Scene 4**: `/visitor/register` & `/visitor/pass` → `/volunteer/scanner` QR verification.
4. **Scene 5**: `/admin` dashboard KPIs, `/admin/cameras` thresholds, `/admin/emergency` complaint queue.
5. **Scene 6**: `/admin/crowd` — click **Single Person Webcam Demo (Warning at 1)** → **Start Live Monitoring** → step in front of webcam to show live bounding box, count `1`, and alert trigger.
6. **Scene 7**: `/visitor/help` Missing Person submission → Admin real-time **MISSING PERSON – HIGH PRIORITY** popup → assign to `VOL-001` → `/volunteer` scoped task card.

---

## 4. How to Export Final 1920×1080 MP4 Videos
1. **Record Screen Clips** with **OBS Studio** (`Base/Output: 1920×1080`, `30 FPS`, `MP4`, Window Capture on clean Chrome incognito window with bookmarks hidden).
2. **Edit & Voiceover** in **Microsoft Clipchamp** (built into Windows 11) or **DaVinci Resolve**:
   - Place the `1080p` PNG title/diagram cards and recorded clips in order per the PDF script.
   - Record clear English narration (or use Clipchamp AI voiceover) + subtle low-volume background music (`-22 dB`).
   - Import `Implementation_Subtitles.srt` / `Demo_Subtitles.srt`.
3. **Export Settings**:
   - Format: **MP4 (H.264)**, Resolution: **1920×1080 (16:9)**, Frame Rate: **30 fps**, Audio: **AAC 48 kHz / 192 kbps**.
4. **Optional `ffmpeg` Quick Assembly** (if `ffmpeg` is installed later):
   ```powershell
   ffmpeg -i recorded_video.mp4 -i voiceover.mp3 -vf "subtitles=Video_Assets/Demo_Subtitles.srt" -c:v libx264 -pix_fmt yuv420p -s 1920x1080 -c:a aac -shortest Crowd_Nova_Demo_Video.mp4
   ```
