# PommeOS

My portfolio as an operating system: a macOS desktop on computers, an iOS home screen on phones.

<p align="center">
  <img src="docs/screenshot-macos.png" alt="The macOS desktop with Finder on the Projects folder, Weather and Calculator" width="72%" />
  <img src="docs/screenshot-ios.png" alt="The iOS home screen with a welcome notification" width="22%" />
</p>

## Features

- **macOS:** draggable and resizable windows, dock, menu bar, Spotlight (⌘K), Mission Control, app switcher,
  desktop icons and keyboard shortcuts
- **iOS:** lock screen, home screen, Control Center, notifications and app switcher, all driven by swipes
- **Apps:** Finder, About Me, Resume, Mail, Notes, TextEdit, Calendar, Photos, Games, Terminal, VS Code, Safari,
  Calculator, Weather and Settings
- **Everywhere:** English and French, light and dark mode, wallpapers, and files saved in the browser

Add `?os=macos` or `?os=ios` to the URL to force an interface.

## Run it

```sh
npm ci
npm run dev
```

## Credits

- macOS cursors: [antiden/macOS-cursors-for-Windows](https://github.com/antiden/macOS-cursors-for-Windows) (MIT)
- Weather data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
- Font: [Inter](https://rsms.me/inter/) (OFL) · Apple logo: [Simple Icons](https://simpleicons.org) (CC0) ·
  VS Code for the web: [github1s](https://github.com/conwnet/github1s)

Apple, macOS, iOS, Finder and Safari are trademarks of Apple Inc., and VS Code is a trademark of Microsoft.
The images in `src/assets/app-icons/` belong to their owners and are not covered by the MIT license. This project
is not affiliated with Apple or Microsoft.

## License

[MIT](LICENSE)
