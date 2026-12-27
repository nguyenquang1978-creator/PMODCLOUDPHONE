# My Cloud Phone — starter project

This is a **starter dashboard**, not a complete cloud Android service yet. It can:
- Detect two Android devices already connected to ADB.
- Send Home / Back / Recent / Settings / volume commands.
- Upload and install an APK on the selected authorized emulator.
- Keep the browser UI separate from the Android process.

It does **not yet** provide live screen streaming, WebRTC, cloud hosting, account login, or guaranteed Roblox compatibility. The phone frame is a placeholder until a streaming service is integrated.

## Requirements
- Node.js 20 or newer.
- Android SDK Platform Tools (`adb`) installed.
- One or two Android emulators/devices that you own or are authorized to control.

## Run locally
1. Install Node.js and Android Studio.
2. In Android Studio Device Manager, create and start Android Virtual Devices.
3. In a terminal, run `adb devices` and note each emulator serial.
4. Copy `.env.example` to `.env` and set `PHONE1_ID` / `PHONE2_ID` to the serials shown by ADB.
5. Install dependencies: `npm install`
6. Start the server: `npm start`
7. Open `http://127.0.0.1:3001`

If only one emulator is running, Android 2 will show offline. This is expected.

## Important limits
- A free hosting tier is not a reliable way to guarantee two Android VMs, GPU acceleration, 1080p/60 FPS, or 24/7 uptime.
- To keep Android running after your real phone is switched off, Android must run on an always-on server. Closing the website only disconnects the viewer.
- This app binds to `127.0.0.1` deliberately. Do not change it to a public interface or expose ADB to the internet without adding authentication, HTTPS, network restrictions, and a hardened deployment.
- Do not upload APKs from untrusted sources. Only install apps you have permission to use.
- Roblox compatibility depends on the Android image, graphics stack, emulator detection, and Roblox's current requirements. Test on the actual target environment; this project cannot promise it will run.

## Next engineering milestone
Integrate a maintained Android streaming gateway (for example, a properly secured WebRTC-based Android device streaming solution) and authenticate each user/device session. Only then will the website display and control the live Android screen.

## iPad Safari notes
- The dashboard uses a responsive layout, safe-area insets, touch-friendly controls, and viewport sizing for iPad.
- Portrait/landscape buttons currently change the preview frame only. Real Android rotation must be sent to the Android device service.
- Safari may restrict programmatic fullscreen and screen-orientation locking. Use Safari's Share > Add to Home Screen for an app-like shortcut.
- The live Android video stream is not included yet; integrate a secured WebRTC Android streaming gateway before expecting live gameplay.
