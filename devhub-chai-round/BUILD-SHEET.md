# Chai Round: build sheet (DRAFT, 2026-12-01)

Live build for the Atyantik DevHub session. Deck: `md/devhub-chai-round.md`.

> **Status:** draft. Items marked `[VERIFY]` are not yet checked against a datasheet. Don't power anything
> wired from this sheet until the pin plan is checked.
> **Open decisions:** session date; watch-only vs hands-on. This sheet assumes **watch-only**
> `[ASSUMPTION: the presenter builds, the audience watches through an overhead camera]`.

## 1. What it does

1. Sanketbhai presses the big button. The speaker plays Sanketbhai's recorded **"Chaaaai!"** and the green LED comes on.
2. People on the office Wi-Fi open the page on the ESP32 (QR / fixed IP) and tap **Tea / Coffee / Skip**.
3. The OLED shows live counts: `TEA 14 · COFFEE 6`.
4. The timer (set with the knob, 3–10 min) runs out. The red LED comes on, the closing clip plays, and the final count stays on the OLED.
5. Remote staff can't reach the page: it only exists on the office Wi-Fi.

## 2. Architecture

```
            office Wi-Fi (client isolation OFF, or a separate devices network)
 Phones ──────────────────────────────▶ ESP32 DevKit
 (vote page)                             ├─ HTTP server: /  /vote  /counts
                                         ├─ OLED (I²C)         counts
                                         ├─ DFPlayer + speaker voice clips
                                         ├─ LEDs (green/red)   round state
                                         ├─ Pot (ADC)          round length
                                         └─ Button (GPIO)      start round
```

No cloud, no secrets on the device, works without internet.

**Fallback if the network can't be changed** (not the plan): the ESP32 and the phones both talk to a Cloudflare
Worker, and the Worker only accepts votes from the office's public IP. Check first whether remote staff on
Atyantik WARP share that egress IP `[VERIFY]`.

## 3. Network requirements (ask Atyantik IT)

- [ ] Client isolation **off** on the network the ESP32 and voters use, or a separate devices network with isolation off. Isolation is currently **ON** (checked by Hardip, 2026-12-01).
- [ ] 2.4 GHz available. ESP32 Wi-Fi is 2412–2484 MHz only (ESP32 datasheet).
- [ ] WPA2-Personal (password), not WPA2-Enterprise.
- [ ] DHCP reservation (fixed IP) for the ESP32's MAC, so the QR code never changes. `chai.local` (mDNS) is a bonus, not relied on.
- [ ] Confirm remote staff can't reach the office LAN over WARP (no Cloudflare private-network route to it) `[VERIFY with IT]`.

**Re-test after the change:** laptop on office Wi-Fi runs `python3 -m http.server 8000`; a phone on the same Wi-Fi opens
`http://<laptop-ip>:8000`. It must load.

## 4. Parts (presenter kit)

| Qty | Part | Used in | Notes |
|---|---|---|---|
| 2 | ESP32 DevKit (classic ESP32-WROOM-32) | L4 | One is a pre-flashed **backup** with the finished firmware |
| 2 | Full-size breadboard | L2 | One for the live build, one pre-built backup |
| 1 set | Jumper wires (M-M, M-F) | all | |
| 4 | LEDs: 2 green, 2 red | L1 | |
| 10 | Resistors 220 Ω, 10 kΩ | L1, L4 | 220 Ω for LEDs → ~6 mA red, ~5 mA green at 3.3 V (Kingbright WP7113ID 1.9 V typ, WP7113SGD 2.2 V typ) |
| 1 | 10 kΩ potentiometer | L3 | Timer knob |
| 1 | Large arcade push button | L4 | "Start round" |
| 1 | SSD1306 0.96" I²C OLED | L5 | Power it from **3.3 V** (chip logic is 1.65–3.3 V; 5 V only if the module has a regulator). Address 0x3C or 0x3D |
| 1 | Passive buzzer | L5 | Used during lessons; a passive one, so `tone()` can play notes |
| 1 | DFPlayer Mini + microSD (≤32 GB, FAT16/FAT32) | finale | Voice clips. Supply 3.2–5 V, UART 9600 baud |
| 1 | Small speaker, **under 3 W** | finale | DFPlayer SPK1/SPK2 "can drive speakers under 3W directly". Impedance (4/8 Ω) `[VERIFY]` |
| 1 | 1 kΩ resistor | finale | In series on DFPlayer RX, a common recommendation `[VERIFY]` |
| 1 | Multimeter | L1 | Show current and voltage on camera |
| 2 | **Data** USB cables (micro-USB/USB-C to match board) | L4 | Charge-only cables are the classic on-stage failure |
| 1 | Power bank | finale | Run the device untethered at the end |
| 1 | Sacrificial LED | L1 | The "no resistor" demo |

## 5. Pin plan (DRAFT, pending datasheet check)

| Part | ESP32 pin | Why this pin |
|---|---|---|
| Green LED (+220 Ω) | GPIO18 | Not a strapping pin (those are 0, 2, 5, 12, 15) |
| Red LED (+220 Ω) | GPIO19 | Not a strapping pin |
| Button → GND | GPIO27, `INPUT_PULLUP` | Outside 34–39, so it has an internal pull-up |
| Pot wiper | GPIO34 | ADC1 (ADC2 is unusable while Wi-Fi is on); input-only is fine for a knob |
| OLED SDA / SCL | GPIO21 / GPIO22 | Arduino default I²C pins on the generic ESP32 board |
| Buzzer | GPIO23 | Not a strapping pin; `tone()` uses LEDC (core 3.x: `ledcAttach`/`ledcWriteTone`) |
| DFPlayer RX / TX | GPIO17 → 1 kΩ → RX; GPIO16 ← TX | Serial2 at 9600 baud. Serial2 default pins and the 1 kΩ `[VERIFY]` |
| Power | 3V3 → OLED, pot; 5V(VIN) → DFPlayer (3.2–5 V OK) | Common GND for everything. Whole chip: 1.2 A max total IO |

Pins to stay away from (to show in lesson 5): strapping pins **GPIO0, 2, 5, 12, 15** (GPIO12 high at boot browns out 3.3 V flash, so the board won't boot); **ADC2** pins while Wi-Fi is on; GPIO34–39 for outputs (input-only). Flash pins GPIO6–11 `[VERIFY]`.

## 6. Build stages (one per lesson, same board)

| Stage | Add | Prove it works (on camera) |
|---|---|---|
| L1 | LED + resistor from 3V3 to GND | LED lights; multimeter shows ~6 mA (red, 220 Ω; calculated from the typical forward voltage) |
| L2 | Move the LED + resistor to new strips, powered from the rails | LED still lit; make the "both legs in one strip" mistake on purpose, then fix it |
| L3 | Pot: ends to 3V3/GND, wiper to GPIO34 | Serial monitor number changes with the knob |
| L4 | ESP32 on the board; move the LED to GPIO18 (via 220 Ω); button to GPIO27 + GND | Press → serial prints "ROUND START" once (debounced) |
| L5 | OLED + buzzer | OLED shows `TEA 0 · COFFEE 0`; buzzer plays a short tune |
| L6 | Firmware by Claude Code | Agent compiles, flashes, reads serial, fixes |
| Finale | DFPlayer + speaker; vote page | Audience votes, counts update, closing clip plays |

## 7. Firmware behaviour

```
IDLE ──button──▶ OPEN (play "chaaai", green LED, start timer from pot)
OPEN ──1 min left──▶ play "hurry" clip
OPEN ──timer ends or button long-press──▶ CLOSED (red LED, play "closed", freeze counts)
CLOSED ──button──▶ IDLE (clear counts)
```

HTTP endpoints served by the ESP32:

| Method | Path | Does |
|---|---|---|
| GET | `/` | Tiny vote page: 3 buttons, no name. Sets a random device ID cookie on first visit |
| POST | `/vote` | `{choice}` + device cookie; one vote per device per round, tapping again changes it; 409 if round closed |
| GET | `/counts` | `{state, tea, coffee, skip, seconds_left}` for the page to poll |

Anonymous by design: someone who clears cookies or uses a second phone can vote twice. Acceptable for chai counts.

Keep the page tiny (no frameworks): the ESP32 serves every phone in the room. **Rehearse with ~40 votes at once** (untested). If the ESP32 hosts its own network instead, Arduino's `softAP` allows 4 phones by default, 15 at most on ESP32, which is too few for a room.

## 8. Audio clips (microSD)

| File | When | Content |
|---|---|---|
| `mp3/0001.mp3` | Round open | Sanketbhai's real "Chaaaai! Tea or coffee?" |
| `mp3/0002.mp3` | 1 minute left | Something urgent |
| `mp3/0003.mp3` | Closed | Happy jingle |
| `mp3/0004.mp3` | Late vote attempt (optional) | Sad trombone |

Naming per the FN-M16P (DFPlayer-compatible) datasheet in DFRobot's library repo: folder `MP3` holds `0001.mp3`–`3000.mp3`, or folders `01`–`99` hold `001.mp3`–`255.mp3`. Confirm on the actual module. Record with Sanketbhai's consent.

## 9. Agent loop setup (lesson 6)

- `arduino-cli` + esp32 core, the same version used for the kitchen scale build (core 4.0.0) `[VERIFY still current]`.
- Separate `--build-path` per board (a shared build cache once flashed the wrong bootloader onto another board).
- Compile / upload / monitor:
  ```
  arduino-cli compile --fqbn esp32:esp32:esp32 --build-path /tmp/chai-devkit chai_round
  arduino-cli upload  --fqbn esp32:esp32:esp32 --build-path /tmp/chai-devkit -p <port> chai_round
  arduino-cli monitor -p <port> -c baudrate=115200
  ```
- Pre-approve those commands in Claude Code's permissions so there are no prompts on stage.
- Keep a **recorded run** of lesson 6 in case the venue internet fails.

## 10. Talk-day checklist

- [ ] Network change done and re-tested (section 3)
- [ ] ESP32 fixed IP known; QR code on the slide points at it
- [ ] Backup board flashed with the finished firmware; backup breadboard pre-built
- [ ] Overhead camera on the breadboard + split screen with the terminal; tested on the venue projector
- [ ] Data cables ×2, power bank charged, multimeter battery OK
- [ ] Sanketbhai's clips recorded and on the microSD
- [ ] Full rehearsal on the real hardware, including the 40-vote test
- [ ] Recorded fallback for lesson 6
- [ ] Pantry told the final count will come from the device

## 11. To verify before the talk

Checked 2026-12-01 against the ESP32 datasheet v5.3, ESP-IDF / arduino-esp32 docs, SSD1306, DFRobot and Kingbright datasheets: GPIO current, strapping pins, input-only pins, ADC2 vs Wi-Fi, I²C defaults, 2.4 GHz, softAP limits, SSD1306 voltage/address, DFPlayer supply/baud/naming, LED forward voltage.

Still open: flash pins GPIO6–11, Serial2 default pins, the 1 kΩ on DFPlayer RX, speaker impedance, how many phones the ESP32 HTTP server handles at once (rehearsal), esp32 core version, and the WARP-to-LAN question for IT.
