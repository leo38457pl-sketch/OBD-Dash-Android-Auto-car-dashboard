# OBD Dash

Android app that reads live engine data from a Bluetooth OBD2 adapter (ELM327) and shows it on the phone and in Android Auto.
Built with Claude Code.

> **Status: early testing.** Tested only on a Kia Rio 1.25 (2017) with a Vgate iCar2 adapter and one Android 15 head unit. Not on the Play Store.

## Features
- Live data: RPM, speed, coolant temp, battery voltage, engine load, intake temp, fuel trims, ignition timing
- Two big gauges + 8 tiles, freely rearranged
- Warning colours (coolant, voltage, RPM redline)
- Trip computer: distance, consumption, fuel used, cost
- Read and clear check-engine codes (DTC)
- 12 themes, Polish UI
- Android Auto: full screen, split screen and narrow panel

## Install (test APK)
1. Download the APK from **Releases**.
2. Pair your ELM327 adapter in phone Bluetooth settings (PIN usually 1234).
3. Open OBD Dash, pick the adapter, tap connect.

### Android Auto
Android Auto only shows apps that look like they were installed from the Play Store. A normally sideloaded APK works on the phone, but it does not appear in Android Auto.

I got it to show up by installing the APK with **KingInstaller** (free Android app):
1. Install KingInstaller on the phone.
2. In KingInstaller pick `OBD-Dash-1.2.1.apk`, leave **Root** and **Shizuku** off and tap **Install as king**.
3. In Android Auto settings → *Customize launcher*, make sure **OBD Dash** is ticked.

Use **Install as king** for every update as well; a normal install over it hides the app from Android Auto again.
Use at your own risk, and don't fiddle with the app while driving.

## Build
Android Studio or Gradle (JDK 17): `./gradlew assembleDebug`.
UI screens are in `ui/`; run `tools/build_web.ps1` (PowerShell) to regenerate `app/src/main/assets/web` after editing them.

## License
MIT. Bundled fonts (Inter, Barlow Condensed, Orbitron, Rajdhani, Share Tech Mono) are under the SIL Open Font License.