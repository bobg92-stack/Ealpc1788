# LPC1788 NuttX Project — Progress Report & Hardware Status
**Date:** November 28, 2026  
**Target Hardware:** Embedded Artists LPC1788 OEM Board (Rev D/E) + EA OEM Base Board Rev C + 4.3" LCD Board Rev A  
**Operating System:** Apache NuttX (`NuttX-13.1.1-RC0`, `CONFIG_BUILD_FLAT=y`, `CONFIG_MM_REGIONS=3`, `open1788:ea_gui`)  

---

## 1. Executive Summary

This report documents the confirmed hardware milestones, root-cause diagnostic discoveries, code modifications, and immediate next steps for the Embedded Artists LPC1788 NuttX touchscreen, storage, and networking project.

All subsystems have been audited against the physical schematics (**OEM Base Board Rev C**, **LPC1788 OEM Board Rev E**, and **4.3" LCD Board Rev A**) and the official **Embedded Artists LPC1788 OEM Board User's Guide**.

---

## 2. Hardware Subsystem Status Matrix

| Subsystem | Hardware / Pins | Driver / Device Node | Status | Key Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Console** | UART0 (P0.2, P0.3) | `/dev/console`, `/dev/ttyS0` | **VERIFIED** | 115200 8N1 via FT232 USB-UART. System console operational. |
| **LCD Display** | 4.3" TFT (`480x272` RGB565) | `/dev/fb0` | **VERIFIED** | Raster engine in SDRAM. PCA9532 I2C LED/PWM backlight control. |
| **Touchscreen** | TI ADS7843E / TSC2046 | `/dev/input0` | **VERIFIED** | SSP0 @ 100 kHz. 7-sample median/average, 630Ω X-plate, pressure valid. |
| **NxWM Desktop** | Multi-window Tiny WM | Graphical UI | **VERIFIED** | Icon launches working; `CWindowMessenger` running on dedicated PID 7 worker thread. `CONFIG_NX_BLOCKING=y`. |
| **MicroSD Storage** | 4-bit MCI bus + P1.5 PWR | `/dev/mmcsd0` -> `/mnt/sdcard` | **VERIFIED** | 256 MB SDSC card mounts and reads FAT16 cleanly. Timeout 110 resolved. |
| **Ethernet Carrier** | SMSC LAN8720 RMII PHY | `eth0` (MAC: `00:e0:de:ad:be:ef`) | **LINK VERIFIED** | MDC/MDIO clocking verified. Host PC NIC reports `100Mb/s Full Duplex, Link: yes`. |
| **UART2 RS-232** | P0.10 (TXD2), P0.11 (RXD2) | `/dev/ttyS1` | **READY** | Requires jumper `JP6` for DB9 route. Outputs RS-232 signal levels. |
| **CAN1** | Transceiver U15 | `/dev/can0` | **STANDBY** | 250 kbit/s. Candidate for testing after jumper verification. |
| **CAN2** | Unmounted U14 | None | **DISABLED** | Permantly disabled: default pins overlap LCD VD0/VD1; alternate overlap VD5/VD6. |
| **USB1 OTG** | P1.27 - P1.29 | None | **DISABLED** | Conflicts with LCD signals. |
| **UART1** | Port 3 pins | None | **DISABLED** | Conflicts with 32-bit EMC/SDRAM memory bus. |
| **ESP Wireless** | Unwired | None | **DEFERRED** | Deferred pending target hardware specification. |

---

## 3. Ethernet (`eth0` / LAN8720) Deep-Dive & Root-Cause Analyses

### A. Physical Carrier Verification
- On the host PC (Kali Linux bare-metal), the wired network interface `eth0` was brought up and assigned `10.0.0.1/24`.
- `sudo ethtool eth0` confirmed:
  ```text
  Speed: 100Mb/s
  Duplex: Full
  Link detected: yes
  ```
- This confirms the twisted-pair cable, RJ45 magnetics, and the physical PHY transceiver on the board are electrically active and communicating at Fast Ethernet speeds.

### B. Root Cause 1: Premature Auto-Negotiation Timeout (`MII_BIG_TIMEOUT`)
- **Diagnostic Signature:** `lpc17_40_phyautoneg: ERROR: Auto-negotiation failed. MSR: 7809`.
- **Decoding `MSR: 7809`:**
  - Bit 14: 100BASE-TX Full Duplex capable (1)
  - Bit 13: 100BASE-TX Half Duplex capable (1)
  - Bit 12: 10BASE-T Full Duplex capable (1)
  - Bit 11: 10BASE-T Half Duplex capable (1)
  - Bit 5: Auto-negotiation Complete (0 — in progress)
  - Bit 3: Auto-negotiation Capable (1)
  - Bit 2: Link Status (0 — latching low bit cleared while negotiation is restarting)
- **Why it failed:** 
  In `arch/arm/src/lpc17xx_40xx/lpc17_40_ethernet.c`, `MII_BIG_TIMEOUT` had been reduced from upstream `666666` down to `200` to prevent hangs when a 10 ms sleep was introduced into PHY polling loops. However, inside `lpc17_40_phyautoneg()`, the polling delay is `up_udelay(5000)` (5 ms).
  $$\text{Timeout} = 200 \times 5\,\text{ms} = 1000\,\text{ms} = 1.0\,\text{second}$$
  Standard IEEE 802.3 auto-negotiation and Auto-MDIX resolution takes **2.0 to 3.5 seconds**. Every time `ifup eth0` ran, it wrote `MII_MCR_ANRESTART` to the PHY, resetting the negotiation process, and then gave up after only 1.0 second while the PHY was actively handshaking with the PC.
- **The Fix:**
  1. Increase `MII_BIG_TIMEOUT` from `200` to `1000` (yielding a full 5.0-second window).
  2. In `lpc17_40_phyautoneg()`, check `(phyreg & MII_MSR_ANEGCOMPLETE) != 0` *before* restarting auto-negotiation so an already-established link is never needlessly reset.

### C. Root Cause 2: Hardware Warm Reset Erratum (Section 3.6.2 & 3.6.3)
- From the **Embedded Artists LPC1788 OEM Board User's Guide (Rev H, Section 3.6.2)**:
  > *"The RSTOUT/RESET_OUT signal from the LPC1788 controls the reset input to the Ethernet PHY (LAN8720). In a warm reset (software reset or ISP/watchdog reset), the length of the reset pulse on RSTOUT is very short — as low as 1.5 µs. This is too short for the LAN8720 to get a proper reset."*
- **Impact:** When programming via `lpc21isp`, the flasher resets the board via serial DTR/RTS lines (a software/ISP warm reset). This 1.5 µs glitch leaves the LAN8720 internal state machine frozen.
- **Required Action:** After serial ISP flashing, the board **must be physically reset via the SW1 push-button** (or by power-cycling the USB power connector) so the hardware reset controller (U2) drives the full 200 ms reset pulse to both the MCU and the LAN8720.

---

## 4. Touchscreen Calibration 2nd-Run Freeze Analysis

### A. The Issue
- User constraint: **"dont remove"** the Calibration (scales) icon from the Start Window.
- On first boot, initial calibration works cleanly. However, if the user re-launches "Touchscreen Calibration" from the Start Window, the fullscreen window opens but freezes after calibration completes or fails to return focus to the desktop.

### B. Root Cause: Self-Join Deadlock
1. In `ccalibration.cxx`, `finishCalibration()` previously had `m_taskbar->stopApplication(this)` removed. Without this call, the fullscreen calibration window is never dismissed by the taskbar on subsequent launches.
2. In stock NuttX, if `stopApplication(this)` is called directly from within `finishCalibration()`, the taskbar immediately invokes `CCalibration::stop()`.
3. `CCalibration::stop()` calls:
   ```cpp
   FAR pthread_addr_t value;
   pthread_join(m_thread, &value);
   ```
4. Because `finishCalibration()` is executed by `m_thread` (the calibration worker thread itself), calling `pthread_join(pthread_self(), ...)` is an immediate **self-join deadlock** (`EDEADLK`), freezing the thread and taskbar.

### C. The Solution
- In `CCalibration::stop()`:
  ```cpp
  if (m_thread != 0)
    {
      pthread_t thread = m_thread;
      if (pthread_equal(pthread_self(), thread))
        {
          m_thread = 0;
          m_calthread = CALTHREAD_TERMINATED;
          pthread_detach(thread);
          return;
        }
      ...
      pthread_join(thread, &value);
      m_thread = 0;
    }
  ```
- In `CCalibration::finishCalibration()`: restore `m_taskbar->stopApplication(this);`.
- Now, when calibration completes, `stop()` detects it is running on the worker thread itself, detaches the thread, and returns cleanly. The taskbar hides the window, removes it from the application slots, and returns focus to the desktop.

---

## 5. Hybrid Architecture & SD Card Execution Plan

### A. Flash Footprint Management
- **Internal Flash:** 512 KiB total (`0x00000000 - 0x0007FFFF`).
- **Active Build (2026-11-28 18:16):** `491,940` bytes used (`93.83%`), leaving **`32,348` bytes free** (`text: 488704, data: 3236, bss: 31920`; SRAM `35,168` / `65,536` bytes = `53.66%`).
- Because on-chip flash is nearly full, adding large monolithic graphical applications into the kernel flash is constrained.

### B. SD Card Hybrid Execution
- **External SDRAM:** 32 MiB available at `0xA0000000 - 0xA1FFFFFF` (~31.8 MiB free after the `480x272` RGB565 framebuffer).
- **Execution Mechanism:**
  - With `CONFIG_ELF=y`, `CONFIG_BINFMT_LOADABLE=y`, `CONFIG_NSH_FILE_APPS=y`, and `CONFIG_SYMTAB_ORDEREDBYNAME=y` enabled, standalone user programs compiled as relocatable ELFs will reside on `/mnt/sdcard/bin/`.
  - When invoked from NSH or the NxWM GUI, the ELF loader dynamically allocates memory in external SDRAM, links against the kernel symbol table, executes, and frees memory upon exit.
  - This allows complex tools (Lua scripts, editors, hardware diagnostics, network tools) to run without consuming any on-chip flash.

---

## 6. Safe Flashing & Operating Procedure

1. **Regenerate Raw Binary (`nuttx.bin`) After Every `make`:**
   `make -j4` outputs `nuttx` and `nuttx.hex`, so always regenerate `nuttx.bin` from the new ELF before flashing:
   ```bash
   cd /home/bg9211014/lpc1788_workspace/nuttx
   arm-none-eabi-objcopy -O binary nuttx nuttx.bin
   sha256sum nuttx.bin && ls -l nuttx.bin
   ```
2. **Serial Console:** Close `picocom` / `minicom` before flashing so `/dev/ttyUSB0` is released.
3. **ISP Flashing (MANDATORY ESTABLISHED SYNTAX):**
   ```bash
   lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
   ```
   - **Never** use `-wipe`. Selective sector erase protects boot configuration.
   - Always verify the final line: `Download Finished and Verified correct...`.
4. **Hardware Cold Reset:**
   - After flashing, **physically press SW1 (Reset)** on the Base Board to give the LAN8720 PHY a full reset cycle.
5. **Console Reconnection:**
   - Open serial terminal at `115200` baud:
     ```bash
     picocom -b 115200 /dev/ttyUSB0
     ```
5. **Verify Ethernet:**
   ```text
   nsh> ifup eth0
   nsh> ping -c 4 10.0.0.1
   ```

---

## 7. Step-by-Step Activity Log

### Step — 2026-11-28 18:16 PST: Restored `CWindowMessenger` Pthread Worker & Rebuilt
- **Issue Investigated:** Home screen became unresponsive on tap after an earlier `491,512`-byte build.
- **Root Cause Found:** `apps/graphics/nxwm/src/cwindowmessenger.cxx` had been reverted to stock NuttX's `work_queue(USRWORK)` mechanism, which runs callbacks on kernel `lpwork` (`PID 0`) instead of `nxwm` (`PID 7`), triggering `-EBADF` mqueue lookup failures and hanging `nx_bitmap()`.
- **Fix Applied:**
  - Restored `CWindowMessenger` dedicated detached worker pthread (`prio 110`, `stack 4096`) inside `apps/include/graphics/nxwm/cwindowmessenger.hxx` and `apps/graphics/nxwm/src/cwindowmessenger.cxx`, with mutex-guarded FIFO queuing and `purgeWork()` cleanup in `~CWindowMessenger()`.
- **Workspace Notes Observed (`git status` in `apps/`):**
  - Modified: `cimage.cxx`, `cwidgetcontrol.cxx`, `cwidgetcontrol.hxx`, `nxwm/Makefile`, `capplicationwindow.cxx`, `ccalibration.cxx`, `cstartwindow.cxx`, `ctouchscreen.cxx`, `ctouchscreen.hxx`, `nxwm_main.cxx`.
  - Untracked: `cclock.cxx`, `cclock.hxx`, `csysinfo.cxx`, `csysinfo.hxx`, `cnctermtool.hxx`, `csdcard.hxx`, `cuart2terminal.hxx`, and stray `"include/graphics/nxwm ci2ctool.hxx"`.
- **Build Verification:** `make -j4` succeeded (`FLASH: 491,940 B` / `93.83%`, `SRAM: 35,168 B` / `53.66%`).

### Step — 2026-11-28 18:46 PST: Home Screen Fix Flashed & Verified on Hardware
- **Action Taken:** Regenerated `nuttx.bin` via `arm-none-eabi-objcopy -O binary nuttx nuttx.bin` and flashed with `lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000`.
- **Result:** **VERIFIED WORKING** — Home screen touch input and icon launching are responsive again.
- **Dedicated Writeup:** `public/assets/aistudio/NXWM_HOMESCREEN_FIX_20261128.md`
- **Next Step:** Verify `ifup eth0` / `ping -c 4 10.0.0.1` after **SW1 (Reset)**, and continue Start Window / SD ELF integration.

