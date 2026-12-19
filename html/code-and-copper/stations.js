// Content for the circuit-world deck: one entry per stop, in talk order. Text mirrors md/devhub-chai-round-island.md.
window.STATIONS = [
 {
  "landmark": "home",
  "kind": "title",
  "kicker": "Atyantik DevHub · Session 2",
  "title": "My Experiments with Code and Copper",
  "html": "<p class=\"tagline\">Ask AI. Verify. Try.</p>",
  "side": "left",
  "act": 1,
  "id": 1,
  "notes": "Speaker (0:00, ~30 s): no show of hands. Open cold on the next stop: \"Inspiration is depletable.\""
 },
 {
  "landmark": "home",
  "kind": "big",
  "kicker": "Before anything else",
  "title": "",
  "html": "<p class=\"big\">Inspiration is <em>depletable</em>.</p><p style=\"font-size:1.6vw;margin-top:1.2vw\">Act on it while it's fresh, or the motivation drains away.</p>",
  "side": "left",
  "id": 101,
  "notes": "Speaker (0:30, ~75 s): the speaker's own opening idea (18 Dec): unless you work on an inspiration you recently received, your motivation towards it depletes over time.",
  "act": 1
 },
 {
  "landmark": "home",
  "kind": "card",
  "kicker": "Two ways to build an idea",
  "title": "Get help, or get the chops",
  "html": "<div class=\"cols\"><div class=\"mini\"><h3>Ask others</h3><p>No harm in it. But it costs time: find the people, work out what you need, explain it, wait.</p></div><div class=\"mini\"><h3>Have the chops</h3><p>You can see what's possible and how to do it, and start while the idea is still fresh.</p></div></div><p class=\"take\">This talk is how a developer with no electronics got the chops, one small project at a time.</p>",
  "side": "left",
  "id": 102,
  "notes": "Speaker (1:45, ~75 s): the speaker's own framing (18 Dec): taking help costs time (gathering people, working out what you need); with the chops it is easier to see what you can do and how. Optional line from the old \"Your code can leave the screen\" stop: same loops, same if-statements; the output is a sound, a light, or a thing on your desk.",
  "act": 1
 },
 {
  "landmark": "chaibot",
  "kind": "big",
  "kicker": "The idea",
  "title": "Claude Code stops and waits for you.",
  "html": "<p class=\"big\">You're away from your desk. What if it could <em>beep at you</em>?</p>",
  "side": "left",
  "act": 1,
  "id": 22,
  "notes": "Speaker (3:00, ~40 s): every developer who uses an agent knows this: you come back after ten minutes and it has been waiting on \"Allow this command?\" for nine."
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "kicker": "Meet",
  "title": "Ping",
  "html": "<img src=\"assets/devhub-island/chaibot-today.svg\" style=\"width:100%\"><p>It started as a <b>chai counter</b>: Sanketbhai had to shout to everyone, tea or coffee? Now it's an ESP32-C3, a screen, a joystick and a beeper on one hand-soldered board, talking to the laptop over USB. It also plays Snake.</p>",
  "side": "left",
  "act": 1,
  "id": 21,
  "notes": "Speaker (3:40, ~50 s): hold it up. Origin, user's words, 1 Dec: \"Chai counter? The office boy's problem is that he has to shout to everyone to get who will drink tea and who will coffee\". Became Ping on 17 Dec: \"I think this would be helpful for developers!\""
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "kicker": "Hardware in the loop",
  "title": "Claude asks. Ping beeps. You answer.",
  "html": "<img src=\"assets/devhub-island/hil-loop.svg\" style=\"width:100%\">",
  "side": "left",
  "act": 1,
  "id": 23,
  "notes": "Speaker (4:30, ~60 s): walk the loop left to right once, then do it live."
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "The only theory, in 30 seconds",
  "title": "Voltage, current, resistance… with chai",
  "html": "<img src=\"assets/devhub-island/ohm-chai.svg\" style=\"width:100%\"><p class=\"take\"><b>V = I × R.</b> Push, flow, and what slows the flow.</p>",
  "side": "left",
  "act": 2,
  "id": 11,
  "notes": "Speaker (5:30, ~30 s): 30 seconds. Height of the kettle = voltage, flow = current, strainer = resistance. Comes back once, on the beeper step of the next stop."
 },
 {
  "landmark": "chaibot",
  "kind": "ping",
  "kicker": "The heroes",
  "title": "Ping, taken apart",
  "html": "",
  "steps": [
   "Ping, assembled",
   "Taken apart",
   "The board: perfboard and solder",
   "The brain: ESP32-C3",
   "The face: OLED screen",
   "Two knobs: the joystick",
   "The beeper and its three helpers",
   "Back together"
  ],
  "side": "left",
  "id": 103,
  "act": 2,
  "notes": "Speaker (6:00, ~5 min 10 s): STEPPED 3D model on the Ping pad (no video). Each → moves to the next step and holds; the hero's card slides in on the left and the labels appear on the right once it settles; ← steps back; → on the last step walks on to the companions, and coming back lands on the last step. The model is a MODEL from bench measurements (the step tag says so); facts and sources: talk/film/ping-exploded/FACTS.md. [1–2, ~30 s] Ping assembled, then apart, layer by layer. [3 The board, ~60 s] photos 15 Dec (front and solder side of Ping's board, early); the iron in its stand, 19 Dec. The bad joint is the pin-5 crack on the scorecard. [4 The brain, ~45 s] the ESP32-C3 Super Mini: ₹300, Wi-Fi and USB-C; Arduino C++, setup() once, loop() forever, flash it over USB like a deploy; in Ping it draws the screen, reads the joystick, beeps and talks to the laptop over USB or Wi-Fi. Photo 19 Dec in its label. [5 The face, ~45 s] photo 19 Dec, the OLED next to a ₹2 coin for scale; the 4-pin header is GND VCC SCL SDA. 128 × 64 from the firmware's display driver (U8G2_SSD1306_128X64). Price from the 2 Dec receipt. [6 Two knobs, ~50 s] photo 19 Dec, the joystick module next to a ₹2 coin. Sets up Ping bug 3 (the quarter-turn). Serial log line was \"[joystick] centre 2171, 2137\"; 2171/4095 ≈ 53%, matching \"about half\". [7 The beeper, ~70 s] from the hardware README wiring notes: \"The beeper draws up to 35 mA (CEM-1203(42) datasheet) and is a coil, so it gets a transistor and a flyback diode instead of a bare GPIO.\" Chai callback: the resistor is the strainer. Q1 BC547 from GPIO 10, R1 1 kΩ, D1 1N4148. [8 Back together, ~10 s] it closes; the dimension is the joystick board, measured.",
  "stepCards": [
   null,
   null,
   {
    "kicker": "The heroes · the board",
    "title": "Perfboard and a soldering iron: making it permanent",
    "html": "<div class=\"cols c3\"><img class=\"ph2\" src=\"assets/photos/ping-perfboard.jpg\" alt=\"\"><img class=\"ph2\" src=\"assets/photos/ping-solder.jpg\" alt=\"\"><img class=\"ph2\" src=\"assets/photos/ping-iron.jpg\" alt=\"\"></div><div class=\"steps\"><div><b>Perfboard</b> A board of holes with copper pads and no tracks. You make the tracks with solder and wire.</div><div><b>Iron</b> Melts solder to join a leg to a pad. It made Ping permanent, and one bad joint became one of its bugs.</div></div>",
    "wide": true
   },
   {
    "kicker": "The heroes · the brain",
    "title": "ESP32-C3 Super Mini",
    "html": "<div class=\"steps\"><div><b>What</b> A tiny computer with Wi-Fi and USB-C, for ₹300.</div><div><b>Code</b> Arduino C++: <code>setup()</code> runs once, <code>loop()</code> runs forever. Flash it over USB, like a deploy.</div><div><b>In Ping</b> Draws the screen, reads the joystick, beeps, and talks to the laptop over USB or Wi-Fi.</div></div>"
   },
   {
    "kicker": "The heroes · the face",
    "title": "0.96-inch OLED",
    "html": "<img class=\"photo\" src=\"assets/photos/ping-oled-wide.jpg\" alt=\"\"><div class=\"steps\"><div><b>What</b> 128 × 64 pixels, for ₹250.</div><div><b>Wiring</b> I²C: two data wires, SDA and SCL, plus power. Pins 5 and 6 on the C3.</div><div><b>In Ping</b> Shows the question and the option you're on.</div></div>"
   },
   {
    "kicker": "The heroes · the hands",
    "title": "Joystick: just two knobs",
    "html": "<img class=\"photo short\" src=\"assets/photos/ping-joystick-wide.jpg\" alt=\"\"><img src=\"assets/devhub-island/pot-divider.svg\" style=\"width:100%\"><div class=\"steps\"><div><b>Checked</b> At rest the meter read about 1.65 V, half of 3.3 V. The code read <code>2171</code> out of <code>4095</code>.</div><div class=\"found\"><b>Found</b> Each direction is a knob. Push it and the voltage moves; one function call turns it into a number.</div></div>"
   },
   {
    "kicker": "The heroes · the voice",
    "title": "The beeper, and its three helpers",
    "html": "<figure class=\"shot\"><span>Photo to take</span>Beeper, transistor, 1 kΩ resistor and diode on paper, with a coin</figure><div class=\"steps\"><div><b>Beeper</b> A small coil that draws up to 35 mA, so it doesn't hang straight off a pin.</div><div><b>Transistor</b> A switch the pin can flip: a small current through 1 kΩ into it lets the bigger current flow.</div><div><b>Diode</b> When the coil switches off it kicks back. The 1N4148 soaks that up.</div></div>"
   },
   null
  ]
 },
 {
  "landmark": "breadboard",
  "kind": "card",
  "kicker": "Companions · 1",
  "title": "Breadboard: wiring without solder",
  "html": "<img src=\"assets/devhub-island/breadboard.svg\" style=\"width:100%\"><p class=\"take\">Push a wire in, pull it out. <b>₹60.</b> Every part of Ping was tried here first.</p>",
  "side": "left",
  "id": 104,
  "notes": "Speaker (11:10, ~60 s): rails along the edge are joined end to end; each short strip of five holes is joined; the gap in the middle separates the two halves. Price from the 2 Dec receipt. Companions: the tools that built Ping but aren't inside it.",
  "act": 2
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "Companions · 2",
  "title": "Multimeter: the one that tells the truth",
  "html": "<img class=\"photo meter\" src=\"assets/photos/ping-meter.jpg\" alt=\"\"><div class=\"steps\"><div><b>What</b> A DT830D: volts, resistance, and a beep when two points are connected.</div><div class=\"found\"><b>In Ping</b> Pin 10 read 3.3 V on and 0.01 V off, yet the beeper stayed silent. The meter found why.</div></div>",
  "side": "left",
  "id": 108,
  "notes": "Speaker (12:10, ~45 s): photo 19 Dec, the DT830D on the bench (not yet the probes-on-Ping shot). Readings from Ping bug 1 (missing ground). This is the \"Verify\" in Ask AI. Verify. Try.",
  "act": 2
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "What it costs to start",
  "title": "A starter kit for under ₹750",
  "html": "<table><tr><th>Part</th><th>Price</th></tr><tr><td>ESP32-C3 board (Wi-Fi, USB-C)</td><td>₹300</td></tr><tr><td>Small screen (OLED)</td><td>₹250</td></tr><tr><td>Joystick</td><td>₹99</td></tr><tr><td>Breadboard</td><td>₹60</td></tr><tr><td><b>Starter kit</b></td><td><b>≈ ₹709</b></td></tr></table><p class=\"take\">My whole shop bill, spares included: <b>₹2,107</b>. No soldering needed to start.</p>",
  "side": "left",
  "act": 2,
  "id": 9,
  "notes": "Speaker (12:55, ~30 s): prices from the shop receipt, 2 Dec 2026. Multimeter not included. Closes the heroes and companions: this is all it costs."
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "The wall",
  "title": "Why most of us never start",
  "html": "<div class=\"stickies\"><div>\"Which pin do I use?\"</div><div>\"Will 5 V fry it?\"</div><div>\"What even is a transistor?\"</div><div>\"It's silent. Now what?\"</div></div><p class=\"take\">My own words to Claude, 31 October: <b>\"I am electronics fool.\"</b> So I asked every one of these.</p>",
  "side": "left",
  "act": 2,
  "id": 7,
  "notes": "Speaker (13:00, ~45 s): pause on each sticky. These are the real questions from this build. The quote is verbatim from the Diwali-light session (31 Oct); drop it if you'd rather not show it."
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "The method",
  "title": "Ask AI. Verify. Try.",
  "html": "<img src=\"assets/devhub-island/ask-verify-try.svg\" style=\"width:100%\"><p class=\"take\">AI explains and writes the code. <b>A cheap multimeter and the board's own log</b> decide whether it was right.</p>",
  "side": "left",
  "act": 2,
  "id": 8,
  "notes": "Speaker (13:45, ~45 s): this loop is the whole talk; every story in Act II is one turn of it. The board is just another deploy target: write, flash, read the logs, fix."
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "kicker": "The circuit",
  "title": "How Ping is wired",
  "html": "<svg class=\"schem\" viewBox=\"0 0 750 345\" xmlns=\"http://www.w3.org/2000/svg\" style=\"width:100%;height:auto;font-family:var(--body);font-weight:600\"><g fill=\"none\" stroke=\"#10281D\" stroke-width=\"2\"><rect x=\"300\" y=\"40\" width=\"140\" height=\"260\" rx=\"10\" fill=\"#EAF5EE\" stroke=\"#1C8A57\" stroke-width=\"2.5\"/><rect x=\"40\" y=\"70\" width=\"140\" height=\"80\" rx=\"8\" fill=\"#F4F6F8\"/><rect x=\"40\" y=\"165\" width=\"140\" height=\"100\" rx=\"8\" fill=\"#F4F6F8\"/></g><g stroke=\"#1C8A57\" stroke-width=\"2.6\"><line x1=\"180\" y1=\"95\" x2=\"300\" y2=\"95\"/><line x1=\"180\" y1=\"125\" x2=\"300\" y2=\"125\"/><line x1=\"180\" y1=\"185\" x2=\"300\" y2=\"185\"/><line x1=\"180\" y1=\"215\" x2=\"300\" y2=\"215\"/><line x1=\"180\" y1=\"245\" x2=\"300\" y2=\"245\"/><line x1=\"440\" y1=\"180\" x2=\"470\" y2=\"180\"/></g><g font-size=\"15\" fill=\"#10281D\"><text x=\"370\" y=\"66\" text-anchor=\"middle\" font-size=\"19\" font-weight=\"700\">ESP32-C3</text><text x=\"370\" y=\"284\" text-anchor=\"middle\" font-size=\"13\" fill=\"#47604F\">Super Mini</text><text x=\"308\" y=\"100\">GPIO5</text><text x=\"308\" y=\"130\">GPIO6</text><text x=\"308\" y=\"190\">GPIO3</text><text x=\"308\" y=\"220\">GPIO4</text><text x=\"308\" y=\"250\">GPIO7</text><text x=\"432\" y=\"185\" text-anchor=\"end\">GPIO10</text><text x=\"50\" y=\"92\" font-size=\"17\" font-weight=\"700\">OLED</text><text x=\"50\" y=\"112\" font-size=\"12\" fill=\"#47604F\">0.96″, I²C</text><text x=\"172\" y=\"100\" text-anchor=\"end\">SDA</text><text x=\"172\" y=\"130\" text-anchor=\"end\">SCL</text><text x=\"50\" y=\"200\" font-size=\"17\" font-weight=\"700\">Joystick</text><text x=\"172\" y=\"190\" text-anchor=\"end\">VRx</text><text x=\"172\" y=\"220\" text-anchor=\"end\">VRy</text><text x=\"172\" y=\"250\" text-anchor=\"end\">SW</text></g><g fill=\"none\" stroke=\"#10281D\" stroke-width=\"2\"><rect x=\"470\" y=\"172\" width=\"60\" height=\"16\" rx=\"3\" fill=\"#FFF6E3\"/><line x1=\"530\" y1=\"180\" x2=\"575\" y2=\"180\"/><circle cx=\"590\" cy=\"180\" r=\"25\"/><line x1=\"575\" y1=\"165\" x2=\"575\" y2=\"195\" stroke-width=\"3\"/><polyline points=\"575,172 600,158 600,120\"/><polyline points=\"575,188 600,202 600,240\"/><rect x=\"578\" y=\"80\" width=\"44\" height=\"40\" rx=\"5\" fill=\"#FFF6E3\"/><line x1=\"600\" y1=\"80\" x2=\"600\" y2=\"50\"/><line x1=\"586\" y1=\"50\" x2=\"614\" y2=\"50\" stroke-width=\"3\"/><polyline points=\"600,130 670,130 670,112\"/><polygon points=\"660,112 680,112 670,96\" fill=\"#10281D\"/><line x1=\"660\" y1=\"96\" x2=\"680\" y2=\"96\" stroke-width=\"3\"/><polyline points=\"670,96 670,62 600,62\"/><line x1=\"584\" y1=\"240\" x2=\"616\" y2=\"240\" stroke-width=\"3\"/><line x1=\"590\" y1=\"247\" x2=\"610\" y2=\"247\" stroke-width=\"2.5\"/><line x1=\"596\" y1=\"254\" x2=\"604\" y2=\"254\"/></g><polygon points=\"600,202 589,201 595,193\" fill=\"#10281D\"/><g font-size=\"14\" fill=\"#10281D\"><text x=\"500\" y=\"164\" text-anchor=\"middle\">1 kΩ</text><text x=\"620\" y=\"190\">Q1</text><text x=\"620\" y=\"206\" font-size=\"12\" fill=\"#47604F\">transistor</text><text x=\"600\" y=\"104\" text-anchor=\"middle\" font-size=\"12\">beeper</text><text x=\"572\" y=\"92\" text-anchor=\"end\" font-size=\"13\">+</text><text x=\"572\" y=\"122\" text-anchor=\"end\" font-size=\"13\">−</text><text x=\"600\" y=\"40\" text-anchor=\"middle\" font-weight=\"700\">3V3</text><text x=\"688\" y=\"104\" font-size=\"12\">1N4148</text><text x=\"622\" y=\"250\" font-weight=\"700\">GND</text></g><text x=\"40\" y=\"332\" font-size=\"14\" fill=\"#47604F\">Screen and joystick also get 3V3 and GND. USB-C from the laptop powers it all.</text></svg><p class=\"take\">Everything shares <b>3.3 V and ground</b>. Six signal wires, one transistor.</p>",
  "side": "left",
  "id": 109,
  "notes": "Speaker (14:30, ~100 s): from the hardware README wiring table and board_pins.h. OLED SDA→5, SCL→6; joystick X→3, Y→4, button→7 (INPUT_PULLUP); GPIO10 → 1 kΩ → transistor base, emitter to GND, collector to beeper −, beeper + to 3V3, 1N4148 across the beeper (cathode to 3V3). Joystick and screen are powered from 3V3, not 5V. Power and data come from the laptop over USB-C. Then: \"Let's build it on the real board.\"",
  "wide": true,
  "act": 2
 },
 {
  "landmark": "chaibot",
  "kind": "camera",
  "kicker": "LIVE",
  "title": "Ping, from above",
  "html": "",
  "side": "left",
  "act": 3,
  "id": 24,
  "notes": "Speaker (16:10, ~360 s): DEMO, ~6 minutes for developers (the code walkthrough follows on 17–19), ~8 for other audiences. Screen layout: iTerm on the left half, this slide (browser) on the right half. The Osmo Action feed starts automatically on this slide (allow camera access the first time); C = next camera, R = rotate 180°, M = mirror. Clicker \"next\" builds the circuit up one part at a time (5 presses), the 6th goes live, the 7th leaves; Shift+→ skips. S opens a new iTerm tab (tmux, bypass permissions) with Claude Code (serve.sh must be running; nothing opens on its own), O = show/hide the What's-happening panel, E = clear it (e.g. after the dry run). Click the deck after the launch: iTerm has the keyboard. Prompt 1 (a question): Ping beeps, pick on the joystick (tilt right), Claude carries on. Prompts and fallbacks: RUN-SHEET.md. If the device misbehaves: pick Terminal on it or wait 90 s; the question appears in iTerm."
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "kicker": "For the developers",
  "title": "How it's wired, and why it's safe",
  "html": "<pre><code>\"PreToolUse\": [{ \"matcher\": \"AskUserQuestion\",\n  \"hooks\": [{ \"type\": \"command\",\n    \"command\": \"uv run ping_ask.py\" }] }],\n\"PermissionRequest\": [{\n  \"hooks\": [{ \"type\": \"command\",\n    \"command\": \"uv run ping_ask.py\" }] }]</code></pre><p>A Claude Code hook runs a small Python script. One text line goes out over USB, or Wi-Fi without the cable; one line comes back.</p><div class=\"steps\"><div><b>Unreachable</b> no cable, no Wi-Fi: the normal question appears in the terminal</div><div><b>Terminal</b> pick it on the device: the terminal asks instead</div><div><b>Deny</b> the command does not run, and Claude is told why</div></div>",
  "side": "left",
  "act": 3,
  "id": 25,
  "notes": "Speaker (22:10, ~45 s): 45 seconds, then the three Under the hood stops. Simplified config; the real file uses full paths and a 120 s timeout. All three safety rows tested live on 17 Dec. The 90 s no-answer timeout handing back to the terminal was seen live on 18 Dec; hold-the-stick is untested (the stick's switch stopped reaching pin 7 on 18 Dec). Docs: code.claude.com/docs/en/hooks (\"Tools that require user interaction\")."
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "wide": true,
  "kicker": "Under the hood · 1 / 3",
  "title": "The bridge: one line out, one line back",
  "html": "<pre class=\"walk\"><code># tools/ping_ask.py (simplified)\nrequest_id = secrets.token_hex(3)\nfields = [\"ASK\", request_id, question] + options\n<mark>port.write((\"\\t\".join(fields) + \"\\n\").encode())</mark>\n\nanswer_prefix = f\"ANS\\t{request_id}\\t\".encode()\nwhile time.monotonic() &lt; deadline:\n    received += port.read(256)\n    *lines, received = received.split(b\"\\n\")\n    for line in lines:\n        if line.strip().startswith(answer_prefix):\n            <mark>return int(line.strip()[len(answer_prefix):])</mark>\n\nport.write(f\"CANCEL\\t{request_id}\\n\".encode())\n<mark>return None   # no answer in time: the terminal asks</mark></code></pre><div class=\"steps\"><div><b>Out</b> <code>ASK ⇥ 3f9a1c ⇥ What should I build next? ⇥ A light… ⇥ A plant… ⇥ A doorbell… ⇥ Terminal</code></div><div class=\"found\"><b>Back</b> <code>ANS ⇥ 3f9a1c ⇥ 0</code> — the index of what you picked.</div><div><b>No cable</b> the same lines go over Wi-Fi: <code>POST /question</code>, then poll <code>GET /answer</code>.</div></div>",
  "side": "left",
  "act": 3,
  "id": 251,
  "notes": "Speaker (22:55, ~45 s): ~40 s, developer route only. Excerpt of ask_device() in devhub-chai-round/tools/ping_ask.py, simplified: whitespace folding, the port lookup and the event logging for the panel are left out. Real behaviour: 115200 baud, a random 3-byte id per question, answer timeout CHAIBOT_ANSWER_TIMEOUT (default 90 s), then CANCEL. Tabs separate fields; the script folds every whitespace run in the text to one space first. The ⇥ on the slide stands for a tab."
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "wide": true,
  "kicker": "Under the hood · 2 / 3",
  "title": "The answer becomes Claude’s decision",
  "html": "<pre class=\"walk\"><code># tools/ping_ask.py (simplified)\ndef answer_permission(tool_name, tool_input):\n    index = ask_device(f\"Allow {tool_name}? {summary}\",\n                       [\"Allow\", \"Deny\", \"Terminal\"])\n    if index == 0:\n        <mark>decision = {\"behavior\": \"allow\"}</mark>\n    elif index == 1:\n        <mark>decision = {\"behavior\": \"deny\",</mark>\n        <mark>            \"message\": \"Denied on Ping.\"}</mark>\n    else:\n        <mark>return None   # Terminal, unplugged, no answer</mark>\n    return {\"hookSpecificOutput\": {\n        \"hookEventName\": \"PermissionRequest\",\n        \"decision\": decision}}</code></pre><div class=\"steps\"><div><b>Questions</b> The same script answers <code>AskUserQuestion</code> by filling in <code>updatedInput.answers</code>.</div><div class=\"found\"><b>Safe by default</b> Printing nothing means Claude Code asks in the terminal as usual. The device never decides anything on its own.</div></div>",
  "side": "left",
  "act": 3,
  "id": 252,
  "notes": "Speaker (23:40, ~45 s): ~40 s. answer_permission() and answer_questions() in tools/ping_ask.py; simplified (the \"Terminal\" label is a constant, the summary is the Bash command or file name). Allow/Deny/unplugged fallback tested live 17 Dec. Multi-select questions and questions with no options also go to the terminal."
 },
 {
  "landmark": "chaibot",
  "kind": "card",
  "wide": true,
  "kicker": "Under the hood · 3 / 3",
  "title": "On the board: read, beep, wait for a press",
  "html": "<pre class=\"walk\"><code>// control_unit.ino (simplified)\nQuestionLine line = parse_question_line(serial_line);\nif (line.kind == QuestionLineKind::ask)\n  <mark>open_question(line.request, now_ms);</mark>   // 3 beeps\n\nvoid handle_question_input(events, now_ms) {\n  if (events.tilt == up)   menu.move(-1);\n  if (events.tilt == down) menu.move(+1);\n  if (events.button == press || events.tilt == right)\n    <mark>answer_question(menu.cursor(), now_ms);</mark>\n  if (events.button == hold)\n    answer_question(-1, now_ms);   // back to terminal\n}\n// answer_question() prints: ANS ⇥ id ⇥ index</code></pre><div class=\"steps\"><div class=\"found\"><b>Tested on the laptop</b> Parsing, the menu and the joystick logic live in a plain C++ library that runs as unit tests on the Mac: 9,220 checks, 0 failed.</div></div>",
  "side": "left",
  "act": 3,
  "id": 253,
  "notes": "Speaker (24:25, ~45 s): ~40 s, then on to the kitchen scale. read_question_serial() and handle_question_input() in devhub-chai-round/firmware/control_unit/control_unit.ino; parse_question_line() and format_question_answer() in the ChaiCore library (question_menu.cpp). Test run: firmware/test/run_tests.sh, 9220 checks, 0 failed (18 Dec). Hold-to-hand-back is in the code and the hold itself was verified on the device on 17 Dec (it exits Snake), but handing a question back by hold has not been tried live: say \"it hands it back\" only if asked, as designed behaviour."
 },
 {
  "landmark": "breadboard",
  "kind": "big",
  "kicker": "Then it didn't work",
  "title": "On a screen, a wrong AI answer fails loudly.",
  "html": "<p class=\"big\">On a board, it fails silently: a screen that freezes, a beeper that stays <em>quiet</em>.</p>",
  "side": "left",
  "act": 4,
  "id": 2,
  "notes": "Speaker (25:10, ~30 s): the setup for the whole talk. On a screen, a wrong AI answer fails loudly and cheaply: a red error, a stack trace. On a board, it fails silently: a screen that just freezes, a beeper that stays quiet."
 },
 {
  "landmark": "breadboard",
  "kind": "card",
  "kicker": "Ping bug 1 / 3",
  "title": "Three silent bugs, one missing ground",
  "html": "<img src=\"assets/devhub-island/beeper-readings.svg\" style=\"width:100%\"><div class=\"steps\"><div><b>Joystick</b> \"Is it broken?\" No. One ground wire on the breadboard was never connected.</div><div><b>Beeper</b> The transistor's ground leg had no ground. The meter read 2.75 V where it should read 0.</div><div class=\"found\"><b>Beeper, again</b> On the soldered board, the beeper's minus leg went to ground. Silent again.</div></div>",
  "side": "left",
  "act": 4,
  "id": 14,
  "notes": "Speaker (25:40, ~60 s): every circuit is a loop; no path back to ground, no current (Ohm callback). Beeper detail: the 1 kΩ base resistor limits base current to about (3.3 − 0.7) / 1000 ≈ 2.6 mA. Second time (15 Dec): pin 10 read 3.3 V on and 0.01 V off, so the code was fine; the fault was one leg."
 },
 {
  "landmark": "screen",
  "kind": "card",
  "kicker": "Ping bug 2 / 3",
  "title": "The screen that kept walking out",
  "html": "<img src=\"assets/devhub-island/press-test.svg\" style=\"width:100%\"><p class=\"take\">The board kept asking the screen \"are you there?\" and beeped on every drop. I pressed one joint at a time. <b>Pin 5 was the one.</b> Resoldered, fixed.</p>",
  "side": "left",
  "act": 4,
  "id": 16,
  "notes": "Speaker (26:40, ~60 s): the screen froze, went white line by line, came back after a power cycle. On the first breadboard (Dec 5–7) the same kind of fault, a broken joint on pin 5 of another board, had been found with the meter: 3 V outside the pin, nothing inside. This time (17 Dec) the board logged it: the chart is the real log, 42 drops and recoveries in 40 seconds. Developers know this one: a flaky test. Make the system report every failure, then reproduce it on purpose."
 },
 {
  "landmark": "joystick",
  "kind": "card",
  "kicker": "Ping bug 3 / 3",
  "title": "Left was right, and right was down",
  "html": "<img src=\"assets/devhub-island/quarter-turn.svg\" style=\"width:100%\"><p class=\"take\">We flipped left and right. Still wrong. Flipped them back. Still wrong. <b>Ten seconds of raw readings</b> showed the stick was mounted a quarter-turn round.</p>",
  "side": "right",
  "act": 4,
  "camera": {
   "variant": "other-side"
  },
  "id": 17,
  "notes": "Speaker (27:40, ~60 s): two plausible fixes, each \"checked\" by eye while the screen was dropping out. The raw test: push right, left, up, down; the board printed which knob moved. Fix: three settings (swap the directions, flip both)."
 },
 {
  "landmark": "workshop",
  "kind": "video",
  "kicker": "",
  "title": "A night at the bench",
  "html": "<video src=\"assets/devhub/timelapse-build.mp4\" poster=\"assets/devhub/poster-build.jpg\" autoplay muted loop playsinline></video><div class=\"cap\">A night at the bench: measure, think, change one wire (time-lapse)</div>",
  "side": "left",
  "act": 4,
  "id": 18,
  "notes": "Speaker (28:40, ~30 s): 15 seconds, no talking. Osmo Action time-lapse, night of 14–15 Dec, desk-only crop (faces cropped out). A soldering time-lapse exists but shows the presenter's face throughout; not used unless you OK it."
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "Honest scorecard",
  "title": "AI was confidently wrong. The meter wasn't.",
  "html": "<table><tr><th>AI's guess</th><th>What the measurement said</th></tr><tr><td>\"The transistor is in backwards\"</td><td>Transistor fine; the beeper's leg was on ground</td></tr><tr><td>\"The screen is a different chip\"</td><td>Same chip; a cracked joint on pin 5</td></tr><tr><td>\"Just swap left and right\"</td><td>The stick was mounted a quarter-turn round</td></tr></table><p class=\"take\">AI did the thinking <b>with</b> me. The meter, the log and my hands did the checking.</p>",
  "side": "left",
  "act": 4,
  "id": 19,
  "notes": "Speaker (29:10, ~45 s): all three from 15–17 Dec. The answer to \"can I trust it?\": yes for reasoning and for designing tests; no for the physical world until something measured it."
 },
 {
  "landmark": "home",
  "kind": "card",
  "kicker": "Before Ping",
  "title": "Four months of experiments",
  "html": "<div class=\"journey\"><div><span class=\"m\">Aug</span><img class=\"th\" src=\"assets/photos/ereader-crash.jpg\" alt=\"\"><b>E-reader</b><span class=\"why\">“I want to pickup reading”</span></div><div><span class=\"m\">Sep</span><img class=\"th\" src=\"assets/photos/cctv.jpg\" alt=\"\"><b>CCTV</b><span class=\"why\">the cameras on my Mac, not my phone</span></div><div><span class=\"m\">Sep</span><span class=\"th\"></span><b>Scanner</b><span class=\"why\">bills and menus straight into the computer</span></div><div><span class=\"m\">Oct</span><span class=\"th\"></span><b>Music player</b><span class=\"why\">control the speaker from anywhere</span></div><div><span class=\"m\">Oct</span><img class=\"th\" src=\"assets/photos/printer.jpg\" alt=\"\"><b>Pocket printer</b><span class=\"why\">ID-card stickers for a GDG Baroda event</span></div><div><span class=\"m\">Nov</span><img class=\"th\" src=\"assets/photos/diwali.jpg\" alt=\"\"><b>Diwali light</b><span class=\"why\">“something that facinates customer”</span></div><div><span class=\"m\">Nov</span><img class=\"th\" src=\"assets/photos/scale-opened.jpg\" alt=\"\"><b>Kitchen scale</b><span class=\"why\">test-run the restaurant’s stock</span></div><div><span class=\"m\">Dec</span><img class=\"th\" src=\"assets/photos/ping-perfboard.jpg\" alt=\"\"><b>Ping</b><span class=\"why\">started as a chai counter</span></div></div><p class=\"take\">First I only <b>talked to</b> hardware. In November I picked up a soldering iron for the first time.</p>",
  "side": "left",
  "act": 5,
  "camera": {
   "distance": "far"
  },
  "id": 5,
  "notes": "Speaker (29:55, ~45 s): 45 seconds, one breath per stop. Sources (build sessions): Xteink X4 e-reader on CrossPoint firmware, books sent from the Mac over Wi-Fi, 8 Aug (and in Nov a private book catalogue on an Arduino UNO Q); CCTV \"it worked, cameras are showing\" 18 Sep; scanner 22–24 Sep; Pi music player 5–7 Oct; pocket printer 23 Oct; Diwali booth light, \"I am soldering first time\" 2 Nov; kitchen scale \"calibrated, it reads 135 g\" 22 Nov; Ping from 1 Dec. Why each one, in the user's own words (Claude Code sessions): e-reader \"I want to pickup reading\" (15 Nov); CCTV, wanted the Dahua stream on the Mac instead of the phone app (18 Sep); scanner, bills, cards, menus scanned straight to the computer \"to crunch that data properly\" (20 Sep); music player \"I want to be able to control speaker remotely\" (4 Oct); printer \"we wanted to print sticker to be sticked to empty id card\", for GDG Baroda attendees and organisers (23 Oct); Diwali light \"something that facinates customer\", a photobooth light that turns on when someone stands there (28 Oct); scale, no stated why; nearest \"so that I can even test run stock\" (23 Nov); Ping began as a chai counter (1 Dec). Photos (assets/photos, from Google Photos): e-reader crash 15 Nov, CCTV monitor 27 Aug (screen blurred), printer stickers 24 Oct, Diwali LED driver 2 Nov, scale opened 22 Nov, Ping perfboard 15 Dec. No photos exist for the scanner or the music player."
 },
 {
  "landmark": "printer",
  "kind": "card",
  "kicker": "Talking to hardware · 1",
  "title": "Two gadgets that failed silently",
  "html": "<div class=\"cols\"><div class=\"mini\"><h3>Pocket printer, Oct</h3><img class=\"ph\" src=\"assets/photos/printer.jpg\" alt=\"\"><p class=\"why\"><b>Why:</b> ID-card stickers for a GDG Baroda event.</p><p>Sent a QR code the standard way. No error. <b>\"nothing printed\"</b>. A second way. No error. <b>\"still nothing printed\"</b>.</p><p><b>Found:</b> it only understands pictures. Sent as an image: <b>\"Yes, it did come out.\"</b></p></div><div class=\"mini\"><h3>E-reader, Nov</h3><img class=\"ph\" src=\"assets/photos/ereader-crash.jpg\" alt=\"\" style=\"object-position:50% 22%\"><p class=\"why\"><b>Why:</b> “I want to pickup reading.”</p><p>My own bookshelf for an Xteink X4, served from a small Arduino board. Then: <b>\"no buttons are workin\"</b>.</p><p><b>Found:</b> plugged it into the Mac and read its log like a server log. New firmware, then 30 minutes of log: no crashes.</p></div></div><p class=\"take\"><b>No error is not the same as it worked.</b> Read the device's own log.</p>",
  "side": "left",
  "act": 5,
  "id": 12,
  "notes": "Speaker (30:40, ~70 s): 60–75 seconds for both. Printer: 23 Oct, quotes verbatim; it became a reusable label/QR tool. E-reader: 15 Nov, Xteink X4 on CrossPoint firmware, books from an OPDS catalogue on an Arduino UNO Q (\"hardip-link\") behind Cloudflare; buttons froze, the USB serial log was read on the Mac (the assistant first suspected a boot loop, then corrected itself: the log didn't show one); after the 2.0.0 update a 30-minute serial recording had 632 lines and no crashes. Photos: the printed ID-card sticker (24 Oct) and the X4 showing \"System Crash\" (15 Nov, the day the buttons froze)."
 },
 {
  "landmark": "home",
  "kind": "card",
  "kicker": "Talking to hardware · 2",
  "title": "Code that talks to devices",
  "html": "<div class=\"cols3\"><div class=\"mini\"><img class=\"ph3\" src=\"assets/photos/cctv.jpg\" alt=\"\"><h3>CCTV, Sep</h3><p>The cameras on my Mac, not only in the phone app.</p></div><div class=\"mini\"><div class=\"ph3 none\"></div><h3>Scanner, Sep</h3><p>Bills and menus straight into the computer.</p></div><div class=\"mini\"><div class=\"ph3 none\"></div><h3>Music player, Oct</h3><p>Control the speaker from anywhere.</p></div></div><p class=\"take\">Each one: an itch, then code that talked to a device I already had.</p>",
  "side": "left",
  "id": 110,
  "notes": "Speaker (31:50, ~45 s): CCTV 18 Sep (\"it worked, cameras are showing\"; wanted the Dahua stream on the Mac instead of the DMSS phone app); scanner 20–24 Sep (\"I am planning for a feature where we can scan…\"); Pi music player 4–7 Oct (\"I want to be able to control speaker remotely\"). Photo: CCTV monitor 27 Aug, screen blurred. No photos exist for the scanner or the music player.",
  "wide": true,
  "act": 5
 },
 {
  "landmark": "workshop",
  "kind": "card",
  "kicker": "First solder",
  "title": "A Diwali light for the restaurant",
  "html": "<div class=\"cols\"><img class=\"ph2\" src=\"assets/photos/diwali.jpg\" alt=\"\"><img class=\"ph2\" src=\"assets/photos/diwali-hand.jpg\" alt=\"\"></div><div class=\"steps\"><div><b>Why</b> “something that facinates customer”</div><div class=\"found\"><b>2 Nov</b> “I am soldering first time”</div></div>",
  "side": "left",
  "id": 111,
  "notes": "Speaker (32:35, ~50 s): 28 Oct \"We want to play for diwali\", photobooth lights; 2 Nov \"I am soldering first time\" (quotes verbatim). Photos 2 Nov. Crop diwali-hand.jpg before showing if the background bothers you.",
  "act": 5
 },
 {
  "landmark": "scale",
  "kind": "card",
  "kicker": "Opening a product",
  "title": "Inside a kitchen scale",
  "html": "<div class=\"cols\"><img class=\"ph2\" src=\"assets/photos/scale-opened.jpg\" alt=\"\"><img class=\"ph2\" src=\"assets/photos/scale-board.jpg\" alt=\"\"></div><div class=\"steps\"><div><b>Why</b> For the restaurant: “so that I can even test run stock.”</div><div><b>Checked</b> Calibrated with a phone: it read 135 g.</div><div class=\"found\"><b>23 Nov</b> Weights reached the kitchen app: “Perfect, works!”</div></div>",
  "side": "left",
  "id": 112,
  "notes": "Speaker (33:25, ~45 s): photos 22 Nov. Load cell + load-cell board + ESP32-C3. Calibration \"calibrated, it reads 135 g\" 22 Nov; kitchen app \"Perfect, works!\" 23 Nov.",
  "act": 5
 },
 {
  "landmark": "scale",
  "kind": "card",
  "kicker": "Who it's really for",
  "title": "The kitchen scale: no more handwritten weights",
  "html": "<img src=\"assets/devhub-island/kitchen-scale.svg\" style=\"width:100%\"><div class=\"ghee\"><video src=\"assets/photos/scale-app.mp4\" poster=\"assets/photos/scale-app-poster.jpg\" autoplay muted loop playsinline></video><div class=\"steps\"><div><b>Before</b> Kitchen staff weighed stock and wrote the number down by hand. That's where the human errors came in.</div><div class=\"found\"><b>Now</b> They put it on the scale. The weight goes straight to the kitchen app, so nobody writes it down.</div><div><b>Next</b> A camera and a barcode scanner, to identify the item and its expiry and cut human errors further.</div></div></div>",
  "side": "left",
  "act": 5,
  "id": 26,
  "notes": "Speaker (35:00, ~60 s): the use case in the speaker's words, 19 Dec: kitchen staff weigh on the scale and the weight reaches the kitchen app, instead of being written down by hand (human errors). Next goal, 19 Dec: a camera and a barcode scanner to identify items and their expiry. Kitchen app: \"Perfect, works!\" 23 Nov. If asked: calibrated with a phone (135 g), not checked near 1 kg. Clip: 23 Nov, the scale next to the phone running the kitchen app; silent, loops."
 },
 {
  "landmark": "lookout",
  "kind": "card",
  "kicker": "Looking back",
  "title": "Where each one started",
  "html": "<div class=\"steps\"><div><b>1</b> Ready-made devices: printer, cameras, e-reader. Code talks to them.</div><div><b>2</b> A ₹709 kit on a breadboard. No soldering.</div><div><b>3</b> First solder: a Diwali light.</div><div class=\"found\"><b>4</b> A perfboard gadget: Ping.</div></div><p class=\"take\">Each step was one small itch, acted on <b>before it faded</b>.</p>",
  "side": "left",
  "id": 113,
  "notes": "Speaker (36:00, ~40 s): describe, don't assign: this is my path, not homework.",
  "act": 6
 },
 {
  "landmark": "lookout",
  "kind": "card",
  "kicker": "My next itch",
  "title": "What I want to learn next",
  "html": "<div class=\"cols\"><div class=\"mini\"><h3>3D printing</h3><p>Ping and the kitchen scale deserve a proper body. Product design, not just a bare board.</p></div><div class=\"mini\"><h3>Carpentry</h3><p>The stand, the shelf, the box a gadget lives in. Measure twice, cut once: Verify before Try, in wood.</p></div><div class=\"mini\"><h3>Sewing</h3><p>Soft things: a pouch for Ping, a strap, something you wear. Electronics that go where you go.</p></div><div class=\"mini\"><h3>CNC & laser engraving</h3><p>Exact panels, cut-outs and labels, and making ten instead of one.</p></div></div><p class=\"take\">A working circuit is half a gadget. These are the other half. Same method: <b>Ask AI. Verify. Try.</b></p>",
  "side": "left",
  "id": 114,
  "notes": "Speaker (36:40, ~60 s): the speaker's list, 19 Dec: 3D printing, carpentry, sewing, CNC & laser engraving (18 Dec: 3D printing for product design, and sewing \"and stuff like that\"). The one-line reasons were drafted with Claude on 19 Dec from the talk's own story (Ping, the kitchen scale); say them in your own words. The Van Neistat credit is on the next stop (34).",
  "act": 6
 },
 {
  "landmark": "lookout",
  "kind": "card",
  "kicker": "Inspired by",
  "title": "Van Neistat Can Fix Anything",
  "html": "<div class=\"yt\"><iframe src=\"https://www.youtube-nocookie.com/embed/QPLy0vHEXSA?autoplay=1&mute=1&rel=0&playsinline=1\" title=\"Van Neistat Can Fix Anything\" allow=\"autoplay; encrypted-media; picture-in-picture\" allowfullscreen></iframe></div><p class=\"take\"><b>Just start</b>, with what’s at hand.</p><p class=\"inspo\">YouTube · Van Neistat · youtube.com/@vanneistat</p>",
  "side": "left",
  "wide": true,
  "act": 6,
  "id": 115,
  "notes": "Speaker (37:40, ~30 s): the video \"Van Neistat Can Fix Anything\" by Van Neistat (youtube.com/watch?v=QPLy0vHEXSA; title and channel confirmed via YouTube oEmbed, 19 Dec). Embedded, autoplays MUTED (no sound in the deck); you can unmute on the player if you choose. Needs the office internet: offline, the player shows an error and the card still names the video. Let it play a few seconds. The takeaway \"just start, with what's at hand\" is your own, not a quote from the video."
 },
 {
  "landmark": "lookout",
  "kind": "big",
  "kicker": "The point",
  "title": "The people who need this aren't in this room.",
  "html": "<p class=\"big\">Kitchen staff will never open a terminal. They can put stock on a <em>scale</em>.</p>",
  "side": "left",
  "act": 6,
  "id": 27,
  "notes": "Speaker (38:10, ~30 s): electronics is how your code reaches people who will never use your app: the kitchen staff, your parents, the shop downstairs."
 },
 {
  "landmark": "lookout",
  "kind": "card",
  "kicker": "Your turn",
  "title": "What will you build?",
  "html": "<ul><li>A meeting light: orange at 30 minutes, red at 45, a sad trombone at 60</li><li>A chair that tells the team you haven’t stood up in 2 hours</li><li>A standup talking stick that starts beeping at 2 minutes</li><li>A fridge door that sighs when you leave it open</li><li>An “in the zone” hat: green, come in; red, only if it’s on fire</li></ul><p class=\"take\">Inspiration is depletable. Start with <b>₹709</b> and no soldering, while the idea is fresh. If you can write code and ask good questions, <b>you can build things ordinary people use.</b></p><p class=\"questions\">Questions?</p>",
  "side": "left",
  "act": 6,
  "id": 28,
  "notes": "Speaker (38:40, ~45 s): close. The list is deliberately silly desk-and-office gadgets (19 Dec), each one sensor plus one output; read one or two and let them laugh."
 }
];
