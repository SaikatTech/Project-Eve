# Eve — robot face

A full-screen, installable Android tablet face for a robot exhibition. The microphone is off by default. Press and hold the face to open her settings. By default the linked reference video fills the face display, muted and looping; switch it off in **Face display** to use Eve’s animated eyes instead.

In the control panel, **Eve listens** explicitly turns browser microphone use on or off. When it is off, the face keeps blinking and showing idle expressions without listening. The camera gesture option is separate and off by default.

## Publish with GitHub Pages

1. Upload the files in this bundle to the root of a GitHub repository.
2. In **Settings → Pages**, publish from the `main` branch and `/ (root)`.
3. Open the HTTPS site in Chrome on the tablet and tap Eve once to start the microphone. Allow microphone access if asked. A browser gesture is required before the site can listen; it does not silently activate the microphone on page load. The first tap now starts listening without speaking over the microphone.
4. In Chrome, choose **⋮ → Add to Home screen** to install it. Pair the Bluetooth speaker in Android Bluetooth settings.

## Improve Android speech

Wake-word recognition is supplied by the browser and Android speech service, so it can be more sensitive to accent, network, and background noise than desktop Chrome. Use current Chrome on the tablet, open the GitHub Pages HTTPS link, keep an internet connection, and allow microphone access both for Chrome in Android app settings and for the site. In Eve’s settings, choose the closest English listening accent and tap **Run tablet voice check** for a diagnostic. Keep Chrome open in the foreground while the robot is in use.

Eve’s available speaking voices come from Android’s text-to-speech engine. To add more, open Android **Settings → Accessibility → Text-to-speech output**, choose the preferred engine, then tap **Install voice data** and download English voices. Return to Eve’s settings and tap **Refresh voices**. The exact menu names vary by Lenovo/Android version. A website cannot install system voices itself. See [Android’s voice setup help](https://support.google.com/accessibility/android/answer/6006983).

Camera preview and hand-wave detection are optional. Microphone and camera access require browser permission and an HTTPS site. The exhibition answers are built in; no API key is needed. Speech recognition may use the browser’s online service.

## Camera wave greeting and custom answers

Turn on **Wave detection** in Eve’s settings to start the front camera and load the MediaPipe hand model. Hold an open hand up and wave side to side; Eve shows a waving-hand animation. **Speak a greeting** optionally plays a short spoken hello. The model runs in the browser on the tablet; the first use downloads the MediaPipe runtime and model, so internet is needed for setup. Camera access is off again when the page is hidden or the setting is switched off. See Google’s [MediaPipe Hand Landmarker guide](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web).

Use **Your exhibition answers → Add a question** to save a phrase and reply on this tablet. Eve matches those phrases before her built-in answers. Entries stay in browser storage and do not require an API.

## Use a full AI voice without configuring an API

You can use Gemini Live or ChatGPT Voice for the conversation and keep Eve as the tablet’s face:

- **Gemini Live:** start a Live conversation in the Gemini Android app, allow its Live notifications, then swipe Home and reopen Eve. Gemini says Live can continue while you use another app; it requires notifications for background use.
- **ChatGPT Voice:** in the ChatGPT Android app, turn on **Settings → Voice → Background conversations**, start Voice, then switch back to Eve. Free voice access is limited and may vary by account.

Keep Eve’s wake listener off while the other assistant is listening, so the two apps do not compete for the microphone. The assistant will speak through the paired Bluetooth speaker while Eve’s face animates independently. Without an API connection, Eve cannot display the assistant’s transcript or sync her mouth to its speech.

## Reference video and Gemini Live

The face display embeds the supplied YouTube clip directly in the page with player controls hidden and the video muted and looped. Muting avoids the clip taking audio focus or feeding its soundtrack back into Gemini Live. YouTube may still show its own logo or an embedding restriction message, and the browser or YouTube can block autoplay until the page is tapped. The exact clip audio cannot be played while guaranteeing Gemini Live will continue listening on the same tablet. Start Gemini Live first, return to Eve, then tap the face if the video has not started. In Eve settings, turn off **Use reference video** to return to the animated face.
