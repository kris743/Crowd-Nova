# 🎓 SIMHASTHA SMART — College Presentation Demo Script

**Duration:** ~8-10 minutes  
**Audience:** Examiners / Faculty

---

## 🔧 Before the Demo (5 minutes before)

1. Open two terminal windows:
   - **Terminal 1:** `cd "d:\Crowd Nova\backend" && node server.js` → Should show ✅ Ready!
   - **Terminal 2:** `cd "d:\Crowd Nova\frontend" && npm run dev` → Should show localhost:5173
2. Open Chrome/Edge → Go to **http://localhost:5173**
3. Go to **🌱 Demo Seeder** (bottom of sidebar) → Click **"Seed Demo Data"**
4. Wait ~20 seconds for seeding to complete → You'll see the green log entries

---

## 🎤 Presentation Flow

### Step 1 — Dashboard (1.5 min)

> *"This is the Command Centre Dashboard — the brain of Simhastha Smart."*

Point out:
- **6 stat cards**: Total registered, Today's entries/exits, Current crowd estimate, Missing persons, Active emergencies
- **Hourly Flow Chart**: "This shows visitor entry/exit patterns throughout the day — helps predict peak crowd hours"
- **Zone Crowd Monitor**: "These bars show real-time occupancy of each zone. Red = danger, yellow = warning, green = safe"
- **Active Emergencies panel**: "Any reported incident shows here with priority level"
- **Live clock + Supabase Connected indicator** at top right

---

### Step 2 — Visitor Registration (1.5 min)

> *"Every visitor to Simhastha Mela gets registered and receives a QR code pass."*

**Live Demo:**
1. Fill in: Name = your own name, Age = 20, Phone = any 10 digits, City = Ujjain
2. Click **"Register Visitor & Generate QR Pass"**
3. Show the QR code that appears
4. Click **"🖨️ Print / Download Pass"** — show the styled pass that opens

Point out:
- **Visitor ID format**: `SIMHASTHA-00026` (auto-generated, unique)
- **Family ID**: "Family members can be linked so if one person goes missing, we can find all family members"
- "Click View All Visitors to see all 25 registered demo visitors"

---

### Step 3 — QR Scanner (1 min)

> *"At every entry/exit gate, security personnel use this scanner."*

**Demo:**
1. Type the visitor ID you just created in the manual entry box → Click **"Check In"**
2. Show the green ENTRY result card
3. Type same ID again → Show the duplicate scan prevention warning (5-min window)
4. Show the scan history table at the bottom

Point out:
- "Smart system auto-detects ENTRY vs EXIT based on last scan"
- "Camera scanner also works with any webcam"

---

### Step 4 — AI Crowd Monitoring (2 min)

> *"This is the AI-powered crowd counting system — the most innovative feature."*

**Demo:**
1. Select Zone: "Main Ghat"
2. Click **"🧠 Load AI Model"** — wait ~15 seconds
3. When model loads, click **"📷 Start Detection"** — allow camera
4. Hold up your hand or move in front of camera — show person detection box
5. Point at the FPS counter, person count, capacity bar
6. Click **"💾 Save Count to Dashboard"** → Show toast notification

Point out:
- "This uses TensorFlow.js — the AI runs entirely in the browser, no server needed"
- "It detects people using the COCO-SSD model, optimised for CPU — no GPU required"
- "In a real deployment, cameras would be installed at all zone entrances"
- "When capacity hits 80%, the red OVERCROWDING ALERT triggers automatically"

---

### Step 5 — Lost & Found (1 min)

> *"One of the most critical features for a mela — reuniting lost family members."*

**Demo:**
1. Click **Lost & Found** → Show the 3 existing reports (1 found, 1 missing, 1 investigating)
2. Point at the report cards — show how "last seen checkpoint" is auto-fetched from scan logs
3. Click **"✅ Mark Found"** on the "investigating" report

Point out:
- "If a registered visitor is reported missing, the system automatically looks up their last scanned checkpoint"
- "Police can search by name, visitor ID, or family ID"

---

### Step 6 — Emergency Management (1 min)

> *"Real-time emergency coordination for the control room."*

**Live Demo:**
1. Select Type: **Medical Emergency**
2. Priority: **High**
3. Description: "Pilgrim collapsed near main steps"
4. Location: "Main Ghat Staircase"
5. Assign Team: "Medical Unit 1"
6. Reported By: your name
7. Click **"🚨 Report Emergency"**
8. Click **"Load / Refresh Emergency List"** → Show the new incident
9. Click **"▶ Mark Responding"** → Status changes to blue "RESPONDING"
10. Click **"✅ Resolve"** → Status changes to green "RESOLVED"

---

### Step 7 — Ambulance GPS Tracking (1 min)

> *"The ambulance fleet is tracked in real-time on a live map."*

**Demo:**
1. Show the 4 ambulance cards (AMB-001 through AMB-004) with status badges
2. Show the Leaflet map centered on Ujjain
3. Toggle **"🚑 Driver Mode"** → Select AMB-001 — Ramesh Kumar
4. Click **"📡 Start GPS"** → Allow location → Show "GPS active" green indicator
5. Toggle back to Admin View

Point out:
- "In a real scenario, each ambulance driver has this open on their phone"
- "Location updates every 5 seconds to the control room map"

---

## 💡 Key Talking Points (Q&A Answers)

**Q: What if internet goes down during Mela?**  
A: QR codes are generated and stored in Supabase. The app would need internet for real-time features, but we could add offline support with PWA in production.

**Q: How is this different from just an Excel sheet?**  
A: Real-time AI counting, automatic entry/exit detection, GPS tracking, instant emergency alerts, missing person lookup by last scanned location — none of this is possible in Excel.

**Q: Can it scale to 50 lakh pilgrims at real Simhastha?**  
A: Supabase scales automatically. The main bottleneck would be adding more cameras and checkpoint scanners — the backend logic doesn't change.

**Q: Why TensorFlow.js instead of YOLO?**  
A: YOLO requires Python and a GPU. TensorFlow.js runs in any browser on any CPU — the police officer's laptop at the control room doesn't need a GPU.

---

## 🛑 If Something Goes Wrong

| Problem | Fix |
|---------|-----|
| Blank white page | Refresh browser; check if `npm run dev` is running |
| "Supabase DB Offline" in navbar | Check internet connection |
| Camera doesn't work | Use Chrome/Edge; allow camera permissions |
| QR scan not working | Use manual entry mode |
| Dashboard shows zeros | Re-run Demo Seeder |
| Backend not running | Run `node server.js` in `d:\Crowd Nova\backend` |
